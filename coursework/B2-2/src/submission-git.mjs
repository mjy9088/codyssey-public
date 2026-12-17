import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const mainRef = 'refs/heads/main';
const planRef = 'refs/heads/submission-plan';
const trackingPlan = 'refs/remotes/submission/plan';
const templateRoot = 'coursework/B2-2/submission';
const remoteUrl = (repository) => `https://github.com/${repository}.git`;
const git = (cwd, ...args) => execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();
export const render = (template, values) => template.replace(/\{(\w+)\}/g, (_, key) => String(values[key]));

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
  const metadata = JSON.parse(git(root, 'show', `${source}:${templateRoot}/metadata.json`));
  const members = teamSize - 1;

  return withCheckout((cwd) => {
    git(cwd, 'fetch', '--no-tags', root, source);
    git(cwd, 'read-tree', `${source}:${templateRoot}/project`);
    const base = git(cwd, 'commit-tree', git(cwd, 'write-tree'), '-m', metadata.baselineCommit);
    let tip = base;
    for (let participant = 2; participant <= teamSize; participant++) {
      const values = { participant };
      const content = JSON.stringify({
        input: render(metadata.caseInput, values),
        expected: render(metadata.caseExpected, values),
      }, null, 2) + '\n';
      const oid = execFileSync('git', ['hash-object', '-w', '--stdin'], { cwd, encoding: 'utf8', input: content }).trim();
      git(cwd, 'update-index', '--add', '--cacheinfo', `100644,${oid},cases/participant-${participant}.json`);
      tip = git(cwd, 'commit-tree', git(cwd, 'write-tree'), '-p', tip,
        '-m', render(metadata.roleCommit, values), '-m', `Role: participant-${participant}`);
    }

    const remote = remoteUrl(repository);
    const heads = git(cwd, 'ls-remote', '--heads', remote);
    const deletions = heads ? heads.split('\n').map((line) => line.split('\t')[1])
      .filter((ref) => ref !== mainRef && ref !== planRef).map((ref) => `:${ref}`) : [];
    resetMain(() => git(cwd, 'push', remote, `+${base}:${mainRef}`));
    git(cwd, 'push', remote, `+${tip}:${planRef}`, ...deletions);
    return { repository, members, metadata };
  });
}

export function publishBranch({ repository, participant }) {
  const branch = `feature/participant-${participant}`;
  const remote = remoteUrl(repository);
  return withCheckout((cwd) => {
    git(cwd, 'fetch', '--no-tags', remote, `${mainRef}:refs/remotes/submission/main`, `${planRef}:${trackingPlan}`);
    const entries = git(cwd, 'log', '-z', '--format=%H%x00%(trailers:key=Role,valueonly,unfold)', trackingPlan).split('\0');
    const commits = entries.filter((value, index) => index % 2 === 0 && entries[index + 1]?.trim() === `participant-${participant}`);
    if (commits.length !== 1) throw new Error(`expected one plan commit for participant ${participant}`);
    git(cwd, 'switch', '-c', branch, 'refs/remotes/submission/main');
    git(cwd, 'cherry-pick', commits[0]);
    git(cwd, 'push', remote, `HEAD:refs/heads/${branch}`);
    return branch;
  });
}
