import assert from 'node:assert/strict';
import { execFile as execFileCallback, execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { once } from 'node:events';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { listen, joinCoordinator } from '../src/submission-sync.mjs';

const execFile = promisify(execFileCallback);
const cli = fileURLToPath(new URL('../scripts/submission.mjs', import.meta.url));
const gitAdapter = new URL('../src/submission-git.mjs', import.meta.url).href;
const githubAdapter = new URL('../src/submission-process.mjs', import.meta.url).href;

test('reset and two joins work with an already configured Git and gh environment', { timeout: 30_000 }, async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'b2-2-test-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const source = join(dir, 'source');
  const remote = join(dir, 'remote.git');
  const bin = join(dir, 'bin');
  const project = join(source, 'coursework/B2-2');
  const state = join(dir, 'github.json');
  mkdirSync(project, { recursive: true });
  mkdirSync(bin);
  const env = {
    PATH: bin + delimiter + process.env.PATH,
    GIT_CONFIG_GLOBAL: join(dir, 'gitconfig'),
    GIT_CONFIG_NOSYSTEM: '1',
    GIT_AUTHOR_NAME: 'Fixture author',
    GIT_AUTHOR_EMAIL: 'author@example.invalid',
    GIT_COMMITTER_NAME: 'Fixture committer',
    GIT_COMMITTER_EMAIL: 'committer@example.invalid',
    MOCK_GITHUB_STATE: state,
  };
  const git = (...args) => execFileSync('git', args, { cwd: source, env, encoding: 'utf8' }).trim();
  git('init', '-q', '-b', 'main');
  git('init', '-q', '--bare', '-b', 'main', remote);
  git('config', '--global', `url.${remote}.insteadOf`, 'https://github.com/example/team.git');
  writeFileSync(join(source, 'old.txt'), 'old baseline\n');
  git('add', 'old.txt');
  git('commit', '-qm', 'Old baseline');
  git('push', '-q', remote, 'HEAD:main', 'HEAD:feature/obsolete');
  cpSync(fileURLToPath(new URL('../submission', import.meta.url)), join(project, 'submission'), { recursive: true });
  writeFileSync(join(project, 'internal.txt'), 'not a submission file\n');
  git('add', 'coursework/B2-2');
  git('commit', '-qm', 'Coursework snapshot');

  writeFileSync(join(bin, 'gh'), String.raw`#!/usr/bin/env node
const fs = require('node:fs');
const args = process.argv.slice(2);
const path = process.env.MOCK_GITHUB_STATE;
const state = fs.existsSync(path) ? JSON.parse(fs.readFileSync(path)) : {
  issues: [{ number: 1, state: 'open' }],
  pulls: [{ number: 1, state: 'open', pull_request: {} }],
  rulesets: [
    { id: 10, name: 'B2-2 PR-only main', source: 'example/team', enforcement: 'disabled' },
    { id: 11, name: 'Unrelated rule', source: 'example/team', enforcement: 'active' }
  ],
  ruleChanges: [],
  reviewEvents: []
};
const target = 'https://github.com/example/team';
const ref = args.find((arg) => arg.startsWith('repos/example/team/'));
if (args.includes('user')) console.log(process.env.MOCK_GITHUB_LOGIN);
else if (args[1] === 'view') {
  const pull = state.pulls.find(({ number }) => number === Number(args[2]));
  console.log(JSON.stringify({ author: { login: pull.login }, headRefOid: pull.oid, state: 'OPEN', title: pull.title }));
} else if (args[1] === 'diff') {
  console.log('diff for reviewed case');
} else if (args[0] === 'api' && ref) {
  const [, , , kind, number] = ref.split('/');
  if (kind === 'rulesets') {
    if (args.includes('GET')) {
      console.log(JSON.stringify([state.rulesets]));
    } else if (args.includes('DELETE')) {
      state.rulesets = state.rulesets.filter((rule) => rule.id !== Number(number));
      state.ruleChanges.push('delete ' + number);
    } else if (args.includes('POST')) {
      const rule = JSON.parse(fs.readFileSync(0, 'utf8'));
      state.rulesets.push({ ...rule, source: 'example/team', id: 12 + state.ruleChanges.length });
      state.ruleChanges.push('create');
    } else process.exit(2);
  } else if (ref.endsWith('/reviews') && args.includes('POST')) {
    const pull = state.pulls.find((item) => item.number === Number(number));
    if (pull.login === process.env.MOCK_GITHUB_LOGIN) process.exit(2);
    state.reviewEvents.push({
      number: Number(number),
      login: process.env.MOCK_GITHUB_LOGIN,
      fields: args.filter((arg) => /^(body|commit_id|event)=/.test(arg))
    });
    console.log(target + '/pull/' + number + '#pullrequestreview-1');
  } else if (args.includes('GET')) {
    console.log(JSON.stringify([(kind === 'issues' ? [...state.issues, ...state.pulls] : state.pulls)
      .filter((item) => item.state === 'open')]));
  } else if (args.includes('PATCH')) {
    state[kind].find((item) => item.number === Number(number)).state = 'closed';
  } else process.exit(2);
} else if (args[1] === 'create' && ['issue', 'pr'].includes(args[0])) {
  if (!args.includes('github.com/example/team')) process.exit(2);
  const list = args[0] === 'issue' ? state.issues : state.pulls;
  const number = list.length + 1;
  const record = { number, state: 'open' };
  if (args[0] === 'pr') {
    record.pull_request = {};
    record.head = args[args.indexOf('--head') + 1];
    record.title = args[args.indexOf('--title') + 1];
    record.body = args[args.indexOf('--body') + 1];
    record.login = process.env.MOCK_GITHUB_LOGIN;
    record.oid = String(number).repeat(40);
  }
  list.push(record);
  console.log(target + (args[0] === 'issue' ? '/issues/' : '/pull/') + number);
} else process.exit(2);
fs.writeFileSync(path, JSON.stringify(state));
`, { mode: 0o700 });

  writeFileSync(join(remote, 'hooks', 'pre-receive'), String.raw`#!/usr/bin/env node
const fs = require('node:fs');
const state = JSON.parse(fs.readFileSync(process.env.MOCK_GITHUB_STATE, 'utf8'));
const active = state.rulesets.some((rule) => rule.name === 'B2-2 PR-only main' && rule.enforcement === 'active');
for (const line of fs.readFileSync(0, 'utf8').trim().split('\n')) {
  const ref = line.split(' ')[2];
  if ((ref === 'refs/heads/main' && active) || (ref === 'refs/heads/submission-plan' && !active)) {
    process.exit(1);
  }
}
`, { mode: 0o700 });

  const reset = () => execFile(process.execPath, ['--input-type=module', '-e', `
    const { resetSubmission } = await import(process.argv[1]);
    const { closeOpenWork, resetProtectedMain } = await import(process.argv[2]);
    const plan = resetSubmission('example/team', 3, (pushMain) => resetProtectedMain('example/team', pushMain));
    closeOpenWork(plan.repository);
    console.log(JSON.stringify(plan));
  `, gitAdapter, githubAdapter], { cwd: project, env });
  git('--git-dir', remote, 'config', 'receive.denyNonFastForwards', 'true');
  await assert.rejects(reset(), /non-fast-forward/);
  assert.equal(git('--git-dir', remote, 'for-each-ref', '--format=%(refname)', 'refs/heads'),
    'refs/heads/feature/obsolete\nrefs/heads/main');
  const rejected = JSON.parse(readFileSync(state, 'utf8'));
  assert.deepEqual(rejected.ruleChanges, ['delete 10', 'create']);
  assert.equal(rejected.rulesets.find((rule) => rule.name === 'B2-2 PR-only main').enforcement, 'active');
  git('--git-dir', remote, 'config', '--unset', 'receive.denyNonFastForwards');

  const { stdout } = await reset();
  const plan = JSON.parse(stdout);
  assert.equal(git('--git-dir', remote, 'for-each-ref', '--format=%(refname)', 'refs/heads'),
    'refs/heads/main\nrefs/heads/submission-plan');
  assert.equal(git('--git-dir', remote, 'ls-tree', '--name-only', 'main'),
    'README.md\ncases\ntext.mjs\ntext.test.mjs');
  assert.equal(git('--git-dir', remote, 'log', '-2', '--format=%(trailers:key=Role,valueonly)', 'submission-plan'),
    'participant-3\n\nparticipant-2');
  git('fetch', '-q', remote, 'main', 'submission-plan');
  let parent = git('--git-dir', remote, 'rev-parse', 'main');
  for (const role of [2, 3]) {
    const tree = git('--git-dir', remote, 'rev-parse', `submission-plan~${3 - role}^{tree}`);
    parent = git('commit-tree', tree, '-p', parent, '-m', 'Rewrite subject', '-m', `Role: participant-${role}`);
  }
  git('push', '-q', remote, `+${parent}:submission-plan`);

  const server = await listen(() => plan, 0);
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const url = `http://127.0.0.1:${server.address().port}`;
  const run = (login) => execFile(process.execPath, [cli, 'join', url], {
    cwd: project, env: { ...env, MOCK_GITHUB_LOGIN: login },
  });
  const closed = once(server, 'close');
  const first = run('author-one');
  await Promise.race([once(first.child.stdout, 'data'), first]);
  const [a, b] = await Promise.all([first, run('author-two')]);
  assert.match(a.stdout, /\/pull\/2/);
  assert.match(a.stdout, /\/pull\/3#pullrequestreview-1/);
  assert.doesNotMatch(a.stdout, /Approve PR/);
  assert.match(b.stdout, /\/pull\/3/);
  assert.match(b.stdout, /\/pull\/2#pullrequestreview-1/);
  assert.doesNotMatch(b.stdout, /Approve PR/);
  const summary = /Submission workflow finished \(6\/6\)\. Reviews approved: 2; skipped: 0\./;
  assert.match(a.stdout, summary);
  assert.match(b.stdout, summary);
  assert.equal(server.listening, false);
  await closed;
  await assert.rejects(run('late'), /ECONNREFUSED/);

  assert.equal(git('--git-dir', remote, 'ls-tree', '-r', '--name-only', 'feature/participant-2'),
    'README.md\ncases/baseline.json\ncases/participant-2.json\ntext.mjs\ntext.test.mjs');
  assert.equal(git('--git-dir', remote, 'ls-tree', '-r', '--name-only', 'feature/participant-3'),
    'README.md\ncases/baseline.json\ncases/participant-3.json\ntext.mjs\ntext.test.mjs');

  await execFile(process.execPath, ['--input-type=module', '-e', `
    import assert from 'node:assert/strict';
    const { inspectPeerPull } = await import(process.argv[1]);
    assert.equal(inspectPeerPull('example/team', 2), null);
  `, githubAdapter], { cwd: project, env: { ...env, MOCK_GITHUB_LOGIN: 'author-one' } });
  const github = JSON.parse(readFileSync(state, 'utf8'));
  assert.deepEqual(github.reviewEvents, [{
    number: 3, login: 'author-one',
    fields: ['event=APPROVE', `commit_id=${'3'.repeat(40)}`, 'body=Reviewed "Test text normalization case 3".'],
  }, {
    number: 2, login: 'author-two',
    fields: ['event=APPROVE', `commit_id=${'2'.repeat(40)}`, 'body=Reviewed "Test text normalization case 2".'],
  }]);
  assert.deepEqual(github.ruleChanges, ['delete 10', 'create', 'delete 13', 'create']);
  assert.deepEqual(github.rulesets.find((rule) => rule.id === 11),
    { id: 11, name: 'Unrelated rule', source: 'example/team', enforcement: 'active' });
  const mainRule = github.rulesets.find((rule) => rule.name === 'B2-2 PR-only main');
  assert.equal(mainRule.enforcement, 'active');
  assert.deepEqual(mainRule.bypass_actors, []);
  assert.deepEqual(mainRule.conditions.ref_name, { include: ['refs/heads/main'], exclude: [] });
  assert.equal(mainRule.rules[0].parameters.required_approving_review_count, 1);
  assert.equal(github.issues[0].state, 'closed');
  assert.equal(github.pulls[0].state, 'closed');
  assert.deepEqual(github.pulls.slice(1).map(({ head, body }) => [head, body]), [
    ['feature/participant-2', 'Add a normalization fixture for participant 2. Run the tests with `node --test`.\n\nCloses #2'],
    ['feature/participant-3', 'Add a normalization fixture for participant 3. Run the tests with `node --test`.\n\nCloses #3'],
  ]);
});

test('coordinator reviews the single contributor when the team has two members', async (t) => {
  const events = [];
  const hostProgress = [];
  const clientProgress = [];
  const server = await listen(() => ({ repository: 'example/team', members: 1, metadata: {} }), 0, (_repository, pull) => {
    events.push(['coordinator review', pull]);
    return 'approved';
  }, (event) => hostProgress.push(event));
  t.after(() => new Promise((resolve) => server.close(resolve)));
  await joinCoordinator(`http://127.0.0.1:${server.address().port}`, (task) => {
    events.push([task.kind, task.participant ?? task.number]);
    if (task.kind === 'issue') return 4;
    if (task.kind === 'pull') return 5;
  }, (event) => clientProgress.push(event));
  assert.deepEqual(events, [['assigned', 2], ['issue', undefined], ['pull', 4], ['coordinator review', 5]]);
  assert.deepEqual(clientProgress, hostProgress);
  assert.deepEqual(hostProgress.filter(({ state }) => state === 'running')
    .map(({ phase, participant }) => [phase, participant]), [['issue', 2], ['pull', 2], ['review', 1]]);
  assert.deepEqual(hostProgress.at(-1), {
    kind: 'progress', state: 'done', completed: 3, total: 3, approved: 1, skipped: 0,
  });
});

test('the coordinator schedules issue, PR, and peer approval across four contributors', async (t) => {
  const events = [];
  const server = await listen(() => ({ repository: 'example/team', members: 4, metadata: {} }), 0);
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const url = `http://127.0.0.1:${server.address().port}`;
  await Promise.all(Array.from({ length: 4 }, () => {
    let participant;
    return joinCoordinator(url, (task) => {
      if (task.kind === 'assigned') {
        participant = task.participant;
        return;
      }
      events.push([task.kind, participant, task.number]);
      if (task.kind === 'issue') return 100 + participant;
      if (task.kind === 'pull') return 200 + participant;
    });
  }));
  assert.deepEqual(events, [
    ['issue', 2, undefined], ['pull', 2, 102],
    ['issue', 3, undefined], ['pull', 3, 103],
    ['issue', 4, undefined], ['pull', 4, 104],
    ['issue', 5, undefined], ['pull', 5, 105],
    ['review', 2, 203], ['review', 3, 204], ['review', 4, 205], ['review', 5, 202],
  ]);
});
