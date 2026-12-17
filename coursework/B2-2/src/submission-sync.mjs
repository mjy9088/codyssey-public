import { createServer, request } from 'node:http';
import { createInterface } from 'node:readline';

const frame = (value) => JSON.stringify(value) + '\n';

export function listen(initialize, port, executeCoordinator, report = () => {}) {
  let plan;
  let tasks;
  let cursor = 0;
  let dispatched = false;
  let finished = false;
  let latest;
  let approved = 0;
  let skipped = 0;
  const clients = [{ work: new Map() }];

  function progress(state, task, outcome, reason) {
    latest = {
      kind: 'progress', state, completed: cursor, total: tasks.length, approved, skipped,
      ...(task && { phase: task.kind, participant: task.index + 1, work: task.work }),
      ...(outcome && { outcome }),
      ...(reason && { reason }),
    };
    report(latest);
    for (const { response } of clients) {
      if (response && !response.destroyed) response.write(frame(latest));
    }
  }

  function finish(error) {
    if (finished) return;
    finished = true;
    progress(error ? 'failed' : 'done', tasks[cursor], undefined, error);
    for (const { response } of clients) {
      if (response && !response.destroyed) response.end(frame(error ? { error } : { kind: 'done' }));
    }
    server.close();
  }

  function advance(task, result) {
    let outcome;
    if (task.kind === 'review') {
      outcome = result === 'approved' ? 'approved' : 'skipped';
      if (outcome === 'approved') approved += 1;
      else skipped += 1;
    }
    cursor += 1;
    dispatched = false;
    progress('completed', task, outcome);
    dispatch();
  }

  function complete(task, result) {
    if (task.kind === 'issue' || task.kind === 'pull') {
      if (!Number.isSafeInteger(result) || result < 1) {
        return finish(`invalid ${task.kind} number from participant ${task.index + 1}`);
      }
      const work = clients[task.index].work;
      work.set(task.work, { ...work.get(task.work), [task.kind]: result });
    }
    if (task.kind === 'resolve') {
      if (typeof result !== 'string' || !/^[a-f0-9]{40}$/.test(result)) {
        return finish(`invalid resolution commit from participant ${task.index + 1}`);
      }
      clients[task.index].work.get(task.work).head = result;
    }
    advance(task, result);
  }

  function dispatch() {
    if (finished || dispatched) return;
    const task = tasks[cursor];
    if (!task) return finish();
    if (clients.length <= plan.members) {
      progress('waiting', { ...task, index: clients.length });
      return;
    }
    const client = clients[task.index];
    dispatched = true;
    progress('running', task);
    const requested = clients[task.peer ?? task.index].work.get(task.work);
    const message = {
      kind: task.kind,
      work: task.work,
      number: task.kind === 'pull' ? requested?.issue : requested?.pull,
      ...(requested?.head && { head: requested.head }),
      ...(task.kind === 'merge' && { issue: requested.issue, author: task.peer + 1 }),
    };
    if (task.index === 0) {
      Promise.resolve().then(() => executeCoordinator(message, { ...plan, participant: 1, teamSize: plan.members + 1 }))
        .then((result) => { if (!finished) complete(task, result); },
          (error) => finish(`coordinator ${task.kind}: ${error.message}`));
      return;
    }
    client.response.write(frame(message));
  }

  const server = createServer({ requestTimeout: 0 }, (input, response) => {
    if (input.method !== 'POST' || input.url !== '/join') {
      response.writeHead(404).end();
      return;
    }
    if (!plan) {
      response.writeHead(503).end('coordinator plan is unavailable');
      return;
    }
    if (finished || clients.length > plan.members) {
      response.writeHead(409).end('all team member slots are taken');
      return;
    }

    const index = clients.length;
    const client = { response, work: new Map() };
    response.writeHead(200, { 'Content-Type': 'application/x-ndjson' });
    response.write(frame({
      kind: 'assigned', repository: plan.repository, participant: index + 1, teamSize: plan.members + 1, metadata: plan.metadata,
    }));
    if (latest) response.write(frame(latest));
    clients.push(client);

    createInterface({ input }).on('line', (line) => {
      if (finished) return;
      try {
        const result = JSON.parse(line);
        if (result.error) return finish(`participant ${index + 1}: ${result.error}`);
        const task = tasks[cursor];
        if (!dispatched || task.index !== index || task.kind !== result.kind) {
          return finish(`unexpected submission result from participant ${index + 1}`);
        }
        complete(task, result.value);
      } catch {
        finish(`invalid submission result from participant ${index + 1}`);
      }
    });
    response.once('close', () => {
      if (!finished) finish(`participant ${index + 1} disconnected before the submission finished`);
    });
    dispatch();
  });

  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, '0.0.0.0', () => {
      try {
        plan = initialize();
        const participants = Array.from({ length: plan.members + 1 }, (_, index) => index);
        tasks = plan.metadata.work.flatMap(({ id, seed }, round) => [
          ...participants.flatMap((index) => [
            { kind: 'issue', index, work: id }, { kind: 'pull', index, work: id },
          ]),
          ...(seed === false ? participants.map((index) => ({ kind: 'resolve', index, work: id })) : []),
          ...participants.map((index) => ({
            kind: 'review', index, work: id,
            peer: (index + 1 + round % plan.members) % participants.length,
          })),
          ...participants.map((peer) => ({ kind: 'merge', index: 0, work: id, peer })),
        ]);
        dispatch();
        resolve(server);
      } catch (error) {
        server.close(() => reject(error));
      }
    });
  });
}

export async function joinCoordinator(address, execute, report = () => {}) {
  const output = request(new URL('/join', address), {
    method: 'POST',
    headers: { 'Transfer-Encoding': 'chunked' },
  });
  const connected = new Promise((resolve, reject) => {
    output.once('response', resolve);
    output.once('error', reject);
  });
  output.flushHeaders();
  try {
    const response = await connected;
    if (response.statusCode !== 200) {
      let message = '';
      for await (const chunk of response) message += chunk.toString();
      throw new Error(message || `coordinator returned ${response.statusCode}`);
    }
    for await (const line of createInterface({ input: response })) {
      const task = JSON.parse(line);
      if (task.error) throw new Error(task.error);
      if (task.kind === 'done') return;
      if (task.kind === 'progress') {
        report(task);
        continue;
      }
      try {
        const result = await execute(task);
        if (task.kind !== 'assigned') output.write(frame({ kind: task.kind, value: result }));
      } catch (error) {
        output.end(frame({ error: error.message }));
        throw error;
      }
    }
    throw new Error('coordinator disconnected before the submission finished');
  } finally {
    if (!output.writableEnded) output.end();
  }
}
