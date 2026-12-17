import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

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

function exerciseFiles(participant) {
  const fixture = (input, expected) => JSON.stringify({ input, expected }, null, 2) + '\n';
  return {
    changelog: {
      path: participant === 1 ? 'changelog.md' : `docs/changelog/participant-${participant}.md`,
      base: '# Changelog\n\n## Unreleased\n\n- Describe the normalization behavior here.\n',
      seed: '# Changelog\n\n## Unreleased\n\n- Trim leading and trailing whitespace.\n',
      resolve: '# Changelog\n\n## Unreleased\n\n- Convert text to lowercase.\n',
    },
    examples: {
      path: `docs/examples/participant-${participant}.md`,
      base: '# Normalization example\n\n`"  HELLO   WORLD  "` becomes `"hello world"`.\n',
      seed: null,
      resolve: '# Normalization examples\n\n`"  HELLO   WORLD  "` becomes `"hello world"`.\n\n`"Mixed CASE"` becomes `"mixed case"`.\n',
    },
    tests: {
      path: `cases/participant-${participant}.json`,
      base: fixture(`  Sample ${participant}  `, `sample ${participant}`),
      seed: fixture(`  Sample\tTEXT ${participant}  `, `sample text ${participant}`),
      resolve: fixture(`  Mixed   CASE ${participant}  `, `mixed case ${participant}`),
    },
  };
}

function writeIndexFile(cwd, path, content) {
  if (content === null) {
    git(cwd, 'update-index', '--force-remove', '--', path);
    return;
  }
  const oid = execFileSync('git', ['hash-object', '-w', '--stdin'], { cwd, encoding: 'utf8', input: content }).trim();
  git(cwd, 'update-index', '--add', '--cacheinfo', `100644,${oid},${path}`);
}

export function resetSubmission(repository, teamSize, resetMain) {
  const root = git(undefined, 'rev-parse', '--show-toplevel');
  const source = git(root, 'rev-parse', 'HEAD');
  const metadata = JSON.parse(git(root, 'show', `${source}:${templateRoot}/metadata.json`));
  const members = teamSize - 1;

  return withCheckout((cwd) => {
    git(cwd, 'fetch', '--no-tags', root, source);
    git(cwd, 'read-tree', `${source}:${templateRoot}/project`);
    for (let participant = 1; participant <= teamSize; participant++) {
      for (const { path, base } of Object.values(exerciseFiles(participant))) writeIndexFile(cwd, path, base);
    }
    const base = git(cwd, 'commit-tree', git(cwd, 'write-tree'), '-m', metadata.baselineCommit);
    const parents = [];
    for (const work of metadata.work) {
      for (let participant = 1; participant <= teamSize; participant++) {
        git(cwd, 'read-tree', base);
        const target = work.seed ? participant % teamSize + 1 : participant;
        const values = { participant, target };
        const file = exerciseFiles(target)[work.exercise];
        writeIndexFile(cwd, file.path, work.seed ? file.seed : file.resolve);
        parents.push('-p', git(cwd, 'commit-tree', git(cwd, 'write-tree'), '-p', base,
          '-m', render(work.roleCommit, values), '-m', `Role: participant-${participant}\nWork: ${work.id}`));
      }
    }
    const tip = git(cwd, 'commit-tree', `${base}^{tree}`, ...parents, '-m', metadata.planCommit);

    const remote = remoteUrl(repository);
    const heads = git(cwd, 'ls-remote', '--heads', remote);
    const deletions = heads ? heads.split('\n').map((line) => line.split('\t')[1])
      .filter((ref) => ref !== mainRef && ref !== planRef).map((ref) => `:${ref}`) : [];
    resetMain(() => git(cwd, 'push', remote, `+${base}:${mainRef}`));
    git(cwd, 'push', remote, `+${tip}:${planRef}`, ...deletions);
    return { repository, members, metadata };
  });
}

export const featureBranch = (participant, work) => `feature/participant-${participant}/${work}`;

