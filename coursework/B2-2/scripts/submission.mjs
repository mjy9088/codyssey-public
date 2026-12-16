import { parseArgs } from 'node:util';
import { captureHistory, planCommits, prepareBranch, requireNoGitOperation, resolveCommit, selectTodo } from '../src/submission-git.mjs';
import { isRepository, participantBranch, rolesFor } from '../src/submission-plan.mjs';
import { createPullRequest } from '../src/submission-process.mjs';
import { renderSubmission } from '../src/submission-report.mjs';
import { coordinator, initializeState, listen, readState } from '../src/submission-sync.mjs';

const usage = `Usage: node scripts/submission.mjs <command> [options]
  init    --state FILE --repo OWNER/REPO --team-size 3|4|5 --base REF --plan REF
  serve   --state FILE [--port PORT]
  status  --server URL
  prepare --server URL --participant NUMBER --onto REF
  pr      --server URL --title TITLE --body BODY
  record  --server URL --head REF [--account LOGIN] [--issue URL] [--pr URL] [--review URL ...]
  export  --state FILE --history REF [--conflict URL] [--troubleshooting URL]

Client commands require B2_2_TOKEN. Serve binds only to 127.0.0.1.
Prepare rebases selected commits locally. After you push to your own fork, pr uses your gh account.
Export writes the index to stdout. See SUBMISSION.md for the complete workflow.`;

const commands = {
  init: ['state', 'repo', 'team-size', 'base', 'plan'],
  serve: ['state', 'port'],
  status: ['server'],
  prepare: ['server', 'participant', 'onto'],
  pr: ['server', 'title', 'body'],
  record: ['server', 'head', 'account', 'issue', 'pr', 'review'],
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

async function main([command, ...args]) {
  if (!command || command === '--help') return console.log(usage);
  if (command === '_select') return selectTodo(args[0], JSON.parse(process.env.B2_PICKS));
  const values = options(command, args);
  const get = (name) => required(values, name);
  const connect = () => coordinator(get('server'), process.env.B2_2_TOKEN);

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
      const port = number(values.port ?? '8212', 'port');
      if (port > 65_535) throw new Error('--port must be between 0 and 65535');
      const server = await listen(get('state'), port);
      console.log(`http://127.0.0.1:${server.address().port}`);
      break;
    }
    case 'status':
      console.log(JSON.stringify(await connect().status(), null, 2));
      break;
    case 'prepare': {
      const client = connect();
      const status = await client.status();
      const participant = number(get('participant'), 'participant');
      if (participant !== status.participant) throw new Error('coordinator 403: token belongs to another participant');
      if (status.progress[participant]?.pullRequest) throw new Error('evidence already recorded for this participant');
      const result = prepareBranch(status.plan, participant, get('onto'));
      if (!result) return console.log('No annotated commits assigned to this participant.');
      const { branch, head } = result;
      console.log(`Prepared ${branch} at ${head}.`);
      try {
        await client.record({ head });
      } catch (error) {
        throw new Error(`branch is ready locally but sync failed: ${error.message}. Retry with record --head ${head}.`);
      }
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
      requireNoGitOperation();
      const branch = participantBranch(participant);
      const head = resolveCommit(`refs/heads/${branch}`);
      if (head !== prepared.head) throw new Error('local branch differs from the recorded head');
      const record = createPullRequest({ repository: plan.repository, branch, head, title, body });
      console.log(record.pullRequest);
      try {
        await client.record({ ...prepared, ...record });
      } catch (error) {
        throw new Error(`PR was opened, but sync failed: ${error.message}. Record the printed URL; do not open another PR.`);
      }
      break;
    }
    case 'record': {
      requireNoGitOperation();
      const head = resolveCommit(get('head'));
      const record = await connect().record({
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
  await main(process.argv.slice(2));
} catch (error) {
  console.error(`submission: ${error.message}`);
  process.exitCode = 1;
}
