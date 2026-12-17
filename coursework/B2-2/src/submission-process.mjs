import { execFileSync } from 'node:child_process';

const gh = (...args) => execFileSync('gh', args, { encoding: 'utf8' }).trim();

export function closeOpenWork(repository) {
  const endpoint = `repos/${repository}`;
  const api = (...args) => gh('api', '--hostname', 'github.com', ...args);
  const open = (kind) => JSON.parse(api(`${endpoint}/${kind}`, '--method', 'GET',
    '-f', 'state=open', '--paginate', '--slurp')).flat();
  const close = (kind, number) => api(`${endpoint}/${kind}/${number}`, '--method', 'PATCH', '-f', 'state=closed');
  for (const { number } of open('pulls')) {
    close('pulls', number);
  }
  for (const issue of open('issues')) {
    if (!issue.pull_request) close('issues', issue.number);
  }
}

export function openSubmission(repository, participant, branch) {
  const title = `B2-2 participant ${participant}`;
  const target = `github.com/${repository}`;
  const issue = gh('issue', 'create', '--repo', target, '--title', title, '--body', title);
  const number = issue.split('/').at(-1);
  const pull = gh('pr', 'create', '--repo', target, '--base', 'main', '--head', branch,
    '--title', title, '--body', `Closes #${number}`);
  return { issue, pull };
}
