import assert from 'node:assert/strict';
import { execFile as execFileCallback, execFileSync, spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';
import { createInterface } from 'node:readline';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { rolesFor } from '../src/submission-plan.mjs';
import { coordinator } from '../src/submission-sync.mjs';

const execFile = promisify(execFileCallback);
const cli = fileURLToPath(new URL('../scripts/submission.mjs', import.meta.url));
const gitAdapter = new URL('../src/submission-git.mjs', import.meta.url).href;

test('coordinator sync retries a dropped response without changing the record', async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'b2-2-sync-'));
  const records = [];
  const server = createServer(async (request, response) => {
    let body = '';
    for await (const chunk of request) body += chunk.toString();
    records.push(JSON.parse(body));
    if (records.length === 1) request.socket.destroy();
    else response.end(body);
  });
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const client = coordinator(`http://127.0.0.1:${server.address().port}`, { gitDirectory: dir, register: true });
  const record = { head: 'a'.repeat(40), pullRequest: 'https://github.com/example/fixture/pull/2' };
  assert.deepEqual(await client.record(record), record);
  assert.deepEqual(records, [record, record]);
});

test('delegation keeps all four role slots assigned exactly once', () => {
  assert.deepEqual(rolesFor(3, 2), [2, 4]);
  assert.deepEqual(rolesFor(3, 3), [3, 5]);
  assert.deepEqual(rolesFor(4, 2), [2, 5]);
  assert.deepEqual(rolesFor(4, 3), [3]);
  assert.deepEqual(rolesFor(4, 4), [4]);
  for (const size of [3, 4, 5]) {
    const slots = Array.from({ length: size }, (_, index) => rolesFor(size, index + 1));
    assert.deepEqual(slots.flat().sort(), [2, 3, 4, 5]);
    assert.deepEqual(slots[0], []);
  }
  assert.throws(() => rolesFor(3, 4), /participant/);
  assert.throws(() => rolesFor(2, 2), /team size/);
});

function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), 'b2-2-submission-'));
  const env = {
    PATH: process.env.PATH,
    HOME: dir,
    GIT_CONFIG_NOSYSTEM: '1',
    GIT_CONFIG_GLOBAL: '/dev/null',
    GIT_AUTHOR_NAME: 'Fixture author',
    GIT_AUTHOR_EMAIL: 'author@example.invalid',
    GIT_COMMITTER_NAME: 'Fixture participant',
    GIT_COMMITTER_EMAIL: 'participant@example.invalid',
    GIT_AUTHOR_DATE: '2026-01-01T00:00:00+0000',
    GIT_COMMITTER_DATE: '2026-01-01T00:00:00+0000',
  };
  const git = (...args) => execFileSync('git', args, { cwd: dir, env, encoding: 'utf8' }).trim();
  const run = (...args) => execFile(process.execPath, [cli, ...args], { cwd: dir, env });
  function commit(file, content, subject, trailer) {
    writeFileSync(join(dir, file), `${content}\n`);
    git('add', file);
    git('commit', '-m', subject, ...(trailer ? ['-m', trailer] : []));
    return git('rev-parse', 'HEAD');
  }
  git('init', '-b', 'main');
  writeFileSync(join(dir, '.git', 'info', 'exclude'), '/state.json\n');
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return { dir, env, git, run, commit };
}

const settings = ['--state', 'state.json', '--repo', 'example/fixture', '--team-size', '3'];

test('plan publication replaces only the dedicated branch', async (t) => {
  const { dir, env, git, commit } = fixture(t);
  const remote = join(dir, 'remote.git');
  git('init', '--bare', remote);
  git('config', `url.${remote}.insteadOf`, 'https://github.com/example/fixture.git');
  const base = commit('base.txt', 'base', 'Start');
  git('push', remote, 'HEAD:refs/heads/main', 'HEAD:refs/heads/b2-2/submission-plan');
  const old = commit('old.txt', 'old', 'Old plan');
  git('push', remote, 'HEAD:refs/heads/b2-2/submission-plan');
  git('switch', '-c', 'replacement', base);
  const replacement = commit('new.txt', 'new', 'Replacement plan');
  assert.notEqual(old, replacement);
  await execFile(process.execPath, ['--input-type=module', '-e',
    'const { publishPlan } = await import(process.argv[1]); publishPlan(process.argv[2], process.argv[3]);',
    gitAdapter, 'example/fixture', replacement], { cwd: dir, env });
  assert.equal(git('--git-dir', remote, 'rev-parse', 'refs/heads/b2-2/submission-plan'), replacement);
  assert.equal(git('--git-dir', remote, 'rev-parse', 'refs/heads/main'), base);
});

