import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { commitRole, isOid, isRepository, participantBranch, rolesFor } from './submission-plan.mjs';

const entry = fileURLToPath(new URL('../scripts/submission.mjs', import.meta.url));
const git = (...args) => runGit(args).stdout;
const credential = ['-c', 'credential.helper=', '-c', 'credential.helper=!gh auth git-credential'];
const githubRemote = (repository) => `https://github.com/${repository}.git`;

function runGit(args, options = {}) {
  const result = spawnSync('git', args, { encoding: 'utf8', ...options });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(result.stderr?.trim() || `git ${args[0]} failed`);
  return result;
}

export function resolveCommit(ref) {
  return git('rev-parse', '--verify', '--end-of-options', `${ref}^{commit}`).trim();
}

export function planBase(main, tip) {
  const bases = git('merge-base', '--all', main, tip).trim();
  if (!isOid(bases)) throw new Error('the plan must have a single merge base with main');
  return bases;
}

export function checkoutPrefix() {
  return git('rev-parse', '--show-prefix').trim();
}

export function gitDirectory() {
  return git('rev-parse', '--absolute-git-dir').trim();
}

export function pushParticipant(repository, branch, head) {
  const ref = `refs/heads/${branch}`;
  runGit([...credential, 'push', '--no-follow-tags', '--', githubRemote(repository), `${head}:${ref}`]);
}

export function participantCheckout(repository, initialize = false) {
  if (checkoutPrefix() !== 'coursework/B2-2/') return null;
  if (!isRepository(repository)) throw new Error('coordinator plan has an invalid GitHub repository');
  const cwd = resolve('artifacts', 'b2-2', 'checkouts', repository.toLowerCase());
  if (!existsSync(join(cwd, '.git'))) {
    if (!initialize) throw new Error('run join to create the participant checkout first');
    runGit(['init', '-q', '-b', 'main', '--', cwd]);
  }
  return cwd;
}

export function fetchSubmissionPlan({ repository, base, tip }, cwd) {
  if (!isRepository(repository) || !isOid(base) || !isOid(tip)) {
    throw new Error('coordinator plan has an invalid repository or commit ID');
  }
  const onto = 'refs/remotes/upstream/main';
  const hasCommit = (ref) => spawnSync('git', ['rev-parse', '--verify', '--quiet', `${ref}^{commit}`], { cwd }).status === 0;
  if (!hasCommit(base) || !hasCommit(tip) || !hasCommit(onto)) {
    runGit([...credential, 'fetch', '--no-tags', '--', githubRemote(repository),
      `+refs/heads/main:${onto}`, '+refs/heads/b2-2/submission-plan:refs/remotes/upstream/b2-2/submission-plan'], { cwd });
  }
  if (!hasCommit(base) || !hasCommit(tip)) throw new Error(`the saved plan was not found in ${repository}; ask the coordinator to verify the published plan branch`);
  if (cwd && !hasCommit('HEAD')) runGit(['switch', '-c', 'main', onto], { cwd });
  return onto;
}

export function publishPlan(repository, tip, cwd) {
  const remote = githubRemote(repository);
  const ref = 'refs/heads/b2-2/submission-plan';
  const current = runGit([...credential, 'ls-remote', '--refs', '--', remote, ref], { cwd }).stdout.trim();
  const expected = current ? current.split('\t')[0] : '';
  if (current && !isOid(expected)) throw new Error('could not determine the current remote plan commit');
  runGit([...credential, 'push', '--no-follow-tags', `--force-with-lease=${ref}:${expected}`, '--', remote, `${tip}:${ref}`], { cwd });
}

