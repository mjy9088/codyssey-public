import { execFileSync } from 'node:child_process';

const gh = (...args) => execFileSync('gh', args, { encoding: 'utf8' }).trim();

export function resetProtectedMain(repository, pushMain) {
  const endpoint = `repos/${repository}/rulesets`;
  const api = (...args) => gh('api', '--hostname', 'github.com', ...args);
  const name = 'B2-2 PR-only main';
  const rules = JSON.parse(api(endpoint, '--method', 'GET', '-F', 'includes_parents=false',
    '--paginate', '--slurp')).flat();
  const previous = rules.find((rule) => rule.name === name
    && rule.source?.toLowerCase() === repository.toLowerCase());
  if (previous) api(`${endpoint}/${previous.id}`, '--method', 'DELETE');

  try {
    return pushMain();
  } finally {
    try {
      execFileSync('gh', ['api', '--hostname', 'github.com', endpoint, '--method', 'POST', '--input', '-'], {
        input: JSON.stringify({
          name,
          target: 'branch',
          enforcement: 'active',
          bypass_actors: [],
          conditions: { ref_name: { include: ['refs/heads/main'], exclude: [] } },
          rules: [{
            type: 'pull_request',
            parameters: {
              required_approving_review_count: 1,
              dismiss_stale_reviews_on_push: false,
              require_code_owner_review: false,
              require_last_push_approval: false,
              required_review_thread_resolution: false,
            },
          }],
        }),
      });
    } catch (error) {
      throw new Error(`could not restore ${name} in ${repository}: ${error.message}`, { cause: error });
    }
  }
}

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