export function publishBranch(repository, participant, work) {
  const branch = featureBranch(participant, work);
  const remote = remoteUrl(repository);
  return withCheckout((cwd) => {
    git(cwd, 'fetch', '--no-tags', remote, `${planRef}:${trackingPlan}`);
    const entries = git(cwd, 'log', '-z', '--format=%H%x00%(trailers:key=Role,valueonly,unfold)%x00%(trailers:key=Work,valueonly,unfold)',
      trackingPlan).split('\0');
    const commits = entries.filter((_, index) => index % 3 === 0
      && entries[index + 1]?.trim() === `participant-${participant}` && entries[index + 2]?.trim() === work);
    if (commits.length !== 1) throw new Error(`expected one plan commit for participant ${participant} (${work})`);
    git(cwd, 'push', remote, `${commits[0]}:refs/heads/${branch}`);
    return branch;
  });
}

export function resolveBranch(repository, participant, work, pull, resolutionCommit) {
  const branch = featureBranch(participant, work);
  const remote = remoteUrl(repository);
  const { path } = exerciseFiles(participant)[work];
  return withCheckout((cwd) => {
    const trackingMain = 'refs/remotes/submission/main';
    git(cwd, 'fetch', '--no-tags', remote, `${mainRef}:${trackingMain}`, `refs/heads/${branch}:refs/heads/${branch}`);
    const main = git(cwd, 'rev-parse', trackingMain);
    git(cwd, 'switch', branch);
    const head = git(cwd, 'rev-parse', 'HEAD');
    // Scope the merge to the exact main snapshot that will be recorded.
    const merge = spawnSync('git', ['merge', '--no-commit', '--no-ff', main], { cwd, encoding: 'utf8' });
    if (merge.error) throw merge.error;
    const status = git(cwd, 'status', '--porcelain=v1', '--', path);
    const expected = work === 'examples' ? 'UD' : 'UU';
    if (merge.status !== 1 || status !== `${expected} ${path}`
        || git(cwd, 'diff', '--name-only', '--diff-filter=U') !== path) {
      throw new Error(`PR #${pull}: expected ${expected} ${path}; observed ${status || 'no conflict'}\n${merge.stdout}${merge.stderr}`);
    }
    const stages = git(cwd, 'ls-files', '--unmerged', '--', path);
    let decision;
    if (work === 'changelog') {
      const own = git(cwd, 'show', `:2:${path}`);
      const incomingNote = git(cwd, 'show', `:3:${path}`).split('\n').at(-1);
      writeFileSync(join(cwd, path), `${own}\n${incomingNote}\n`);
      decision = 'Keep both entries so the changelog describes lowercasing and trimming.';
    } else {
      git(cwd, 'checkout', '--ours', '--', path);
      decision = 'Keep the expanded example because it documents a mixed-case input.';
      if (work === 'tests') {
        const fixture = `cases/participant-${participant}-tabs.json`;
        writeFileSync(join(cwd, fixture), git(cwd, 'show', `:3:${path}`) + '\n');
        git(cwd, 'add', '--', fixture);
        decision = 'Keep the mixed-case fixture and move tab coverage into its own fixture.';
      }
    }
    git(cwd, 'add', '--', path);
    execFileSync(process.execPath, ['--test'], { cwd, stdio: 'pipe' });
    const record = `docs/conflicts/participant-${participant}-${work}.md`;
    mkdirSync(dirname(join(cwd, record)), { recursive: true });
    writeFileSync(join(cwd, record), [
      `# Participant ${participant} · ${work}`, '',
      `[PR #${pull}](https://github.com/${repository}/pull/${pull})`, '',
      'This conflict was reproduced and resolved by the submission script.', '',
      `- PR head before merge: \`${head}\``,
      `- Main before merge: \`${main}\``,
      `- Resolution: ${decision}`,
      '- Verification: `node --test` passed.', '',
      '\`\`\`text', `git merge --no-commit --no-ff ${main}`, status, stages, '\`\`\`', '',
    ].join('\n'));
    git(cwd, 'add', '--', record);
    git(cwd, 'commit', '-m', render(resolutionCommit, { work, participant }),
      '-m', `Role: participant-${participant}`);
    git(cwd, 'push', remote, `HEAD:refs/heads/${branch}`);
    return git(cwd, 'rev-parse', 'HEAD');
  });
}