test('monorepo projection publishes role commits rooted in submission main', async (t) => {
  const { dir, env, git, commit } = fixture(t);
  const remote = join(dir, 'remote.git');
  git('init', '--bare', '-b', 'main', remote);
  const base = commit('team.txt', 'existing', 'Submission baseline');
  git('push', remote, 'HEAD:refs/heads/main');
  mkdirSync(join(dir, 'coursework/B2-2/src'), { recursive: true });
  commit('coursework/B2-2/src/example.mjs', 'export {};', 'Coursework source');
  commit('coursework/B2-2/README.md', '# Fixture', 'Coursework docs');
  commit('coursework/B2-2/submission-roles.json',
    '{"2":["src"],"3":["README.md","submission-roles.json"],"4":[],"5":[]}', 'Role metadata');
  commit('other-course.txt', 'out of scope', 'Unrelated source');
  env.GIT_CONFIG_GLOBAL = join(dir, 'gitconfig');
  git('config', '--global', `url.${remote}.insteadOf`, 'https://github.com/example/fixture.git');
  const publish = () => execFile(process.execPath, ['--input-type=module', '-e',
    'const { publishCourseworkPlan } = await import(process.argv[1]); console.log(JSON.stringify(publishCourseworkPlan("example/fixture")));',
    gitAdapter], { cwd: join(dir, 'coursework/B2-2'), env });
  const { stdout } = await publish();
  const plan = JSON.parse(stdout);
  env.GIT_AUTHOR_DATE = env.GIT_COMMITTER_DATE = '2026-02-01T00:00:00+0000';
  assert.deepEqual(JSON.parse((await publish()).stdout), plan);
  const remoteGit = (...args) => git('--git-dir', remote, ...args);
  assert.equal(plan.base, base);
  assert.deepEqual(plan.commits.map(({ role }) => role), [2, 3]);
  assert.equal(remoteGit('rev-parse', 'main'), base);
  assert.equal(remoteGit('rev-parse', `${plan.tip}~2`), base);
  assert.equal(remoteGit('ls-tree', '-r', '--name-only', plan.tip),
    'README.md\nsrc/example.mjs\nsubmission-roles.json\nteam.txt');
  assert.equal(remoteGit('log', '-1', '--format=%B', plan.tip).split('\n').at(-1), 'B2-2-Role: 3');
});

async function server(t, { dir, env }) {
  const processHandle = spawn(process.execPath, [cli, 'serve', '--state', 'state.json', '--port', '0'], {
    cwd: dir, env, stdio: ['ignore', 'pipe', 'inherit'],
  });
  const exited = once(processHandle, 'exit');
  const lines = createInterface({ input: processHandle.stdout });
  t.after(async () => {
    processHandle.kill();
    await exited;
  });
  return Promise.race([
    once(lines, 'line').then(([url]) => url.replace('127.0.0.1', 'localhost')),
    exited.then(() => { throw new Error('coordinator stopped before listening'); }),
  ]);
}

