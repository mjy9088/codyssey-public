import { createHash, randomBytes } from 'node:crypto';
import { linkSync, mkdirSync, readFileSync, renameSync, rmdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { dirname, join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { progressRecord } from './submission-plan.mjs';

export async function withStateLock(path, operation) {
  mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
  const lock = `${path}.lock`;
  mkdirSync(lock, { mode: 0o700 });
  try {
    return await operation();
  } finally {
    rmdirSync(lock);
  }
}

export function initializeState(path, plan) {
  const tokens = { 1: randomBytes(32).toString('hex') };
  mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
  writeFileSync(path, JSON.stringify({ plan, tokens, progress: {} }, null, 2) + '\n', { flag: 'wx', mode: 0o600 });
}

export function readState(path) {
  if (statSync(path).mode & 0o077) throw new Error('state contains participant tokens; restrict it with chmod 600');
  return JSON.parse(readFileSync(path, 'utf8'));
}

function saveState(path, state) {
  const temporary = `${path}.${randomBytes(8).toString('hex')}.tmp`;
  writeFileSync(temporary, JSON.stringify(state, null, 2) + '\n', { flag: 'wx', mode: 0o600 });
  try {
    renameSync(temporary, path);
  } finally {
    rmSync(temporary, { force: true });
  }
}

async function readProgress(request) {
  const chunks = [];
  let length = 0;
  for await (const chunk of request) {
    length += chunk.length;
    if (length <= 16_384) chunks.push(chunk);
  }
  if (length > 16_384) throw new Error('progress record is too large');
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

export function listen(path, port) {
  let state = readState(path);
  const { plan } = state;
  const registrations = state.registrations ?? {};
  const participants = new Map([
    [`Bearer ${state.tokens[1]}`, 1],
    ...Object.entries(registrations).map(([slot, token]) => [`Bearer ${token}`, Number(slot)]),
  ]);
  const server = createServer({ requestTimeout: 10_000 }, async (request, response) => {
    const send = (status, data) => {
      response.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
      response.end(JSON.stringify(data));
    };
    const authorization = request.headers.authorization;
    const participant = participants.get(authorization);
    const status = (slot) => ({ participant: slot, plan, progress: state.progress });
    if (request.method === 'POST' && request.url === '/join') {
      if (!/^Bearer [0-9a-f]{64}$/.test(authorization ?? '')) return send(400, { error: 'invalid registration credential' });
      if (participant === 1) return send(403, { error: 'slot 1 belongs to the coordinator' });
      if (participant) return send(200, status(participant));
      const slot = Array.from({ length: plan.teamSize - 1 }, (_, index) => index + 2)
        .find((number) => !state.registrations?.[number] && !state.progress[number]);
      if (slot === undefined) return send(409, { error: 'all team member slots are taken' });
      const updated = { ...state, registrations: { ...state.registrations, [slot]: authorization.slice(7) } };
      try {
        saveState(path, updated);
      } catch {
        return send(500, { error: 'could not save coordinator state' });
      }
      state = updated;
      participants.set(authorization, slot);
      return send(200, status(slot));
    }
    if (!participant) return send(401, { error: 'invalid participant token' });
    if (request.method === 'GET' && request.url === '/status') return send(200, status(participant));
    if (request.method !== 'PUT' || request.url !== '/progress') return send(404, { error: 'unknown endpoint' });

    let record;
    try {
      record = progressRecord(plan.repository, await readProgress(request));
    } catch (error) {
      return send(400, { error: error.message });
    }
    const previous = state.progress[participant];
    if (previous?.pullRequest && !record.pullRequest) {
      return send(409, { error: 'evidence already exists; use record to update it explicitly' });
    }
    const updated = { ...state, progress: { ...state.progress, [participant]: record } };
    try {
      saveState(path, updated);
    } catch {
      return send(500, { error: 'could not save coordinator state' });
    }
    state = updated;
    return send(200, record);
  });
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, '0.0.0.0', () => resolve(server));
  });
}

function registrationCredential(directory, origin, register) {
  const key = createHash('sha256').update(origin).digest('hex');
  const path = join(directory, `b2-2-${key}.credential`);
  if (register) {
    const temporary = `${path}.${randomBytes(8).toString('hex')}.tmp`;
    writeFileSync(temporary, randomBytes(32).toString('hex'), { flag: 'wx', mode: 0o600 });
    try {
      linkSync(temporary, path);
    } catch (error) {
      if (error.code !== 'EEXIST') throw error;
    } finally {
      rmSync(temporary, { force: true });
    }
  }
  try {
    if (statSync(path).mode & 0o077) throw new Error('restrict the local registration credential with chmod 600');
    return readFileSync(path, 'utf8');
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    throw new Error('join this coordinator from your clone first');
  }
}

export function coordinator(address, { gitDirectory, register = false, statePath } = {}) {
  const url = new URL(address);
  if (url.protocol !== 'http:' || url.origin + '/' !== url.href) {
    throw new Error('use the plain coordinator URL, for example http://127.0.0.1:8212');
  }
  if (statePath && !['127.0.0.1', 'localhost'].includes(url.hostname)) {
    throw new Error('coordinator state can only be used with a loopback URL');
  }
  const token = statePath ? readState(statePath).tokens[1] : registrationCredential(gitDirectory, url.origin, register);
  async function request(method, path, record) {
    for (let attempt = 0; ; attempt++) {
      let response;
      let body;
      try {
        response = await fetch(new URL(path, url), {
          method,
          headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', Connection: 'close' },
          body: record ? JSON.stringify(record) : undefined,
          redirect: 'error',
          signal: AbortSignal.timeout(10_000),
        });
        body = await response.text();
      } catch (error) {
        if (attempt === 2) {
          const detail = error.cause?.code ?? error.message;
          throw new Error(`coordinator ${method} ${path} at ${url.origin} failed after 3 attempts (${detail})`, { cause: error });
        }
        await delay(100 * (attempt + 1));
        continue;
      }
      const data = JSON.parse(body);
      if (!response.ok) throw new Error(`coordinator ${response.status}: ${data.error}`);
      return data;
    }
  }
  return {
    join: () => request('POST', '/join'),
    status: () => request('GET', '/status'),
    record: (data) => request('PUT', '/progress', data),
  };
}
