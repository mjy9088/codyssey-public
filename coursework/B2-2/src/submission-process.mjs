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

export function teamRepository(repository) {
  const { nameWithOwner } = JSON.parse(gh('repo', 'view', `github.com/${repository}`, '--json', 'nameWithOwner'));
  if (!isRepository(nameWithOwner) || nameWithOwner.toLowerCase() !== repository.toLowerCase()) {
    throw new Error(`GitHub resolved a different repository for ${repository}`);
  }
  return nameWithOwner;
}

export function protectMain(repository) {
  const endpoint = `repos/${repository}/rulesets`;
  const api = (...args) => gh('api', '--hostname', 'github.com', ...args);
  if (api(`repos/${repository}`, '--jq', '.default_branch') !== 'main') {
    throw new Error('set the team repository default branch to main before starting');
  }
  const name = 'B2-2 PR-only main';
  const rulesets = JSON.parse(api(endpoint, '--paginate', '--slurp')).flat();
  const known = rulesets.find((ruleset) => ruleset.name === name && ruleset.source?.toLowerCase() === repository.toLowerCase());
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
  if (!known) {
    runGh(['api', '--hostname', 'github.com', endpoint, '--method', 'POST', '--input', '-'], JSON.stringify(desired));
  } else {
    const current = JSON.parse(api(`${endpoint}/${known.id}`));
    const ref = current.conditions?.ref_name;
    if (current.enforcement !== 'active' || current.target !== 'branch'
      || current.bypass_actors?.length !== 0 || !ref?.include.includes('refs/heads/main') || ref.exclude.length
      || !current.rules?.some((rule) => rule.type === 'pull_request' && rule.parameters.required_approving_review_count >= 1)) {
      throw new Error(`check the ${name} ruleset: main must require a PR and an approval with an empty bypass list`);
    }
  }
}

function linkedBody(repository, issue, body) {
  const number = issueNumber(repository, issue);
  return `${body.trimEnd()}\n\nCloses #${number}`;
}

export function createPullRequest({ repository, branch, head, title, body, issue }) {
  if (!isRepository(repository) || !isOid(head)) throw new Error('invalid repository or prepared head');
  body = linkedBody(repository, issue, body);
  const login = gh('api', '--hostname', 'github.com', 'user', '--jq', '.login');
  if (!isAccount(login)) throw new Error('could not identify the authenticated GitHub account');
  const fork = `${login}/${repository.split('/')[1]}`;
  const actual = gh('api', '--hostname', 'github.com', `repos/${fork}/git/ref/heads/${branch}`, '--jq', '.object.sha');
  if (actual !== head) throw new Error(`push the recorded commit ${head} to ${fork}:${branch} before opening a PR`);
  const url = gh('pr', 'create', '--repo', `github.com/${repository}`, '--base', 'main', '--head', `${login}:${branch}`,
    `--title=${title}`, `--body=${body}`);
  return progressRecord(repository, { head, account: login, issue, pullRequest: url });
}

export function publishParticipant({ plan, participant, prepared }) {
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
  const [owner, name] = repository.split('/');
  const source = owner.toLowerCase() === login.toLowerCase() ? repository : `${login}/${name}`;
  const api = (...args) => gh('api', '--hostname', 'github.com', ...args);
  const existingPulls = JSON.parse(api(`repos/${repository}/pulls`, '--method', 'GET',
    '-f', `head=${login}:${branch}`, '-f', 'base=main', '-f', 'state=all', '--paginate', '--slurp')).flat();
  const existingPull = existingPulls.find((pull) => pull.head.sha === head);
  if (!existingPull && existingPulls.some((pull) => pull.state === 'open')) {
    throw new Error('an open PR already uses this branch for a different commit');
  }
  if (!existingPull) {
    if (source !== repository) {
      gh('repo', 'fork', target, '--clone=false', '--remote=false');
      const parent = api(`repos/${source}`, '--jq', '.parent.full_name');
      if (parent.toLowerCase() !== repository.toLowerCase()) {
        throw new Error(`${source} is not a direct fork of ${repository}`);
      }
    }
    pushParticipant(source, branch, head);
  }
  const title = `B2-2 participant ${participant} submission`;
  const marker = `<!-- B2-2 plan ${tip} participant ${participant} -->`;
  const issues = prepared.issue ? [] : JSON.parse(api(`repos/${repository}/issues`, '--method', 'GET',
    '-f', `creator=${login}`, '-f', 'state=all', '--paginate', '--slurp')).flat();
  const existingIssue = issues.find((issue) => !issue.pull_request && issue.body?.includes(marker));
  const issue = prepared.issue ?? existingIssue?.html_url ?? gh('issue', 'create', '--repo', target,
    `--title=${title}`, `--body=Track the assigned B2-2 changes for review.\n\n${marker}`);
  const record = progressRecord(repository, { ...prepared, account: login, issue });
  const body = linkedBody(repository, record.issue,
    '## What\nApply the assigned B2-2 contribution commits.\n\n## Why\nReview the assigned work before merging into main.\n\n## How to verify\nInspect the changed files and run the relevant B2-2 checks.');
  const pullRequest = existingPull?.html_url ?? gh('pr', 'create', '--repo', target, '--base', 'main',
    '--head', source === repository ? branch : `${login}:${branch}`,
    `--title=${title}`, `--body=${body}`);
  const published = progressRecord(repository, { ...record, pullRequest });
  if (existingPull && !existingPull.body?.split(/\r?\n/).includes(`Closes #${issueNumber(repository, record.issue)}`)) {
    gh('pr', 'edit', published.pullRequest, `--body=${linkedBody(repository, record.issue, existingPull.body ?? '')}`);
  }
  return published;
}
