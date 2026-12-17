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

// QEMU runs the Git commands and Node-based GitHub stub under CPU emulation.
test('five participants resolve three conflicts each and close all submission work', { timeout: 300_000 }, async (t) => {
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
    MOCK_GITHUB_REMOTE: remote,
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
const { execFileSync } = require('node:child_process');
const git = (...args) => execFileSync('git', ['--git-dir', process.env.MOCK_GITHUB_REMOTE, ...args], { encoding: 'utf8' }).trim();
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
else if (args[0] === 'issue' && args[1] === 'view') {
  console.log(state.issues.find(({ number }) => number === Number(args[2])).state.toUpperCase());
} else if (args[0] === 'issue' && args[1] === 'close') {
  state.issues.find(({ number }) => number === Number(args[2])).state = 'closed';
} else if (args[1] === 'view') {
  const pull = state.pulls.find(({ number }) => number === Number(args[2]));
  console.log(JSON.stringify({
    author: { login: pull.login }, headRefOid: git('rev-parse', 'refs/heads/' + pull.head), state: pull.state.toUpperCase(),
    title: pull.title, url: target + '/pull/' + pull.number,
    baseRefName: 'main', headRefName: pull.head, isCrossRepository: false,
    closingIssuesReferences: [{ number: Number(pull.body.match(/Closes #(\d+)$/)[1]), repository: { owner: { login: 'example' }, name: 'team' } }],
    reviewDecision: state.reviewEvents.some((event) => event.number === pull.number &&
      event.fields.includes('commit_id=' + git('rev-parse', 'refs/heads/' + pull.head))) ? 'APPROVED' : 'REVIEW_REQUIRED'
  }));
} else if (args[1] === 'merge') {
  const pull = state.pulls.find(({ number }) => number === Number(args[2]));
  const oid = git('rev-parse', 'refs/heads/' + pull.head);
  const approved = state.reviewEvents.some((event) => event.number === pull.number && event.fields.includes('commit_id=' + oid));
  if (!approved || !args.includes('--merge') ||
      args[args.indexOf('--match-head-commit') + 1] !== oid || args.includes('--admin')) process.exit(2);
  const base = git('rev-parse', 'refs/heads/main');
  const tree = git('merge-tree', '--write-tree', base, oid);
  const merged = git('commit-tree', tree, '-p', base, '-p', oid, '-m', 'Merge PR #' + pull.number);
  git('update-ref', 'refs/heads/main', merged, base);
  pull.state = 'merged';
  pull.oid = oid;
  // Model a linked issue that GitHub did not close yet.
  if (pull.number !== 2) {
    const issue = Number(pull.body.match(/Closes #(\d+)$/)[1]);
    state.issues.find(({ number }) => number === issue).state = 'closed';
  }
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
  const record = { number, state: 'open', login: process.env.MOCK_GITHUB_LOGIN };
  if (args[0] === 'pr') {
    record.pull_request = {};
    record.head = args[args.indexOf('--head') + 1];
    record.title = args[args.indexOf('--title') + 1];
    record.body = args[args.indexOf('--body') + 1];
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
    const plan = resetSubmission('example/team', 5, (pushMain) => resetProtectedMain('example/team', pushMain));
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

  const coordinator = execFile(process.execPath, [cli, 'start', 'example/team', '5'], {
    cwd: project, env: { ...env, MOCK_GITHUB_LOGIN: 'author-1' },
  });
  t.after(() => coordinator.child.kill());
  const ready = new Promise((resolve) => {
    let stdout = '';
    coordinator.child.stdout.on('data', (chunk) => {
      stdout += chunk;
      if (stdout.includes('http://127.0.0.1:8212')) resolve('http://127.0.0.1:8212');
    });
  });
  const url = await Promise.race([ready, coordinator]);
  assert.equal(git('--git-dir', remote, 'ls-tree', '--name-only', 'main'),
    'README.md\ncases\nchangelog.md\ndocs\nscripts\ntext.mjs\ntext.test.mjs');
  git('fetch', '-q', remote, 'main', 'submission-plan');
  const base = git('--git-dir', remote, 'rev-parse', 'main');
  const parents = git('--git-dir', remote, 'show', '-s', '--format=%P', 'submission-plan').split(' ');
  assert.equal(parents.length, 30);
  const original = parents[0];
  parents[0] = git('commit-tree', `${original}^{tree}`, '-p', base, '-m', 'Rewrite subject',
    '-m', 'Role: participant-1\nWork: changelog-seed');
  const tip = git('commit-tree', `${base}^{tree}`, ...parents.flatMap((oid) => ['-p', oid]), '-m', 'Rewrite plan');
  git('push', '-q', remote, `+${tip}:submission-plan`);

  const run = (login) => execFile(process.execPath, [cli, 'join', url], {
    cwd: project, env: { ...env, MOCK_GITHUB_LOGIN: login },
  });
  const joins = [];
  for (let participant = 2; participant <= 5; participant++) {
    const child = run(`author-${participant}`);
    t.after(() => child.child.kill());
    joins.push(child);
    await Promise.race([once(child.child.stdout, 'data'), child]);
  }
  const results = await Promise.all([coordinator, ...joins]);
  for (const { stdout } of results) {
    assert.match(stdout, /Submission workflow finished \(135\/135\)\. Reviews approved: 30; skipped: 0\./);
    assert.doesNotMatch(stdout, /Approve PR/);
  }
  await assert.rejects(run('late'), /ECONNREFUSED/);

  git('fetch', '-q', remote, 'refs/heads/submission-plan:refs/remotes/origin/submission-plan',
    '+refs/heads/feature/*:refs/remotes/fixture/feature/*');
  const feature = (participant, work) => `refs/remotes/fixture/feature/participant-${participant}/${work}`;
  assert.equal(git('rev-parse', feature(1, 'changelog-seed')), parents[0]);
  const submittedMain = git('--git-dir', remote, 'rev-parse', 'main');
  git('fetch', '-q', remote, 'main');
  const verify = fileURLToPath(new URL('../submission/project/scripts/verify-conflict.sh', import.meta.url));
  for (let participant = 1; participant <= 5; participant++) {
    for (const [work, status, path] of [
      ['changelog', 'UU', participant === 1 ? 'changelog.md' : `docs/changelog/participant-${participant}.md`],
      ['examples', 'UD', `docs/examples/participant-${participant}.md`],
      ['tests', 'UU', `cases/participant-${participant}.json`],
    ]) {
      const resolution = git('rev-parse', feature(participant, work));
      git('merge-base', '--is-ancestor', resolution, submittedMain);
      assert.equal(git('show', '-s', '--format=%P', resolution).split(' ').length, 2);
      const record = git('show', `${submittedMain}:docs/conflicts/participant-${participant}-${work}.md`);
      assert.ok(record.includes(`\n${status} ${path}\n`));
      assert.match(record, /node --test.*passed/);
      const proof = execFileSync('sh', [verify, String(participant), work], { cwd: source, env, encoding: 'utf8' });
      assert.ok(proof.includes(`\n${status} ${path}\n`));
    }
  }

  const github = JSON.parse(readFileSync(state, 'utf8'));
  assert.equal(github.issues.length, 31);
  assert.equal(github.pulls.length, 31);
  assert.equal(github.reviewEvents.length, 30);
  for (let participant = 1; participant <= 5; participant++) {
    const login = `author-${participant}`;
    const pulls = github.pulls.filter((pull) => pull.login === login);
    assert.deepEqual(pulls.map(({ head }) => head), ['changelog-seed', 'examples-seed', 'tests-seed', 'changelog', 'examples', 'tests']
      .map((work) => `feature/participant-${participant}/${work}`));
    const reviews = github.reviewEvents.filter((event) => event.login === login);
    assert.equal(reviews.length, 6);
    for (const event of reviews) {
      const pull = github.pulls.find(({ number }) => number === event.number);
      assert.notEqual(pull.login, login);
      assert.ok(event.fields.includes(`commit_id=${pull.oid}`));
      assert.ok(event.fields.some((field) => field.startsWith('body=Automated exercise review · ')));
    }
  }
  assert.deepEqual(github.ruleChanges, ['delete 10', 'create', 'delete 13', 'create']);
  assert.deepEqual(github.rulesets.find((rule) => rule.id === 11),
    { id: 11, name: 'Unrelated rule', source: 'example/team', enforcement: 'active' });
  const mainRule = github.rulesets.find((rule) => rule.name === 'B2-2 PR-only main');
  assert.equal(mainRule.enforcement, 'active');
  assert.deepEqual(mainRule.bypass_actors, []);
  assert.deepEqual(mainRule.conditions.ref_name, { include: ['refs/heads/main'], exclude: [] });
  assert.equal(mainRule.rules[0].parameters.required_approving_review_count, 1);
  assert.equal(mainRule.rules[0].parameters.dismiss_stale_reviews_on_push, true);
  assert.equal(github.issues[0].state, 'closed');
  assert.equal(github.pulls[0].state, 'closed');
  assert.equal(new Set(github.pulls.slice(1).map(({ body }) => body.match(/Closes #(\d+)$/)?.[1])).size, 30);
  for (const pull of github.pulls.slice(1)) {
    const issueNumber = Number(pull.body.match(/Closes #(\d+)$/)?.[1]);
    const issue = github.issues.find(({ number }) => number === issueNumber);
    assert.equal(issue?.login, pull.login);
    assert.equal(pull.state, 'merged');
    assert.equal(issue.state, 'closed');
  }
});

test('two participants review each other and receive the same progress', async (t) => {
  const hostProgress = [];
  const clientProgress = [];
  const reviews = [];
  const execute = (participant) => (task) => {
    if (task.kind === 'issue') return 10 + participant;
    if (task.kind === 'pull') return 20 + participant;
    if (task.kind === 'review') {
      reviews.push([participant, task.number]);
      return 'approved';
    }
  };
  const metadata = { work: [{ id: 'tests' }] };
  const server = await listen(() => ({ repository: 'example/team', members: 1, metadata }), 0,
    execute(1), (event) => hostProgress.push(event));
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const closed = once(server, 'close');
  await joinCoordinator(`http://127.0.0.1:${server.address().port}`, execute(2), (event) => clientProgress.push(event));
  await closed;
  assert.deepEqual(reviews, [[1, 22], [2, 21]]);
  assert.deepEqual(clientProgress, hostProgress.slice(hostProgress.findIndex(({ state }) => state === 'waiting')));
  assert.deepEqual(hostProgress.at(-1), {
    kind: 'progress', state: 'done', completed: 8, total: 8, approved: 2, skipped: 0,
  });
});
