import { publishBranch, resetSubmission } from '../src/submission-git.mjs';
import { closeOpenWork, openSubmission, resetProtectedMain } from '../src/submission-process.mjs';
import { joinCoordinator, listen } from '../src/submission-sync.mjs';

const [command, target, count, ...extra] = process.argv.slice(2);
try {
  if (command === 'start' && /^[\w-]+\/[\w.-]+$/.test(target ?? '') && !target.endsWith('/.') &&
      !target.endsWith('/..') && /^[1-9]\d*$/.test(count ?? '') && Number(count) >= 2 && !extra.length) {
    const server = await listen(() => {
      const plan = resetSubmission(target, Number(count), (pushMain) => resetProtectedMain(target, pushMain));
      closeOpenWork(target);
      return plan;
    }, 8212);
    console.log(`http://127.0.0.1:${server.address().port}`);
  } else if (command === 'join' && target && count === undefined) {
    const { repository, participant, commit } = await joinCoordinator(target);
    const { issue, pull } = openSubmission(repository, participant, publishBranch({ repository, participant, commit }));
    console.log(issue);
    console.log(pull);
  } else {
    throw new Error('usage: just submit start OWNER/REPO COUNT | just submit join URL');
  }
} catch (error) {
  console.error(`submission: ${error.message}`);
  process.exitCode = 1;
}