export function publishCourseworkPlan(repository) {
  const root = git('rev-parse', '--show-toplevel').trim();
  const source = resolveCommit('HEAD');
  const tree = `${source}:coursework/B2-2`;
  const date = git('show', '-s', '--format=%cI', source).trim();
  const metadata = JSON.parse(git('show', `${tree}/submission-roles.json`));
  const paths = git('ls-tree', '-rz', '--full-tree', '--name-only', tree).split('\0').filter(Boolean);
  const assignments = new Map([2, 3, 4, 5].map((role) => [role, []]));
  for (const path of paths) {
    const matching = [...assignments.keys()].filter((role) => metadata[role].some((prefix) =>
      path === prefix || path.startsWith(`${prefix}/`)));
    if (matching.length !== 1) throw new Error(`assign exactly one submission role to ${path}`);
    assignments.get(matching[0]).push(path);
  }

  const cwd = mkdtempSync(join(tmpdir(), 'b2-2-plan-'));
  const isolated = (...args) => runGit(args, { cwd }).stdout.trim();
  const commit = (...args) => runGit(['commit-tree', ...args], {
    cwd, env: { ...process.env, GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date },
  }).stdout.trim();
  try {
    isolated('init', '--quiet');
    const remote = githubRemote(repository);
    const heads = isolated(...credential, 'ls-remote', '--heads', '--', remote);
    let base;
    if (heads) {
      if (!heads.split('\n').some((line) => line.endsWith('\trefs/heads/main'))) {
        throw new Error('the submission repository has branches but no main branch');
      }
      isolated(...credential, 'fetch', '--no-tags', remote, 'refs/heads/main');
      base = isolated('rev-parse', 'FETCH_HEAD');
    } else {
      base = commit(isolated('write-tree'), '-m', 'Initialize B2-2 submission');
    }
    isolated('fetch', '--no-tags', '--', root, source);
    isolated('read-tree', base);
    let tip = base;
    let previousTree = isolated('write-tree');
    const commits = [];
    for (const [role, files] of assignments) {
      if (!files.length) continue;
      isolated('--literal-pathspecs', 'restore', '--staged', `--source=${tree}`, '--', ...files);
      const nextTree = isolated('write-tree');
      if (nextTree === previousTree) continue;
      tip = commit(nextTree, '-p', tip,
        '-m', `Prepare B2-2 submission role ${role}`, '-m', `B2-2-Role: ${role}`);
      previousTree = nextTree;
      commits.push({ oid: tip, role });
    }
    if (!commits.length) throw new Error('the submission repository main already contains the selected B2-2 files');
    if (!heads) {
      isolated(...credential, 'push', '--no-follow-tags', '--force-with-lease=refs/heads/main:',
        '--', remote, `${base}:refs/heads/main`);
    }
    publishPlan(repository, tip, cwd);
    return { base, tip, commits };
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
}

function requireAncestor(base, tip) {
  try {
    git('merge-base', '--is-ancestor', base, tip);
  } catch (error) {
    throw new Error(`commit ${base} must be an ancestor of ${tip}: ${error.message}`);
  }
}

export function planCommits(base, tip) {
  requireAncestor(base, tip);
  const range = `${base}..${tip}`;
  if (git('rev-list', '--min-parents=2', range)) throw new Error('the plan must be linear (no merge commits)');
  // Read raw Git trailers, independent of the local trailer configuration's aliases and separators.
  return git('-c', 'trailer.separators=:', 'log', '--reverse', '-z',
    '--format=%H%x00%(trailers:key=B2-2-Role,valueonly,unfold)', range)
    .split('\0').slice(0, -1).reduce((commits, value, index, fields) => {
      if (index % 2 === 0) {
        const role = commitRole(value, fields[index + 1]);
        if (role !== null) commits.push({ oid: value, role });
      }
      return commits;
    }, []);
}

export function requireNoGitOperation() {
  for (const path of ['rebase-merge', 'rebase-apply', 'CHERRY_PICK_HEAD', 'MERGE_HEAD', 'REVERT_HEAD', 'sequencer']) {
    if (existsSync(git('rev-parse', '--git-path', path).trim())) {
      throw new Error('finish or abort the in-progress Git operation first');
    }
  }
}

export function prepareBranch(plan, participant, ontoRef) {
  const roles = rolesFor(plan.teamSize, participant);
  const { base, tip } = plan;
  if (!isOid(base) || !isOid(tip)) throw new Error('coordinator plan has invalid commit IDs');
  const commits = planCommits(resolveCommit(base), resolveCommit(tip));
  if (JSON.stringify(commits) !== JSON.stringify(plan.commits)) throw new Error('local commits do not match the coordinator plan');
  const picks = commits.filter(({ role }) => roles.includes(role)).map(({ oid }) => oid);
  if (!picks.length) return null;
  const onto = resolveCommit(ontoRef);
  requireAncestor(base, onto);
  requireNoGitOperation();
  if (git('status', '--porcelain', '--untracked-files=all')) throw new Error('prepare requires a clean working tree');
  const branch = participantBranch(participant);
  if (git('branch', '--list', branch).trim()) {
    if (resolveCommit(`refs/heads/${branch}`) !== tip) {
      throw new Error(`branch ${branch} already contains work; inspect it before retrying or use record to sync its head`);
    }
    runGit(['switch', '--no-overwrite-ignore', branch]);
  } else {
    runGit(['switch', '--no-overwrite-ignore', '-c', branch, tip]);
  }
  try {
    runGit(['-c', `core.abbrev=${tip.length}`, '-c', 'rebase.instructionFormat=%s',
      '-c', 'rebase.missingCommitsCheck=ignore', 'rebase', '--interactive',
      '--no-autostash', '--no-autosquash', '--no-rebase-merges', '--no-update-refs', '--no-fork-point',
      '--reapply-cherry-picks', '--onto', onto, base], {
      stdio: ['inherit', 'inherit', 'inherit'],
      env: {
        ...process.env,
        GIT_SEQUENCE_EDITOR: '"$B2_NODE" "$B2_ENTRY" _select',
        B2_NODE: process.execPath,
        B2_ENTRY: entry,
        B2_PICKS: JSON.stringify(picks),
      },
    });
  } catch (error) {
    throw new Error(`rebase did not finish: ${error.message}. Inspect git status; if stopped, use git rebase --continue or --abort. Progress was not recorded.`);
  }
  return { branch, head: resolveCommit('HEAD') };
}

// Invoked only by Git's sequence editor. Keep original order and refuse unexpected commands.
export function selectTodo(path, picks) {
  const expected = new Set(picks);
  const selected = [];
  for (const line of readFileSync(path, 'utf8').split('\n')) {
    if (!line.trim() || line.startsWith('#')) continue;
    const match = /^(?:pick|p) ([0-9a-f]+) /.exec(line);
    if (!match || !isOid(match[1])) throw new Error('unexpected Git rebase instruction');
    if (expected.delete(match[1])) selected.push(line);
  }
  if (expected.size !== 0) throw new Error('some assigned commits are missing from the rebase instructions');
  writeFileSync(path, `${selected.join('\n')}\n`);
}

export function captureHistory(base, ref) {
  const head = resolveCommit(ref);
  requireAncestor(base, head);
  const graph = git('--no-pager', 'log', '--graph', '--topo-order', '--no-color', '--no-decorate', '--no-notes',
    '--no-show-signature', '--format=%H %P %s', `${base}..${head}`).trimEnd();
  return { head, graph };
}
