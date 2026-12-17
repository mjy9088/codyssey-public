import { execFileSync } from 'node:child_process';
import { pushParticipant } from './submission-git.mjs';
import { isOid, isRepository, issueNumber, participantBranch, pullRequestLink } from './submission-plan.mjs';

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
  const endpoint = `repos/${repository}`;
  const pulls = listGitHubItems(`${endpoint}/pulls`, '-f', 'state=open');
  const issues = listGitHubItems(`${endpoint}/issues`, '-f', 'state=open').filter((issue) => !issue.pull_request);
  if ([...pulls, ...issues].some(({ number }) => !Number.isSafeInteger(number) || number < 1)) {
    throw new Error('GitHub returned an invalid PR or issue number during startup cleanup');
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
  if (!isRepository(repository)) throw new Error('invalid submission repository for reset');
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

export function publishParticipant({ plan, participant, head }) {
  const { repository } = plan;
  if (!isRepository(repository) || !isOid(head)) throw new Error('invalid repository or prepared head');
  if (githubApi(`repos/${repository}`, '--jq', '.permissions.push') !== 'true') {
    throw new Error(`the signed-in GitHub account needs write access to ${repository}`);
  }
  const branch = participantBranch(participant);
  pushParticipant(repository, branch, head);
  const target = `github.com/${repository}`;
  const title = `B2-2 participant ${participant} submission`;
  const issue = gh('issue', 'create', '--repo', target,
    `--title=${title}`, '--body=Track the assigned B2-2 changes for review.');
  const body = linkedBody(repository, issue,
    '## What\nApply the assigned B2-2 contribution commits.\n\n## Why\nReview the assigned work before merging into main.\n\n## How to verify\nInspect the changed files and run the relevant B2-2 checks.');
  try {
    const pullRequest = gh('pr', 'create', '--repo', target, '--base', 'main', '--head', branch,
      `--title=${title}`, `--body=${body}`);
    return { issue, pullRequest: pullRequestLink(repository, pullRequest) };
  } catch (error) {
    throw new Error(`issue created at ${issue}, but the PR step failed: ${error.message}`, { cause: error });
  }
}