test('retry closes open work after an incomplete publication and preserves a recorded pair', { timeout: 30_000 }, async (t) => {
  const f = fixture(t);
  const { dir, env, git, run, commit } = f;
  const base = commit('base.txt', 'base', 'Submission base');
  git('switch', '-c', 'plan');
  commit('feature.txt', 'feature', 'Assigned change', 'B2-2-Role: 2');
  git('switch', 'main');
  git('update-ref', 'refs/remotes/upstream/main', base);
  await run('init', ...settings, '--base', base, '--plan', 'plan');
  const url = await server(t, f);
  await run('join', url, '--local');

  const remote = join(dir, 'team.git');
  git('init', '--bare', '-b', 'main', remote);
  git('config', `url.${remote}.insteadOf`, 'https://github.com/example/fixture.git');
  mkdirSync(join(dir, 'bin'));
  env.PATH = join(dir, 'bin') + delimiter + env.PATH;
  env.FIXTURE_GH_STATE = join(dir, 'github.json');
  env.FIXTURE_HEAD = git('rev-parse', 'HEAD');
  writeFileSync(join(dir, 'bin', 'gh'), String.raw`#!/usr/bin/env node
const fs = require('node:fs');
const args = process.argv.slice(2);
const path = process.env.FIXTURE_GH_STATE;
const state = fs.existsSync(path) ? JSON.parse(fs.readFileSync(path)) : {
  issues: [{ number: 1, state: 'open' }],
  pulls: [{ number: 1, state: 'open', head: { sha: 'unrelated' } }],
  failures: 0
};
const repo = 'https://github.com/example/fixture';
function save() { fs.writeFileSync(path, JSON.stringify(state)); }
if (args.includes('user')) console.log('fixture-member');
else if (args.includes('repos/example/fixture') && args.includes('.default_branch')) console.log('main');
else if (args.includes('repos/example/fixture') && args.includes('.permissions.admin')) {
  console.log(process.env.FIXTURE_DENY_ADMIN ? 'false' : 'true');
}
else if (args.includes('repos/example/fixture') && args.includes('.permissions.push')) {
  console.log(process.env.FIXTURE_DENY_WRITE ? 'false' : 'true');
}
else if (args.includes('repos/example/fixture/rulesets') && args.includes('POST')) {
  state.ruleset = { ...JSON.parse(fs.readFileSync(0, 'utf8')), id: 42, source: 'example/fixture' };
  save();
} else if (args.includes('repos/example/fixture/rulesets')) {
  console.log(JSON.stringify([state.ruleset ? [state.ruleset] : []]));
} else if (args.includes('repos/example/fixture/rulesets/42')) console.log(JSON.stringify(state.ruleset));
else if (args.includes('repos/example/fixture/pulls')) {
  if (args.some((arg) => arg.startsWith('head=')) && !args.includes('head=example:feature/b2-2/participant-2')) process.exit(2);
  const pulls = args.some((arg) => arg.startsWith('head='))
    ? state.pulls.filter((pull) => pull.head.sha === process.env.FIXTURE_HEAD)
    : state.pulls.filter((pull) => pull.state === 'open');
  console.log(JSON.stringify([pulls]));
}
else if (args.includes('repos/example/fixture/issues')) {
  const issues = args.includes('state=open') ? state.issues.filter((issue) => issue.state === 'open') : state.issues;
  console.log(JSON.stringify([issues]));
}
else if (args.includes('PATCH')) {
  const [, , , collection, number] = args.find((arg) => arg.startsWith('repos/example/fixture/')).split('/');
  state[collection].find((item) => item.number === Number(number)).state = 'closed';
  save();
}
else if (args[0] === 'issue' && args[1] === 'create') {
  const number = state.issues.length + 1;
  const issue = { number, state: 'open', html_url: repo + '/issues/' + number, body: args.find((arg) => arg.startsWith('--body=')).slice(7) };
  state.issues.push(issue);
  save();
  console.log(issue.html_url);
} else if (args[0] === 'pr' && args[1] === 'create') {
  if (args[args.indexOf('--head') + 1] !== 'feature/b2-2/participant-2') process.exit(2);
  if (!state.failures) {
    state.failures++;
    save();
    process.exit(1);
  }
  if (!args.some((arg) => arg.split('\n').includes('Closes #' + state.issues.at(-1).number))) process.exit(2);
  const number = state.pulls.length + 1;
  const pull = { number, state: 'open', html_url: repo + '/pull/' + number, head: { sha: process.env.FIXTURE_HEAD } };
  state.pulls.push(pull);
  save();
  console.log(pull.html_url);
} else process.exit(2);
`, { mode: 0o700 });

  const adapter = new URL('../src/submission-process.mjs', import.meta.url).href;
  await execFile(process.execPath, ['--input-type=module', '-e',
    'const { protectMain } = await import(process.argv[1]); protectMain("example/fixture"); protectMain("example/fixture");',
    adapter], { cwd: dir, env });
  env.FIXTURE_DENY_WRITE = '1';
  await assert.rejects(run('join', url), /needs write access/);
  delete env.FIXTURE_DENY_WRITE;
  await assert.rejects(run('join', url), /pr create/);
  env.FIXTURE_DENY_ADMIN = '1';
  await assert.rejects(run('join', url), /requires administrator access/);
  const denied = JSON.parse(readFileSync(env.FIXTURE_GH_STATE, 'utf8'));
  assert.deepEqual(denied.issues.map(({ state }) => state), ['open', 'open']);
  assert.deepEqual(denied.pulls.map(({ state }) => state), ['open']);
  delete env.FIXTURE_DENY_ADMIN;
  const { stdout } = await run('join', url);
  assert.match(stdout, /Closed 1 PR\(s\) and 2 issue\(s\)/);
  assert.match(stdout, /Issue: https:\/\/github.com\/example\/fixture\/issues\/3/);
  assert.match(stdout, /PR: https:\/\/github.com\/example\/fixture\/pull\/2/);
  const published = readFileSync(env.FIXTURE_GH_STATE, 'utf8');
  const repeated = (await run('join', url)).stdout;
  assert.match(repeated, /Issue: https:\/\/github.com\/example\/fixture\/issues\/3/);
  assert.match(repeated, /PR: https:\/\/github.com\/example\/fixture\/pull\/2/);
  assert.doesNotMatch(repeated, /Publishing|Closed/);
  assert.equal(readFileSync(env.FIXTURE_GH_STATE, 'utf8'), published);
  const github = JSON.parse(published);
  assert.deepEqual(github.issues.map(({ state }) => state), ['closed', 'closed', 'open']);
  assert.deepEqual(github.pulls.map(({ state }) => state), ['closed', 'open']);
  assert.deepEqual(github.ruleset.conditions.ref_name, { include: ['refs/heads/main'], exclude: [] });
  assert.deepEqual(github.ruleset.bypass_actors, []);
  assert.equal(github.ruleset.enforcement, 'active');
  assert.equal(github.ruleset.rules[0].type, 'pull_request');
  assert.equal(github.ruleset.rules[0].parameters.required_approving_review_count, 1);
  const status = JSON.parse((await run('status', '--server', url)).stdout);
  assert.equal(git('--git-dir', remote, 'rev-parse', 'refs/heads/feature/b2-2/participant-2'), status.progress[2].head);
  assert.equal(git('--git-dir', remote, 'for-each-ref', '--format=%(refname)', 'refs/heads/main'), '');
  assert.equal(status.progress[2].pullRequest, 'https://github.com/example/fixture/pull/2');
});

