import { existsSync } from 'node:fs';
import { networkInterfaces } from 'node:os';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { captureHistory, checkoutPrefix, fetchSubmissionPlan, gitDirectory, participantCheckout, planBase, planCommits, prepareBranch, publishCourseworkPlan, publishPlan, requireNoGitOperation, resolveCommit, selectTodo } from '../src/submission-git.mjs';
import { isRepository, participantBranch, rolesFor } from '../src/submission-plan.mjs';
import { createPullRequest, protectMain, publishParticipant, teamRepository } from '../src/submission-process.mjs';
import { renderSubmission } from '../src/submission-report.mjs';
import { coordinator, initializeState, listen, readState, withStateLock } from '../src/submission-sync.mjs';

const statePath = 'artifacts/b2-2/state.json';
const defaultPort = 8212;

const usage = `Usage: just submit <command> [options]
  start   <github-owner>/<github-repo> <number>  (3, 4, or 5)
  join    URL [--local]
  init    --state FILE --repo OWNER/REPO --team-size 3|4|5 --base REF --plan REF
  serve   --state FILE [--port PORT]
  status  --server URL [--state FILE]
  prepare --server URL --participant NUMBER --onto REF
  pr      --server URL --title TITLE --body BODY [--issue URL]
  record  --server URL --head REF [--state FILE] [--account LOGIN] [--issue URL] [--pr URL] [--review URL ...]
  export  --state FILE --history REF [--conflict URL] [--troubleshooting URL]

Join assigns participant numbers in connection order. Serve binds to 0.0.0.0.
Join prepares and publishes the branch, issue, and PR using your gh account.
Use --local to prepare and record the branch without publishing it.
Retrying an unrecorded publication closes existing open PRs and issues in the team repository (admin only).
Export writes the index to stdout. See SUBMISSION.md for the complete workflow.`;

const commands = {
  init: ['state', 'repo', 'team-size', 'base', 'plan'],
  serve: ['state', 'port'],
  status: ['server', 'state'],
  prepare: ['server', 'participant', 'onto'],
  pr: ['server', 'title', 'body', 'issue'],
  record: ['server', 'head', 'state', 'account', 'issue', 'pr', 'review'],
  export: ['state', 'history', 'conflict', 'troubleshooting'],
};

function options(command, args) {
  if (!Object.hasOwn(commands, command)) throw new Error(`unknown command ${command}; use --help`);
  return parseArgs({ args, options: Object.fromEntries(commands[command].map((name) => [
    name, { type: 'string', multiple: name === 'review' },
  ])) }).values;
}

function required(values, name) {
  if (!values[name]) throw new Error(`--${name} is required`);
  return values[name];
}

function number(value, label) {
  if (!/^\d+$/.test(value)) throw new Error(`--${label} must be an integer`);
  return Number(value);
}

async function serve(path, port) {
  const server = await listen(path, port);
  const boundPort = server.address().port;
  console.log(`http://127.0.0.1:${boundPort}`);
  const hosts = Object.values(networkInterfaces()).flat()
    .filter(({ family, internal }) => family === 'IPv4' && !internal).map(({ address }) => address);
  for (const host of new Set(hosts)) {
    console.log(`Team URL: http://${host}:${boundPort}`);
  }
}

async function start(repository, teamSize) {
  if (!isRepository(repository)) {
    throw new Error('submission repository must be <github-owner>/<github-repo>');
  }
  rolesFor(teamSize, 1);
  await withStateLock(statePath, () => initializeSession(repository, teamSize));
  protectMain(readState(statePath).plan.repository);
  await serve(statePath, defaultPort);
}

function initializeSession(repository, teamSize) {
  if (existsSync(statePath)) {
    const { plan } = readState(statePath);
    if (plan.repository.toLowerCase() !== repository.toLowerCase()) {
      throw new Error(`submission repository differs from the saved plan in ${statePath}`);
    }
    if (plan.teamSize !== teamSize) {
      throw new Error(`team size differs from the saved plan in ${statePath}`);
    }
  } else {
    requireNoGitOperation();
    const prefix = checkoutPrefix();
    if (prefix === 'coursework/B2-2/') {
      const target = teamRepository(repository);
      const plan = publishCourseworkPlan(target);
      initializeState(statePath, { repository: target, teamSize, ...plan });
      return;
    }
    if (prefix) throw new Error('run from coursework/B2-2 or the root of a standalone B2-2 team clone');
    const tip = resolveCommit('HEAD');
    const base = planBase(resolveCommit('refs/remotes/origin/main'), tip);
    const commits = planCommits(base, tip);
    if (!commits.length) {
      throw new Error('check out a plan branch with at least one contribution commit carrying a B2-2-Role trailer since its merge base with origin/main; see SUBMISSION.md');
    }
    const target = teamRepository(repository);
    publishPlan(target, tip);
    initializeState(statePath, { repository: target, teamSize, base, tip, commits });
  }
}

async function prepare(client, status, participant, onto) {
  if (participant !== status.participant) throw new Error('coordinator 403: token belongs to another participant');
  if (status.progress[participant]?.pullRequest) throw new Error('evidence already recorded for this participant');
  const result = prepareBranch(status.plan, participant, onto);
  if (!result) return console.log('No annotated commits assigned to this participant.');
  const { branch, head } = result;
  console.log(`Prepared ${branch} at ${head}.`);
  try {
    await client.record({ head });
  } catch (error) {
    throw new Error(`branch is ready locally but sync failed: ${error.message}. Retry with record --head ${head}.`);
  }
  return { head };
}

