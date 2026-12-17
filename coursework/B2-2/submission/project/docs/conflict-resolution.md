# Conflict resolution

After the review workflow finishes, merge the participant 1 changelog PR into
`main` through GitHub. Update the participant 2 changelog branch with
`git fetch origin` and `git merge origin/main`. Both branches replace the same
line in `changelog.md`.

For the examples exercise, merge the deletion PR first, then bring
`origin/main` into the editing PR. For a team of four or more, participants 3
and 4 own these PRs. In smaller teams, participants 1 and 2 own them.

Resolve each conflict on the affected PR branch. Record the actual PR links,
participants, conflicted paths, commands, resolution rationale and test result
in this file. Commit the resolution and its record to the PR branch, push it,
and have a teammate review the result before merging the PR.
