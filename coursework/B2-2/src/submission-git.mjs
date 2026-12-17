import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { commitRole, isOid, participantBranch, rolesFor } from './submission-plan.mjs';
import { participantEnvironment } from './submission-process.mjs';

const entry = fileURLToPath(new URL('../scripts/submission.mjs', import.meta.url));
const git = (...args) => runGit(args).stdout;

function runGit(args, options = {}) {
  const result = spawnSync('git', args, { encoding: 'utf8', env: participantEnvironment(), ...options });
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

export function publishPlan(repository, tip) {
  if (git('rev-parse', '--show-prefix').trim()) {
    throw new Error('publish the plan from the root of the standalone team clone');
  }
  const remote = `https://github.com/${repository}.git`;
  const ref = 'refs/heads/b2-2/submission-plan';
  const credential = ['-c', 'credential.helper=', '-c', 'credential.helper=!gh auth git-credential'];
  const current = git(...credential, 'ls-remote', '--refs', '--', remote, ref).trim();
  const expected = current ? current.split('\t')[0] : '';
  if (current && !isOid(expected)) throw new Error('could not determine the current remote plan commit');
  git(...credential, 'push', '--no-follow-tags', `--force-with-lease=${ref}:${expected}`, '--', remote, `${tip}:${ref}`);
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
  runGit(['switch', '--no-overwrite-ignore', '-c', branch, tip]);
  try {
    runGit(['-c', `core.abbrev=${tip.length}`, '-c', 'rebase.instructionFormat=%s',
      '-c', 'rebase.missingCommitsCheck=ignore', 'rebase', '--interactive',
      '--no-autostash', '--no-autosquash', '--no-rebase-merges', '--no-update-refs', '--no-fork-point',
      '--reapply-cherry-picks', '--empty=stop', '--onto', onto, base], {
      stdio: ['inherit', 'inherit', 'inherit'],
      env: {
        ...participantEnvironment(),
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
