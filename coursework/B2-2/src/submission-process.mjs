import { execFileSync } from 'node:child_process';
import { render } from './submission-git.mjs';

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

  function restoreMainProtection() {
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
              dismiss_stale_reviews_on_push: true,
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

  try {
    return pushMain();
  } finally {
    restoreMainProtection();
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

export function openIssue(repository, values, metadata) {
  return gh('issue', 'create', '--repo', `github.com/${repository}`,
    '--title', render(metadata.issueTitle, values), '--body', render(metadata.issueBody, values));
}

export function openPull(repository, values, branch, issue, metadata) {
  const body = `${render(metadata.pullBody, values)}\n\nCloses #${issue}`;
  return gh('pr', 'create', '--repo', `github.com/${repository}`, '--base', 'main', '--head', branch,
    '--title', render(metadata.pullTitle, values), '--body', body);
}

export function inspectPeerPull(repository, number) {
  const target = `github.com/${repository}`;
  const login = gh('api', '--hostname', 'github.com', 'user', '--jq', '.login');
  const pull = JSON.parse(gh('pr', 'view', String(number), '--repo', target,
    '--json', 'author,headRefOid,state,title'));
  if (pull.state !== 'OPEN' || pull.author?.login?.toLowerCase() === login.toLowerCase()) return null;
  const diff = gh('pr', 'diff', String(number), '--repo', target);
  return { ...pull, diff };
}

export function approvePeerPull(repository, number, pull, approvalBody) {
  const current = JSON.parse(gh('pr', 'view', String(number), '--repo', `github.com/${repository}`,
    '--json', 'headRefOid,state'));
  if (current.state !== 'OPEN' || current.headRefOid !== pull.headRefOid) {
    throw new Error(`PR #${number} changed after its diff was displayed`);
  }
  return gh('api', '--hostname', 'github.com', `repos/${repository}/pulls/${number}/reviews`,
    '--method', 'POST', '-f', 'event=APPROVE', '-f', `commit_id=${pull.headRefOid}`,
    '-f', `body=${approvalBody}`, '--jq', '.html_url');
}

export function mergePull(repository, number, issue, branch, head) {
  const target = `github.com/${repository}`;
  const view = () => JSON.parse(gh('pr', 'view', String(number), '--repo', target,
    '--json', 'headRefOid,state,url,reviewDecision,baseRefName,headRefName,isCrossRepository,closingIssuesReferences'));
  const pull = view();
  const linked = pull.closingIssuesReferences.some(({ number: linkedNumber, repository: source }) =>
    linkedNumber === issue && `${source.owner.login}/${source.name}`.toLowerCase() === repository.toLowerCase());
  if (pull.baseRefName !== 'main' || pull.headRefName !== branch || pull.isCrossRepository || !linked) {
    throw new Error(`PR #${number} does not match the expected branch and linked issue #${issue}`);
  }
  if (head && pull.headRefOid !== head) throw new Error(`PR #${number} has not reached the resolved commit`);
  if (pull.state !== 'MERGED') {
    if (pull.state !== 'OPEN' || pull.reviewDecision !== 'APPROVED') {
      throw new Error(`PR #${number} is not open with an approval`);
    }
    gh('pr', 'merge', String(number), '--repo', target, '--merge', '--match-head-commit', pull.headRefOid);
    if (view().state !== 'MERGED') throw new Error(`PR #${number} has not merged yet`);
  }
  const issueState = () => gh('issue', 'view', String(issue), '--repo', target, '--json', 'state', '--jq', '.state');
  if (issueState() !== 'CLOSED') {
    gh('issue', 'close', String(issue), '--repo', target);
    if (issueState() !== 'CLOSED') throw new Error(`issue #${issue} is still open after merging PR #${number}`);
  }
  return pull.url;
}
