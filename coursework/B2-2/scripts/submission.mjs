import { networkInterfaces } from 'node:os';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import {
  checkoutPrefix, fetchSubmissionPlan, gitDirectory, participantCheckout, planBase,
  planCommits, prepareBranch, requireNoGitOperation, resetRemoteBranches, resolveCommit,
  selectTodo, withCourseworkPlan,
} from '../src/submission-git.mjs';
import { isRepository, participantBranch, rolesFor } from '../src/submission-plan.mjs';
import { publishParticipant, resetSubmissionRepository, teamRepository } from '../src/submission-process.mjs';
import { coordinator, listen, withStateLock } from '../src/submission-sync.mjs';

const defaultPort = 8212;
const usage = `Usage:
  just submit start <github-owner>/<github-repo> <number>  (3, 4, or 5)
  just submit join URL [--local]

Start resets the team repository: it force-updates main, replaces the plan branch,
deletes other remote branches, and closes open PRs and issues. Administrator access required.
Join uses your gh account to publish the participant branch, issue, and PR.
Use --local to prepare without GitHub publication.`;

function createPlan(repository, teamSize) {
  requireNoGitOperation();
  const prefix = checkoutPrefix();
  if (prefix && prefix !== 'coursework/B2-2/') {
    throw new Error('run from coursework/B2-2 or the root of a standalone B2-2 team clone');
  }

  const target = teamRepository(repository);
  const reset = ({ base, tip, commits, cwd }) => {
    const result = resetSubmissionRepository(target, () => resetRemoteBranches(target, base, tip, cwd));
    console.log(`Reset main and submission plan; deleted ${result.branches} branch(es), closed ${result.pulls} PR(s) and ${result.issues} issue(s).`);
    return { repository: target, teamSize, base, tip, commits };
  };
  if (prefix) return withCourseworkPlan(reset);

  const tip = resolveCommit('HEAD');
  const base = planBase(resolveCommit('refs/remotes/origin/main'), tip);
  const commits = planCommits(base, tip);
  if (!commits.length) throw new Error('check out a plan branch with at least one B2-2-Role contribution commit');
  return reset({ base, tip, commits });
}

async function start(repository, teamSize) {
  if (!isRepository(repository)) throw new Error('submission repository must be <github-owner>/<github-repo>');
  rolesFor(teamSize, 1);
  const server = await listen(() => createPlan(repository, teamSize), defaultPort);
  const boundPort = server.address().port;
  console.log(`http://127.0.0.1:${boundPort}`);
  const hosts = Object.values(networkInterfaces()).flat()
    .filter(({ family, internal }) => family === 'IPv4' && !internal).map(({ address }) => address);
  for (const host of new Set(hosts)) console.log(`Team URL: http://${host}:${boundPort}`);
}

function showPublication(record) {
  if (record.issue) console.log(`Issue: ${record.issue}`);
  console.log(`PR: ${record.pullRequest}`);
}

async function joinSession(url, local) {
  const client = coordinator(url, { gitDirectory: gitDirectory(), register: true });
  const { participant, plan, progress, session } = await client.join();
  let prepared = progress[participant];
  console.log(`Joined as participant ${participant}.`);
  if (prepared?.pullRequest) return showPublication(prepared);
  if (local && prepared) return;

  const cwd = participantCheckout(plan.repository, session, !prepared);
  if (cwd) console.log(`Participant checkout: ${cwd}`);
  const onto = prepared ? null : fetchSubmissionPlan(plan, cwd ?? undefined);
  if (cwd) process.chdir(cwd);
  if (!prepared) {
    const result = prepareBranch(plan, participant, onto);
    if (!result) return console.log('No annotated commits assigned to this participant.');
    prepared = { head: result.head };
    console.log(`Prepared ${result.branch} at ${result.head}.`);
    try {
      await client.record(prepared);
    } catch (error) {
      throw new Error(`branch is ready locally but sync failed: ${error.message}`);
    }
  }
  if (local) return;

  requireNoGitOperation();
  return withStateLock(join(gitDirectory(), 'b2-2-publication'), async () => {
    const current = await client.status();
    if (current.session !== session) throw new Error('the coordinator restarted; run join again for the new session');
    const latest = current.progress[participant];
    if (latest?.pullRequest) return showPublication(latest);
    const branch = participantBranch(participant);
    if (resolveCommit(`refs/heads/${branch}`) !== latest?.head) {
      throw new Error('local branch differs from the recorded head; inspect the participant checkout before retrying');
    }
    console.log(`Publishing ${branch} to ${plan.repository}.`);
    const record = publishParticipant({
      plan, participant, session, prepared: latest,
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

async function main([command, ...args]) {
  if (!command || command === '--help') return console.log(usage);
  if (command === '_select') return selectTodo(args[0], JSON.parse(process.env.B2_PICKS));
  if (command === 'start') {
    if (args.length !== 2 || !/^[345]$/.test(args[1])) {
      throw new Error('usage: just submit start <github-owner>/<github-repo> 3|4|5');
    }
    return start(args[0], Number(args[1]));
  }
  if (command === 'join') {
    const { positionals, values } = parseArgs({
      args, allowPositionals: true, options: { local: { type: 'boolean' } },
    });
    if (positionals.length !== 1) throw new Error('usage: just submit join URL [--local]');
    return joinSession(positionals[0], values.local);
  }
  throw new Error(`unknown command ${command}; use --help`);
}

try {
  if (process.env.B2_2_WORKTREE) process.chdir(process.env.B2_2_WORKTREE);
  await main(process.argv.slice(2));
} catch (error) {
  console.error(`submission: ${error.message}`);
  process.exitCode = 1;
}
