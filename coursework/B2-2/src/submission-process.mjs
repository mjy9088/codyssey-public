import { execFileSync } from 'node:child_process';
import { isAccount, isOid, isRepository, progressRecord } from './submission-plan.mjs';

export function participantEnvironment() {
  const env = { ...process.env };
  delete env.B2_2_TOKEN;
  return env;
}

function gh(...args) {
  return execFileSync('gh', args, {
    encoding: 'utf8',
    env: { ...participantEnvironment(), GH_PROMPT_DISABLED: '1' },
    stdio: ['ignore', 'pipe', 'inherit'],
  }).trim();
}

export function teamRepository(repository) {
  const { nameWithOwner } = JSON.parse(gh('repo', 'view', `github.com/${repository}`, '--json', 'nameWithOwner'));
  if (!isRepository(nameWithOwner) || nameWithOwner.toLowerCase() !== repository.toLowerCase()) {
    throw new Error(`GitHub resolved a different repository for ${repository}`);
  }
  return nameWithOwner;
}

export function createPullRequest({ repository, branch, head, title, body }) {
  if (!isRepository(repository) || !isOid(head)) throw new Error('invalid repository or prepared head');
  const login = gh('api', '--hostname', 'github.com', 'user', '--jq', '.login');
  if (!isAccount(login)) throw new Error('could not identify the authenticated GitHub account');
  const fork = `${login}/${repository.split('/')[1]}`;
  const actual = gh('api', '--hostname', 'github.com', `repos/${fork}/git/ref/heads/${branch}`, '--jq', '.object.sha');
  if (actual !== head) throw new Error(`push the recorded commit ${head} to ${fork}:${branch} before opening a PR`);
  const url = gh('pr', 'create', '--repo', `github.com/${repository}`, '--base', 'main', '--head', `${login}:${branch}`,
    `--title=${title}`, `--body=${body}`);
  return progressRecord(repository, { head, account: login, pullRequest: url });
}
