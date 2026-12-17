import { createInterface } from 'node:readline/promises';
import { publishBranch, resetSubmission } from '../src/submission-git.mjs';
import { approvePeerPull, closeOpenWork, inspectPeerPull, openIssue, openPull, resetProtectedMain } from '../src/submission-process.mjs';
import { joinCoordinator, listen } from '../src/submission-sync.mjs';

async function review(repository, number, metadata) {
  if (!process.stdin.isTTY) {
    console.log(`PR #${number} still needs a review. Approval requires interactive input.`);
    return 'skipped';
  }
  const pull = inspectPeerPull(repository, number);
  if (!pull) {
    console.log(`PR #${number} cannot be reviewed by the current account.`);
    return 'skipped';
  }
  console.log(`Review PR #${number}: ${pull.title}\n${pull.diff}`);
  const prompt = createInterface({ input: process.stdin, output: process.stdout });
  try {
    if ((await prompt.question(`Approve PR #${number}? [y/N] `)).trim().toLowerCase() !== 'y') return 'skipped';
    console.log(approvePeerPull(repository, number, pull, metadata));
    return 'approved';
  } finally {
    prompt.close();
  }
}

const stageNames = { issue: 'Issue', pull: 'PR', review: 'Review' };

function showProgress({ state, completed, total, approved, skipped, phase, participant, outcome }) {
  const count = `${completed}/${total}`;
  if (state === 'done') {
    console.log(`Submission workflow finished (${count}). Reviews approved: ${approved}; skipped: ${skipped}.`);
  } else if (state === 'failed') {
    console.log(`Submission workflow stopped (${count}).`);
  } else {
    const actor = participant === 1 ? 'coordinator' : `participant ${participant}`;
    console.log(`[${count}] ${stageNames[phase]} · ${actor} · ${outcome ?? state}`);
  }
}

async function participate(address) {
  let assignment;
  let branch;
  await joinCoordinator(address, async (task) => {
    if (task.kind === 'assigned') {
      assignment = task;
      console.log(`Joined as participant ${task.participant}.`);
      branch = publishBranch(task);
      return;
    }

    const { repository, participant, metadata } = assignment;
    if (task.kind === 'review') return review(repository, task.number, metadata);

    const url = task.kind === 'issue'
      ? openIssue(repository, participant, metadata)
      : openPull(repository, participant, branch, task.number, metadata);
    console.log(url);
    return Number(new URL(url).pathname.split('/').at(-1));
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
    }, 8212, review, showProgress);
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
