import assert from 'node:assert/strict';
import { execFile as execFileCallback, execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { listen } from '../src/submission-sync.mjs';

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
  writeFileSync(join(project, 'alpha.txt'), 'alpha\n');
  writeFileSync(join(project, 'beta.txt'), 'beta\n');
  writeFileSync(join(project, 'gamma.txt'), 'gamma\n');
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
  ruleChanges: []
};
const target = 'https://github.com/example/team';
const ref = args.find((arg) => arg.startsWith('repos/example/team/'));
if (args[0] === 'api' && ref) {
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
    record.body = args[args.indexOf('--body') + 1];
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
  if ((ref === 'refs/heads/main' && active) || (ref === 'refs/heads/b2-2/submission-plan' && !active)) {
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
    'refs/heads/b2-2/submission-plan\nrefs/heads/main');
  assert.equal(git('--git-dir', remote, 'ls-tree', '--name-only', 'main'), '');
  assert.equal(git('--git-dir', remote, 'ls-tree', '--name-only', 'b2-2/submission-plan'),
    'alpha.txt\nbeta.txt\ngamma.txt');

  const server = await listen(() => plan, 0);
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const url = `http://127.0.0.1:${server.address().port}`;
  assert.match((await execFile(process.execPath, [cli, 'join', url], { cwd: project, env })).stdout, /\/pull\/2/);
  assert.match((await execFile(process.execPath, [cli, 'join', url], { cwd: project, env })).stdout, /\/pull\/3/);
  await assert.rejects(execFile(process.execPath, [cli, 'join', url], { cwd: project, env }), /all team member slots are taken/);

  assert.equal(git('--git-dir', remote, 'ls-tree', '--name-only', 'feature/b2-2/participant-2'), 'alpha.txt\ngamma.txt');
  assert.equal(git('--git-dir', remote, 'ls-tree', '--name-only', 'feature/b2-2/participant-3'), 'beta.txt');
  const github = JSON.parse(readFileSync(state, 'utf8'));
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
    ['feature/b2-2/participant-2', 'Closes #2'],
    ['feature/b2-2/participant-3', 'Closes #3'],
  ]);
});
