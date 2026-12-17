import { randomBytes } from 'node:crypto';
import { mkdirSync, readFileSync, renameSync, rmdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { dirname } from 'node:path';
import { progressRecord } from './submission-plan.mjs';

export function withStateInitialization(path, initialize) {
  mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
  const lock = `${path}.lock`;
  mkdirSync(lock, { mode: 0o700 });
  try {
    return initialize();
  } finally {
    rmdirSync(lock);
  }
}

export function initializeState(path, plan) {
  const tokens = Object.fromEntries(Array.from({ length: plan.teamSize }, (_, index) => [
    index + 1, randomBytes(32).toString('hex'),
  ]));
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
  const state = readState(path);
  let { progress } = state;
  const { plan, tokens } = state;
  const participants = new Map(Object.entries(tokens).map(([key, token]) => [`Bearer ${token}`, Number(key)]));
  const server = createServer({ requestTimeout: 10_000 }, async (request, response) => {
    const send = (status, data) => {
      response.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
      response.end(JSON.stringify(data));
    };
    const participant = participants.get(request.headers.authorization);
    if (!participant) return send(401, { error: 'invalid participant token' });
    if (request.method === 'GET' && request.url === '/status') return send(200, { participant, plan, progress });
    if (request.method !== 'PUT' || request.url !== '/progress') return send(404, { error: 'unknown endpoint' });

    let record;
    try {
      record = progressRecord(plan.repository, await readProgress(request));
    } catch (error) {
      return send(400, { error: error.message });
    }
    const previous = progress[participant];
    if (previous?.pullRequest && !record.pullRequest) {
      return send(409, { error: 'evidence already exists; use record to update it explicitly' });
    }
    const updated = { ...progress, [participant]: record };
    try {
      saveState(path, { ...state, progress: updated });
    } catch {
      return send(500, { error: 'could not save coordinator state' });
    }
    progress = updated;
    return send(200, record);
  });
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, '127.0.0.1', () => resolve(server));
  });
}

export function coordinator(address, token) {
  const url = new URL(address);
  if (url.protocol !== 'http:' || url.hostname !== '127.0.0.1' || url.origin + '/' !== url.href) {
    throw new Error('--server must be http://127.0.0.1:PORT (use an SSH tunnel for a remote coordinator)');
  }
  if (!/^[0-9a-f]{64}$/.test(token ?? '')) throw new Error('set B2_2_TOKEN to your coordinator-issued participant token');
  async function request(path, record) {
    const response = await fetch(new URL(path, url), {
      method: record ? 'PUT' : 'GET',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: record ? JSON.stringify(record) : undefined,
      redirect: 'error',
      signal: AbortSignal.timeout(10_000),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(`coordinator ${response.status}: ${data.error}`);
    return data;
  }
  return { status: () => request('/status'), record: (data) => request('/progress', data) };
}
