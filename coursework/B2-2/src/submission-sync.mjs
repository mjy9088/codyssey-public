import { createServer } from 'node:http';

export function listen(initialize, port) {
  let plan;
  let index = 0;
  const server = createServer((request, response) => {
    if (request.method !== 'POST' || request.url !== '/join') {
      response.writeHead(404).end();
      return;
    }
    if (index >= plan.commits.length) {
      response.writeHead(409).end('all team member slots are taken');
      return;
    }
    response.end(JSON.stringify({ repository: plan.repository, participant: index + 2, commit: plan.commits[index++] }));
  });
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, '0.0.0.0', () => {
      try {
        plan = initialize();
        resolve(server);
      } catch (error) {
        server.close(() => reject(error));
      }
    });
  });
}

export async function joinCoordinator(address) {
  const response = await fetch(new URL('/join', address), { method: 'POST' });
  if (!response.ok) throw new Error((await response.text()) || `coordinator returned ${response.status}`);
  return response.json();
}
