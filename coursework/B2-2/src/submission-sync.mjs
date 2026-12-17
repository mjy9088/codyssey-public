import { createServer, request } from 'node:http';
import { createInterface } from 'node:readline';

const frame = (value) => JSON.stringify(value) + '\n';

export function listen(initialize, port, reviewSolo, report = () => {}) {
  let plan;
  let tasks;
  let cursor = 0;
  let dispatched = false;
  let finished = false;
  let latest;
  let approved = 0;
  let skipped = 0;
  const clients = [];

  function progress(state, task, outcome) {
    latest = {
      kind: 'progress', state, completed: cursor, total: tasks.length, approved, skipped,
      ...(task && { phase: task.kind, participant: task.index === -1 ? 1 : task.index + 2 }),
      ...(outcome && { outcome }),
    };
    report(latest);
    for (const { response } of clients) {
      if (!response.destroyed) response.write(frame(latest));
    }
  }

  function finish(error) {
    if (finished) return;
    finished = true;
    progress(error ? 'failed' : 'done', tasks[cursor]);
    for (const { response } of clients) {
      if (!response.destroyed) response.end(frame(error ? { error } : { kind: 'done' }));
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

  function dispatch() {
    if (finished || dispatched) return;
    const task = tasks[cursor];
    if (!task) return finish();
    const client = clients[task.index];
    if (task.index !== -1 && !client) {
      progress('waiting', task);
      return;
    }
    dispatched = true;
    progress('running', task);
    if (task.index === -1) {
      Promise.resolve().then(() => reviewSolo(plan.repository, clients[task.peer].pull, plan.metadata))
        .then((result) => { if (!finished) advance(task, result); },
          (error) => finish(`coordinator review: ${error.message}`));
      return;
    }
    client.response.write(frame({
      kind: task.kind,
      number: task.kind === 'review' ? clients[task.peer].pull : client.issue,
    }));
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
    if (finished || clients.length >= plan.members) {
      response.writeHead(409).end('all team member slots are taken');
      return;
    }

    const index = clients.length;
    const client = { response };
    response.writeHead(200, { 'Content-Type': 'application/x-ndjson' });
    response.write(frame({
      kind: 'assigned', repository: plan.repository, participant: index + 2, metadata: plan.metadata,
    }));
    if (latest) response.write(frame(latest));
    clients.push(client);

    createInterface({ input }).on('line', (line) => {
      if (finished) return;
      try {
        const result = JSON.parse(line);
        if (result.error) return finish(`participant ${index + 2}: ${result.error}`);
        const task = tasks[cursor];
        if (!dispatched || task.index !== index || task.kind !== result.kind) {
          return finish(`unexpected submission result from participant ${index + 2}`);
        }
        if (task.kind !== 'review') {
          if (!Number.isSafeInteger(result.number) || result.number < 1) {
            return finish(`invalid ${task.kind} number from participant ${index + 2}`);
          }
          client[task.kind] = result.number;
        }
        advance(task, result.outcome);
      } catch {
        finish(`invalid submission result from participant ${index + 2}`);
      }
    });
    response.once('close', () => {
      if (!finished) finish(`participant ${index + 2} disconnected before the submission finished`);
    });
    dispatch();
  });

  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, '0.0.0.0', () => {
      try {
        plan = initialize();
        const members = Array.from({ length: plan.members }, (_, index) => index);
        tasks = members.flatMap((index) => [
          { kind: 'issue', index }, { kind: 'pull', index },
        ]).concat(plan.members === 1 ? [{ kind: 'review', index: -1, peer: 0 }] : members.map((index) => ({
          kind: 'review', index, peer: (index + 1) % plan.members,
        })));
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
        if (task.kind === 'review') output.write(frame({ kind: task.kind, outcome: result }));
        else if (task.kind !== 'assigned') output.write(frame({ kind: task.kind, number: result }));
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