test('join fetches the named submission repository into a separate monorepo checkout', { timeout: 30_000 }, async (t) => {
  const f = fixture(t);
  const { dir, env, git, run, commit } = f;
  const base = commit('base.txt', 'base', 'Submission base');
  git('switch', '-c', 'plan');
  commit('role.txt', 'participant work', 'Role two', 'B2-2-Role: 2');
  git('switch', 'main');
  const remote = join(dir, 'remote.git');
  git('init', '--bare', '-b', 'main', remote);
  git('push', remote, 'main:refs/heads/main', 'plan:refs/heads/b2-2/submission-plan');
  await run('init', ...settings, '--base', base, '--plan', 'plan');
  const url = await server(t, f);
  const project = join(dir, 'coursework/B2-2');
  mkdirSync(project, { recursive: true });
  env.GIT_CONFIG_GLOBAL = join(dir, 'gitconfig');
  git('config', '--global', `url.${remote}.insteadOf`, 'https://github.com/example/fixture.git');
  const { stdout } = await execFile(process.execPath, [cli, 'join', url, '--local'], { cwd: project, env });
  assert.match(stdout, /Prepared feature\/b2-2\/participant-2/);
  const child = join(project, 'artifacts/b2-2/checkouts/example/fixture');
  assert.equal(git('-C', child, 'branch', '--show-current'), 'feature/b2-2/participant-2');
  assert.equal(readFileSync(join(child, 'role.txt'), 'utf8'), 'participant work\n');
  assert.equal(git('rev-parse', 'HEAD'), base);
  assert.equal(git('branch', '--show-current'), 'main');
});

