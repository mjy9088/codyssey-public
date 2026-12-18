import { featureBranch, publishBranch, resetSubmission, resolveBranch } from '../src/submission-git.mjs';
import { approvePeerPull, closeOpenWork, inspectPeerPull, mergePull, openIssue, openPull, resetProtectedMain } from '../src/submission-process.mjs';
import { joinCoordinator, listen } from '../src/submission-sync.mjs';

function review(repository, number, approvalBody, head) {
  const pull = inspectPeerPull(repository, number);
  if (!pull) {
    console.log(`PR #${number} cannot be reviewed by the current account.`);
    return 'skipped';
  }
  if (head && pull.headRefOid !== head) throw new Error(`PR #${number} has not reached the resolved commit`);
  console.log(`Review PR #${number}: ${pull.title}\n${pull.diff}`);
  console.log(approvePeerPull(repository, number, pull, approvalBody));
  return 'approved';
}

const stageNames = { issue: 'Issue', pull: 'PR', review: 'Review', merge: 'Merge', resolve: 'Resolve conflict' };

function showProgress({ state, completed, total, approved, skipped, phase, participant, work, outcome, reason }) {
  const count = `${completed}/${total}`;
  if (state === 'done') {
    console.log(`Submission workflow finished (${count}). Reviews approved: ${approved}; skipped: ${skipped}.`);
  } else if (state === 'failed') {
    console.error(`Submission workflow stopped (${count}). ${reason}`);
    process.exitCode = 1;
  } else {
    const actor = participant === 1 ? 'coordinator' : `participant ${participant}`;
    console.log(`[${count}] ${stageNames[phase]} · ${work} · ${actor} · ${outcome ?? state}`);
  }
}

function executeTask(task, { repository, participant, teamSize, metadata }) {
  const work = metadata.work.find(({ id }) => id === task.work);
  if (task.kind === 'review') return review(repository, task.number, work.approvalBody, task.head);
  if (task.kind === 'resolve') {
    const head = resolveBranch(repository, participant, work.exercise, task.number, metadata.resolutionCommit);
    console.log(`Resolved PR #${task.number} at ${head}`);
    return head;
  }
  if (task.kind === 'merge') {
    console.log(mergePull(repository, task.number, task.issue, featureBranch(task.author, work.id), task.head));
    return;
  }

  const values = { participant, target: work.seed ? participant % teamSize + 1 : participant };
  const url = task.kind === 'issue'
    ? openIssue(repository, values, work)
    : openPull(repository, values, publishBranch(repository, participant, work.id), task.number, work);
  console.log(url);
  return Number(new URL(url).pathname.split('/').at(-1));
}

async function participate(address) {
  let assignment;
  await joinCoordinator(address, (task) => {
    if (task.kind === 'assigned') {
      assignment = task;
      console.log(`Joined as participant ${task.participant}.`);
      return;
    }
    return executeTask(task, assignment);
  }, showProgress);
}

const [command, target, count, ...extra] = process.argv.slice(2);
try {
  if (command === 'start' && /^[\w-]+\/[\w.-]+$/.test(target ?? '') && !target.endsWith('/.') &&
      !target.endsWith('/..') && /^[1-9]\d*$/.test(count ?? '') && Number.isSafeInteger(Number(count))
      && Number(count) >= 2 && !extra.length) {
    const server = await listen(() => {
      const plan = resetSubmission(target, Number(count), (pushMain) => resetProtectedMain(target, pushMain));
      closeOpenWork(target);
      return plan;
    }, 8212, executeTask, showProgress);
    console.log(`http://127.0.0.1:${server.address().port}`);
  } else if (command === 'join' && target && count === undefined) {
    await participate(target);
  } else {
    throw new Error('usage: just submit start OWNER/REPO COUNT | just submit join URL');
  }
} catch (error) {
  console.error(`submission: ${error.message}`);
  process.exitCode = 1;
}
