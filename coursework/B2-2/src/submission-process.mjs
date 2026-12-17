import { execFileSync } from 'node:child_process';
import { pushParticipant } from './submission-git.mjs';
import { isAccount, isOid, isRepository, issueNumber, participantBranch, progressRecord } from './submission-plan.mjs';

function gh(...args) {
  return runGh(args);
}

function runGh(args, input) {
  return execFileSync('gh', args, {
    encoding: 'utf8',
    env: { ...process.env, GH_PROMPT_DISABLED: '1' },
    input,
    stdio: [input === undefined ? 'ignore' : 'pipe', 'pipe', 'inherit'],
  }).trim();
}

function githubApi(...args) {
  return gh('api', '--hostname', 'github.com', ...args);
}

function listGitHubItems(endpoint, ...fields) {
  return JSON.parse(githubApi(endpoint, '--method', 'GET', ...fields, '--paginate', '--slurp')).flat();
}

function closeOpenRepositoryWork(repository) {
  if (!isRepository(repository)) throw new Error('invalid GitHub repository for retry cleanup');
  const endpoint = `repos/${repository}`;
  if (githubApi(endpoint, '--jq', '.permissions.admin') !== 'true') {
    throw new Error(`repository-wide retry requires administrator access to ${repository}`);
  }
  const pulls = listGitHubItems(`${endpoint}/pulls`, '-f', 'state=open');
  const issues = listGitHubItems(`${endpoint}/issues`, '-f', 'state=open').filter((issue) => !issue.pull_request);
  if ([...pulls, ...issues].some(({ number }) => !Number.isSafeInteger(number) || number < 1)) {
    throw new Error('GitHub returned an invalid PR or issue number during retry cleanup');
  }
  for (const { number } of pulls) githubApi(`${endpoint}/pulls/${number}`, '--method', 'PATCH', '-f', 'state=closed');
  for (const { number } of issues) githubApi(`${endpoint}/issues/${number}`, '--method', 'PATCH', '-f', 'state=closed');
  return { pulls: pulls.length, issues: issues.length };
}

export function teamRepository(repository) {
  const { nameWithOwner } = JSON.parse(gh('repo', 'view', `github.com/${repository}`, '--json', 'nameWithOwner'));
  if (!isRepository(nameWithOwner) || nameWithOwner.toLowerCase() !== repository.toLowerCase()) {
    throw new Error(`GitHub resolved a different repository for ${repository}`);
  }
  return nameWithOwner;
}

function mainRuleset(repository) {
  const endpoint = `repos/${repository}/rulesets`;
  const name = 'B2-2 PR-only main';
  const rulesets = listGitHubItems(endpoint);
  const known = rulesets.find((ruleset) => ruleset.name === name && ruleset.source?.toLowerCase() === repository.toLowerCase());
  if (!known) return { endpoint, name };

  const resource = `${endpoint}/${known.id}`;
  const current = JSON.parse(githubApi(resource));
  const ref = current.conditions?.ref_name;
  if (!['active', 'disabled'].includes(current.enforcement) || current.target !== 'branch'
    || current.bypass_actors?.length !== 0 || ref?.include?.length !== 1 || ref.include[0] !== 'refs/heads/main'
    || ref.exclude?.length !== 0 || current.rules?.length !== 1 || current.rules[0].type !== 'pull_request'
    || !(current.rules[0].parameters?.required_approving_review_count >= 1)) {
    throw new Error(`check the ${name} ruleset: main must require a PR and an approval with an empty bypass list`);
  }
  return { endpoint, resource, name };
}

function setRulesetEnforcement(resource, enforcement) {
  githubApi(resource, '--method', 'PUT', '-f', `enforcement=${enforcement}`);
}

function protectMain({ endpoint, resource, name }) {
  if (resource) {
    setRulesetEnforcement(resource, 'active');
    return;
  }
  const desired = {
    name, target: 'branch', enforcement: 'active', bypass_actors: [],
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
  };
  runGh(['api', '--hostname', 'github.com', endpoint, '--method', 'POST', '--input', '-'], JSON.stringify(desired));
}

