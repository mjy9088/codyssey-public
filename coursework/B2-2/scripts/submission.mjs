import { networkInterfaces } from 'node:os';
import { parseArgs } from 'node:util';
import {
  checkoutPrefix, fetchSubmissionPlan, participantCheckout, planBase,
  planCommits, prepareBranch, requireNoGitOperation, resetRemoteBranches, resolveCommit,
  selectTodo, withCourseworkPlan,
} from '../src/submission-git.mjs';
import { isRepository, rolesFor } from '../src/submission-plan.mjs';
import { publishParticipant, resetSubmissionRepository, teamRepository } from '../src/submission-process.mjs';
import { joinCoordinator, listen } from '../src/submission-sync.mjs';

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

async function joinSession(url, local) {
  const { participant, plan, session } = await joinCoordinator(url);
  console.log(`Joined as participant ${participant}.`);
  const cwd = participantCheckout(plan.repository, session, participant);
  if (cwd) console.log(`Participant checkout: ${cwd}`);
  const onto = fetchSubmissionPlan(plan, cwd ?? undefined);
  if (cwd) process.chdir(cwd);
  const result = prepareBranch(plan, participant, onto);
  if (!result) return console.log('No annotated commits assigned to this participant.');
  const { branch, head } = result;
  console.log(`Prepared ${branch} at ${head}.`);
  if (local) return;

  console.log(`Publishing ${branch} to ${plan.repository}.`);
  const publication = publishParticipant({ plan, participant, head });
  console.log(`Issue: ${publication.issue}\nPR: ${publication.pullRequest}`);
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
