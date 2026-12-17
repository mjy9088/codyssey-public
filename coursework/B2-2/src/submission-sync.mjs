import { randomBytes } from 'node:crypto';
import { createServer } from 'node:http';

export function listen(initializePlan, port) {
  let plan;
  let nextParticipant = 2;
  const session = randomBytes(8).toString('hex');
  const server = createServer({ requestTimeout: 10_000 }, (request, response) => {
    const send = (status, data) => {
      response.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
      response.end(JSON.stringify(data));
    };
    if (request.method !== 'POST' || request.url !== '/join') return send(404, { error: 'unknown endpoint' });
    if (!plan) return send(503, { error: 'coordinator plan is unavailable' });
    if (nextParticipant > plan.teamSize) return send(409, { error: 'all team member slots are taken' });
    const participant = nextParticipant;
    nextParticipant += 1;
    send(200, { participant, session, plan });
  });
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, '0.0.0.0', () => {
      try {
        plan = initializePlan();
        resolve(server);
      } catch (error) {
        server.close(() => reject(error));
      }
    });
  });
}

export async function joinCoordinator(address) {
  const url = new URL(address);
  if (url.protocol !== 'http:' || url.origin + '/' !== url.href) {
    throw new Error('use the plain coordinator URL, for example http://127.0.0.1:8212');
  }
  let response;
  let body;
  try {
    response = await fetch(new URL('/join', url), {
      method: 'POST',
      headers: { Connection: 'close' },
      redirect: 'error',
      signal: AbortSignal.timeout(10_000),
    });
    body = await response.json();
  } catch (error) {
    throw new Error(`could not join ${url.origin}: ${error.cause?.code ?? error.message}`, { cause: error });
  }
  if (!response.ok) throw new Error(`coordinator ${response.status}: ${body.error}`);
  return body;
}