test('selective rebase, authenticated progress, and deterministic submission', { timeout: 30_000 }, async (t) => {
  const f = fixture(t);
  const { dir, git, run, commit } = f;
  const base = commit('base.txt', 'base', 'Start team repository');
  git('switch', '-c', 'plan');
  const role2 = commit('two.txt', 'two', 'Slot two', 'B2-2-Role: 2');
  commit('three.txt', 'three', 'Slot three', 'B2-2-Role: 3');
  commit('untagged.txt', 'untagged', 'Unassigned note');
  const role4 = commit('four.txt', 'four', 'Slot four', 'B2-2-Role: 4');
  git('switch', 'main');
  const updated = commit('upstream.txt', 'upstream', 'Advance target');
  git('update-ref', 'refs/remotes/upstream/main', updated);
  await run('init', ...settings, '--base', base, '--plan', 'plan');
  const configPath = join(dir, 'state.json');
  const configuration = readFileSync(configPath, 'utf8');
  const url = await server(t, f);
  const client = ['--server', url];
  await assert.rejects(run('status', ...client), /join this coordinator/);
  await assert.rejects(run('join', `${url}/#old-invite`), /plain coordinator URL/);
  writeFileSync(join(dir, 'dirty.txt'), 'dirty');
  await assert.rejects(run('join', url, '--local'), /clean/);
  await assert.rejects(run('prepare', ...client, '--participant', '3', '--onto', 'main'), /403/);
  assert.equal(git('branch', '--list', 'feature/b2-2/participant-2'), '');
  await assert.rejects(run('pr', ...client, '--title', 'Test preflight', '--body', 'No branch'), /prepare and record/);
  rmSync(join(dir, 'dirty.txt'));
  git('branch', 'feature/b2-2/participant-2', updated);
  await assert.rejects(run('join', url, '--local'), /already contains work/);
  assert.equal(git('rev-parse', 'feature/b2-2/participant-2'), updated);
  git('update-ref', 'refs/heads/feature/b2-2/participant-2', role4, updated);
  const { stdout } = await run('join', url, '--local');
  assert.match(stdout, /feature\/b2-2\/participant-2/);
  assert.match((await run('join', url, '--local')).stdout, /Joined as participant 2/);
  const request = (endpoint, method, credential, record) => fetch(new URL(endpoint, url), {
    method, headers: { Authorization: `Bearer ${credential}` }, body: record && JSON.stringify(record),
  });
  const thirdCredential = 'a'.repeat(64);
  const next = await request('/join', 'POST', thirdCredential);
  assert.equal(next.status, 200);
  assert.equal((await next.json()).participant, 3);
  const full = await request('/join', 'POST', 'b'.repeat(64));
  assert.equal(full.status, 409);
  assert.match((await full.json()).error, /all team member slots/);
  const head = git('rev-parse', 'HEAD');
  assert.equal(git('rev-parse', 'HEAD~2'), updated);
  assert.equal(git('log', '--format=%s', `${updated}..HEAD`), 'Slot four\nSlot two');
  assert.equal(git('ls-tree', '--name-only', 'HEAD'), 'base.txt\nfour.txt\ntwo.txt\nupstream.txt');
  assert.equal(git('show', '-s', '--format=%an|%cn', head), 'Fixture author|Fixture participant');
  assert.notEqual(head, role4);
  assert.equal(git('rev-parse', 'plan'), role4);
  assert.equal(git('rev-parse', 'main'), updated);
  const snapshot = JSON.parse((await run('status', ...client)).stdout);
  assert.equal(snapshot.progress[2].head, head);
  assert.deepEqual(snapshot.plan.commits.filter(({ role }) => [2, 4].includes(role)).map(({ oid }) => oid), [role2, role4]);
  assert.ok(!JSON.stringify(snapshot).includes(thirdCredential));
  assert.equal(git('remote'), '');

  const repo = 'https://github.com/example/fixture';
  const review = `${repo}/pull/9#pullrequestreview-12`;
  await assert.rejects(run('record', ...client, '--head', 'HEAD', '--issue', `${repo}/issues/1`,
    '--pr', 'https://github.com/example/wrong/pull/2', '--review', review), /same GitHub repository/);
  const record = (account, n, ...opts) => run('record', ...client, '--head', head, '--account', account,
    '--issue', `${repo}/issues/${n}`, '--pr', `${repo}/pull/${n}`, '--review', review, ...opts);
  await record('fixture-two', 2);
  const render = (...args) => run('export', ...client, '--history', head, ...args);
  const first = (await render()).stdout;
  assert.match(first, /Draft/);
  assert.match(first, /https:\/\/github\.com\/example\/fixture\/pull\/2/);
  assert.match(first, /Slot four/);
  assert.equal((await render()).stdout, first);
  assert.ok(!first.includes(thirdCredential));
  await record('fixture-one', 1, '--state', 'state.json');
  const thirdRecord = await request('/progress', 'PUT', thirdCredential, {
    head, account: 'fixture-three', issue: `${repo}/issues/3`,
    pullRequest: `${repo}/pull/3`, reviews: [review],
  });
  assert.equal(thirdRecord.status, 200);
  const { stdout: complete } = await render('--conflict', `${repo}/blob/${head}/conflicts.md`,
    '--troubleshooting', `${repo}/pull/3#issuecomment-124`);
  assert.doesNotMatch(complete, /Draft/);
  assert.match(complete, /GitHub account: @fixture-three/);
  assert.equal(readFileSync(configPath, 'utf8'), configuration);
  const newSession = await server(t, f);
  const adminKey = JSON.parse(configuration).tokens[1];
  const fresh = JSON.parse((await run('status', '--server', newSession, '--admin-key', adminKey)).stdout);
  assert.equal(fresh.participant, 1);
  assert.deepEqual(fresh.progress, {});
  const firstInFreshSession = await fetch(new URL('/join', newSession), {
    method: 'POST', headers: { Authorization: `Bearer ${thirdCredential}` },
  });
  assert.equal((await firstInFreshSession.json()).participant, 2);
});

