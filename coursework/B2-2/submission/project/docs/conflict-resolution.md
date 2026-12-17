# Conflict resolution

The coordinator merges the approved setup PRs through GitHub. Those PRs close
their linked issues and update `main`. Each participant then has three PRs to
reconcile with `main`.

| PR branch suffix | Conflict | File |
| --- | --- | --- |
| `changelog` | Both sides replace the same changelog line | `changelog.md` for participant 1, otherwise `docs/changelog/participant-N.md` |
| `examples` | The setup branch deletes a file that the participant branch edits | `docs/examples/participant-N.md` |
| `tests` | Both sides change the same input and expected output in a test fixture | `cases/participant-N.json` |

## Reproduce and record a conflict in your PR

Use your open PR number in the commands below. Run them from a clean checkout
of the submission repository.

```sh
gh pr checkout "$pr"
git fetch origin
git rev-parse HEAD origin/main
git merge --no-commit --no-ff origin/main
git status --short
git ls-files -u
```

Git lists both versions for overlapping edits. In the delete/edit exercise,
the shared base and your edited version remain in the index, while the
`main` version is absent. Capture the output before staging the resolution.

Keep both behavior descriptions in the changelog. Decide whether to restore
the edited example or move its useful content to a surviving document.
Preserve both inputs from the conflicting test changes, using a second
fixture if needed. Stage the resolved files, run `node --test`, and commit the
merge. Push to the PR branch. The push dismisses stale approvals. Have a peer
review the resolution, then merge the PR through GitHub so its linked issue closes.

Record each resolution below with its participant, PR and issue links, the
two commit IDs printed before merging, the conflicted path and status, the
resolution decision, the resulting merge commit ID, and the test result.
Using the [verification guide](verification.md), a reviewer can reproduce
the conflict independently and inspect the actual resolution.

## Records

Add the records from the team's completed PRs here.