function showPublication(record) {
  if (record.issue) console.log(`Issue: ${record.issue}`);
  console.log(`PR: ${record.pullRequest}`);
}

async function main([command, ...args]) {
  if (!command || command === '--help') return console.log(usage);
  if (command === '_select') return selectTodo(args[0], JSON.parse(process.env.B2_PICKS));
  if (command === 'start') {
    if (args.length !== 2) throw new Error('usage: just submit start <github-owner>/<github-repo> <number>');
    return start(args[0], number(args[1], 'team-size'));
  }
  if (command === 'join') {
    const { positionals, values } = parseArgs({
      args, allowPositionals: true, options: { local: { type: 'boolean' } },
    });
    if (positionals.length !== 1) throw new Error('usage: just submit join URL [--local]');
    const client = coordinator(positionals[0], { gitDirectory: gitDirectory(), register: true });
    const status = await client.join();
    const { participant, plan, progress } = status;
    let prepared = progress[participant];
    console.log(`Joined as participant ${participant}.`);
    if (prepared?.pullRequest) return showPublication(prepared);
    if (values.local && prepared) return;
    const cwd = participantCheckout(plan.repository, !prepared);
    if (cwd) console.log(`Participant checkout: ${cwd}`);
    const onto = prepared ? null : fetchSubmissionPlan(plan, cwd ?? undefined);
    if (cwd) process.chdir(cwd);
    prepared ??= await prepare(client, status, participant, onto);
    if (!prepared || values.local) return;
    requireNoGitOperation();
    return withStateLock(join(gitDirectory(), 'b2-2-publication'), async () => {
      const latest = (await client.status()).progress[participant];
      if (latest?.pullRequest) return showPublication(latest);
      const branch = participantBranch(participant);
      if (resolveCommit(`refs/heads/${branch}`) !== latest?.head) {
        throw new Error('local branch differs from the recorded head; inspect it and use record to sync the intended commit');
      }
      console.log(`Publishing ${branch} to ${plan.repository}.`);
      const record = publishParticipant({
        plan, participant, prepared: latest,
        reportCleanup: ({ pulls, issues }) => console.log(`Closed ${pulls} PR(s) and ${issues} issue(s) in ${plan.repository}.`),
      });
      showPublication(record);
      try {
        await client.record(record);
      } catch (error) {
        throw new Error(`GitHub publication succeeded, but the coordinator could not record the links: ${error.message}`);
      }
    });
  }
  const values = options(command, args);
  const get = (name) => required(values, name);
  const connect = () => coordinator(get('server'), values.state
    ? { statePath: values.state }
    : { gitDirectory: gitDirectory() });

  switch (command) {
    case 'init': {
      const repository = get('repo');
      if (!isRepository(repository)) throw new Error('--repo must be OWNER/REPO');
      const teamSize = number(get('team-size'), 'team-size');
      rolesFor(teamSize, 1);
      const base = resolveCommit(get('base'));
      const tip = resolveCommit(get('plan'));
      initializeState(get('state'), { repository, teamSize, base, tip, commits: planCommits(base, tip) });
      break;
    }
    case 'serve': {
      const port = number(values.port ?? String(defaultPort), 'port');
      if (port > 65_535) throw new Error('--port must be between 0 and 65535');
      await serve(get('state'), port);
      break;
    }
    case 'status':
      console.log(JSON.stringify(await connect().status(), null, 2));
      break;
    case 'prepare': {
      const client = connect();
      const status = await client.status();
      const cwd = participantCheckout(status.plan.repository);
      if (cwd) process.chdir(cwd);
      await prepare(client, status, number(get('participant'), 'participant'), get('onto'));
      break;
    }
    case 'pr': {
      const title = get('title');
      const body = get('body');
      const client = connect();
      const { participant, plan, progress } = await client.status();
      const prepared = progress[participant];
      if (!prepared) throw new Error('prepare and record your branch before opening a PR');
      if (prepared.pullRequest) throw new Error(`PR already recorded: ${prepared.pullRequest}`);
      const cwd = participantCheckout(plan.repository);
      if (cwd) process.chdir(cwd);
      requireNoGitOperation();
      const branch = participantBranch(participant);
      const head = resolveCommit(`refs/heads/${branch}`);
      if (head !== prepared.head) throw new Error('local branch differs from the recorded head');
      const issue = values.issue ?? prepared.issue;
      if (!issue) throw new Error('supply the linked GitHub issue with --issue URL');
      const record = createPullRequest({ repository: plan.repository, branch, head, title, body, issue });
      console.log(record.pullRequest);
      try {
        await client.record({ ...prepared, ...record });
      } catch (error) {
        throw new Error(`PR was opened, but sync failed: ${error.message}. Record the printed URL; do not open another PR.`);
      }
      break;
    }
    case 'record': {
      const client = connect();
      if (!values.state && checkoutPrefix() === 'coursework/B2-2/') {
        const { plan } = await client.status();
        process.chdir(participantCheckout(plan.repository));
      }
      requireNoGitOperation();
      const head = resolveCommit(get('head'));
      const record = await client.record({
        head, account: values.account, issue: values.issue, pullRequest: values.pr, reviews: values.review,
      });
      console.log(`Recorded ${record.head}.`);
      break;
    }
    case 'export': {
      const state = readState(get('state'));
      process.stdout.write(renderSubmission(state, captureHistory(state.plan.base, get('history')), values));
      break;
    }
  }
}

try {
  if (process.env.B2_2_WORKTREE) process.chdir(process.env.B2_2_WORKTREE);
  await main(process.argv.slice(2));
} catch (error) {
  console.error(`submission: ${error.message}`);
  process.exitCode = 1;
}
