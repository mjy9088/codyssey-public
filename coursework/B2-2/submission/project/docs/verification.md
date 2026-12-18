# Verify the submission

## Replay all 15 planned conflicts

In a clone of the submission repository, fetch the published plan branch.
The script uses the plan's `Role` and `Work` commit trailers and replays each
pair in a disposable worktree. It also works after the feature branches have
been deleted.

```sh
git fetch origin +refs/heads/submission-plan:refs/remotes/origin/submission-plan
for participant in 1 2 3 4 5; do
  for exercise in changelog examples tests; do
    sh scripts/verify-conflict.sh "$participant" "$exercise" || exit 1
  done
done
```

For each pair, the script prints the base commit, both branch commits, both
diffs against the common base, and the unmerged index entries. For changelog
and tests, the two diffs show edits to the same lines. Git reports `UU`
and index stages 1, 2 and 3. In the examples exercise, one diff shows a
deletion and the other an edit. Git reports `UD` and index stages 1 and 2.
These results establish that the planned conflicts are reproducible.

## Check the team's GitHub and resolution records

Use a real PR number and its linked issue number. Compare the authors and
results with the records generated under `docs/conflicts/`. To find a recorded
resolution commit, run `git log -1 --format=%H origin/main -- docs/conflicts/participant-1-changelog.md`.

```sh
repo=$(gh repo view --json nameWithOwner --jq '.nameWithOwner')
gh pr view "$pr" --json author,baseRefName,headRefName,state,mergedAt,mergeCommit,closingIssuesReferences,reviews,comments
gh issue view "$issue" --json author,state,closedAt,url
gh api "repos/$repo/rules/branches/main" --jq '.[] | select(.type == "pull_request") | .parameters'
git fetch origin
git rev-list --parents -n 1 "$resolution"
git diff "${resolution}^1" "$resolution"
git diff "${resolution}^2" "$resolution"
git log --first-parent --merges --oneline origin/main
node --test
```

Verify that these two lists are empty after the workflow reports completion.

```sh
gh pr list --state open
gh issue list --state open
```

Check that each participant has at least three conflict records, that their
PRs targeted `main`, that the linked issues closed after merge, and that peer
review includes substantive feedback with a response or a follow-up change.
For each conflict record, verify that the resolution commit has the recorded
PR head and base as parents and inspect the final file. Keep the merge
commits when merging through GitHub so the resolution commits remain
reachable from `main`.

The replay verifies the conflict setup. Use the team's real GitHub and Git
records to verify review, resolution, and merge completion.

## Check the remaining team evidence

Use the team's submission index to match each GitHub account to its issues,
merged PRs, reviews, and feedback responses. Review the team contribution
guide for the agreed branch, commit, PR, and review conventions. Capture the
published history with `git log --oneline --graph --all`. Check the
troubleshooting log for amend, soft reset, revert, and stash exercises and
an identified contribution from each teammate. For local-only actions, use
the commands, before-and-after state, and reflog evidence saved by the
participant who ran them. Finally, match each teammate to a contribution
commit in the team deliverable.