export function resetSubmissionRepository(repository, resetBranches) {
  const endpoint = `repos/${repository}`;
  if (githubApi(endpoint, '--jq', '.permissions.admin') !== 'true') {
    throw new Error(`starting a submission requires administrator access to ${repository}`);
  }
  if (githubApi(endpoint, '--jq', '.default_branch') !== 'main') {
    throw new Error('set the team repository default branch to main before starting');
  }
  const rule = mainRuleset(repository);
  let branches;
  try {
    if (rule.resource) setRulesetEnforcement(rule.resource, 'disabled');
    branches = resetBranches();
  } finally {
    try {
      protectMain(rule);
    } catch (error) {
      throw new Error(`could not enforce the B2-2 main ruleset for ${repository}: ${error.message}`, { cause: error });
    }
  }
  return { branches, ...closeOpenRepositoryWork(repository) };
}

function linkedBody(repository, issue, body) {
  const number = issueNumber(repository, issue);
  return `${body.trimEnd()}\n\nCloses #${number}`;
}

export function publishParticipant({ plan, participant, session, prepared, reportCleanup }) {
  const { repository, tip } = plan;
  const { head } = prepared;
  if (!isRepository(repository) || !isOid(head) || !isOid(tip)) throw new Error('invalid repository or prepared head');
  const login = gh('api', '--hostname', 'github.com', 'user', '--jq', '.login');
  if (!isAccount(login)) throw new Error('could not identify the authenticated GitHub account');
  if (prepared.account && prepared.account.toLowerCase() !== login.toLowerCase()) {
    throw new Error(`sign in with the GitHub account already recorded for this participant (${prepared.account})`);
  }

  const branch = participantBranch(participant);
  const target = `github.com/${repository}`;
  const [owner] = repository.split('/');
  const existingPulls = listGitHubItems(`repos/${repository}/pulls`,
    '-f', `head=${owner}:${branch}`, '-f', 'base=main', '-f', 'state=all');
  const marker = `<!-- B2-2 plan ${tip} participant ${participant}${session ? ` session ${session}` : ''} -->`;
  const issues = listGitHubItems(`repos/${repository}/issues`,
    '-f', `creator=${login}`, '-f', 'state=all');
  const previousIssue = issues.find((issue) => !issue.pull_request && issue.body?.includes(marker));
  const matchingPulls = existingPulls.filter((pull) =>
    pull.head.sha === head && (!session || pull.body?.includes(marker)));
  const previousPull = matchingPulls.find((pull) => pull.merged_at) ?? matchingPulls[0];
  if (previousPull?.merged_at) {
    return progressRecord(repository, { ...prepared, account: login,
      issue: prepared.issue ?? previousIssue?.html_url, pullRequest: previousPull.html_url });
  }
  const retry = prepared.issue || prepared.pullRequest || previousIssue || previousPull;
  if (!retry && existingPulls.some((pull) => pull.state === 'open')) {
    throw new Error('an open PR already uses this branch for a different commit');
  }
  if (githubApi(`repos/${repository}`, '--jq', '.permissions.push') !== 'true') {
    throw new Error(`GitHub account ${login} needs write access to ${repository} to publish ${branch}`);
  }
  if (retry) {
    reportCleanup(closeOpenRepositoryWork(repository));
    prepared = { head, account: prepared.account };
  }
  pushParticipant(repository, branch, head);
  const title = `B2-2 participant ${participant} submission`;
  const issue = gh('issue', 'create', '--repo', target,
    `--title=${title}`, `--body=Track the assigned B2-2 changes for review.\n\n${marker}`);
  const record = progressRecord(repository, { ...prepared, account: login, issue });
  const body = linkedBody(repository, record.issue,
    `## What\nApply the assigned B2-2 contribution commits.\n\n## Why\nReview the assigned work before merging into main.\n\n## How to verify\nInspect the changed files and run the relevant B2-2 checks.\n\n${marker}`);
  const pullRequest = gh('pr', 'create', '--repo', target, '--base', 'main',
    '--head', branch,
    `--title=${title}`, `--body=${body}`);
  return progressRecord(repository, { ...record, pullRequest });
}
