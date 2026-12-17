import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const mainRef = 'refs/heads/main';
const planRef = 'refs/heads/b2-2/submission-plan';
const remoteUrl = (repository) => `https://github.com/${repository}.git`;
const git = (cwd, ...args) => execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();

function withCheckout(operation) {
  const cwd = mkdtempSync(join(tmpdir(), 'b2-2-'));
  try {
    git(cwd, 'init', '-q');
    return operation(cwd);
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
}

export function resetSubmission(repository, teamSize, resetMain) {
  const root = git(undefined, 'rev-parse', '--show-toplevel');
  const source = git(root, 'rev-parse', 'HEAD');
  const tree = `${source}:coursework/B2-2`;
  const paths = git(root, 'ls-tree', '-rz', '--name-only', tree).split('\0').filter(Boolean);
  const teamMembers = teamSize - 1;
  if (teamMembers > paths.length) throw new Error('there are fewer submission files than team members');

  const assignments = Array.from({ length: teamMembers }, () => []);
  paths.forEach((path, index) => assignments[index % teamMembers].push(path));
  return withCheckout((cwd) => {
    git(cwd, 'fetch', '--no-tags', root, source);
    const base = git(cwd, 'commit-tree', git(cwd, 'write-tree'), '-m', 'Initialize B2-2 submission');
    let tip = base;
    const commits = assignments.map((files, index) => {
      git(cwd, '--literal-pathspecs', 'restore', '--staged', `--source=${tree}`, '--', ...files);
      tip = git(cwd, 'commit-tree', git(cwd, 'write-tree'), '-p', tip, '-m', `Prepare B2-2 participant ${index + 2}`);
      return tip;
    });

    const remote = remoteUrl(repository);
    const heads = git(cwd, 'ls-remote', '--heads', remote);
    const deletions = heads ? heads.split('\n').map((line) => line.split('\t')[1])
      .filter((ref) => ref !== mainRef && ref !== planRef).map((ref) => `:${ref}`) : [];
    resetMain(() => git(cwd, 'push', remote, `+${base}:${mainRef}`));
    git(cwd, 'push', remote, `+${tip}:${planRef}`, ...deletions);
    return { repository, commits };
  });
}

export function publishBranch({ repository, participant, commit }) {
  const branch = `feature/b2-2/participant-${participant}`;
  const remote = remoteUrl(repository);
  return withCheckout((cwd) => {
    git(cwd, 'fetch', '--no-tags', remote, `${mainRef}:refs/remotes/submission/main`, planRef);
    git(cwd, 'switch', '-c', branch, 'refs/remotes/submission/main');
    git(cwd, 'cherry-pick', commit);
    git(cwd, 'push', remote, `HEAD:refs/heads/${branch}`);
    return branch;
  });
}