test('invalid trailers fail before state creation; conflicts never record success', { timeout: 30_000 }, async (t) => {
  const f = fixture(t);
  const { git, run, commit } = f;
  const base = commit('shared.txt', 'base', 'Start');
  git('switch', '-c', 'bad');
  commit('shared.txt', 'invalid', 'Bad trailer', 'B2-2-Role: 1');
  await assert.rejects(run('init', ...settings, '--base', base, '--plan', 'bad'), /one B2-2-Role trailer/);
  commit('shared.txt', 'empty', 'Empty trailer', 'B2-2-Role:');
  await assert.rejects(run('init', ...settings, '--base', 'bad^', '--plan', 'bad'), /one B2-2-Role trailer/);
  git('switch', '-c', 'plan', base);
  const planTip = commit('shared.txt', 'role two', 'Change shared file', 'B2-2-Role: 2');
  git('switch', 'main');
  commit('shared.txt', 'target', 'Conflicting upstream change');
  await run('init', ...settings, '--base', base, '--plan', 'plan');
  git('update-ref', 'refs/remotes/upstream/main', 'main');
  const url = await server(t, f);
  await assert.rejects(run('join', url, '--local'), /git rebase --continue/);
  assert.ok(git('ls-files', '-u'));
  const snapshot = JSON.parse((await run('status', '--server', url)).stdout);
  assert.deepEqual(snapshot.progress, {});
  git('rebase', '--abort');
  assert.equal(git('ls-files', '-u'), '');
  git('switch', '-c', 'already-applied', base);
  const applied = commit('shared.txt', 'role two', 'Apply the change upstream');
  git('update-ref', 'refs/remotes/upstream/main', applied);
  await assert.rejects(run('join', url, '--local'), /git rebase --continue/);
  assert.equal(git('rev-parse', 'REBASE_HEAD'), planTip);
  assert.deepEqual(JSON.parse((await run('status', '--server', url)).stdout).progress, {});
  git('rebase', '--abort');
});
