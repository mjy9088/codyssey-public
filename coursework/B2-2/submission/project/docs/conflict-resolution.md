# Conflict resolution

The coordinator merges the approved setup PRs through GitHub. Those PRs close
their linked issues and update `main`. Each participant runs the conflict
replay, resolution, and tests automatically through the same submission
command. The coordinator routes the resulting commits through peer approval
and PR merge.

| PR branch suffix | Conflict | File |
| --- | --- | --- |
| `changelog` | Both sides replace the same changelog line | `changelog.md` for participant 1, otherwise `docs/changelog/participant-N.md` |
| `examples` | The setup branch deletes a file that the participant branch edits | `docs/examples/participant-N.md` |
| `tests` | Both sides change the same input and expected output in a test fixture | `cases/participant-N.json` |

## Inspect the recorded conflicts

The workflow writes one record per participant and exercise under
[`docs/conflicts/`](conflicts/). Each record identifies the PR, both commits
before the merge, the conflicting path and unmerged index stages, the
resolution decision, and the test outcome. The commit that adds the record is
the resolution merge commit.

To inspect the exact resolution and replay the original conflicting branch
pair, follow the [verification guide](verification.md). The review messages
and resolution records identify their automated origin. Any team discussion
or manual follow-up should be recorded on the relevant PR.
