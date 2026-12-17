# Submission Handoff

The disposable lab is not evidence of human collaboration. Use the CLI below only in a
separately authorized GitHub team repository, with real participants and their own accounts.
Use Just, Node.js 22+, Git 2.45+, and the installed GitHub CLI (`gh`).
Sign in with `gh auth login` on each machine using the
participant's own account. The submission commands use the installed CLI and its saved
login. No separate GitHub personal access token is required.

## 1. Pin the plan and start sync

From the monorepo, run this directly in `coursework/B2-2`:

```sh
just submit start example/b2-2-team 3
```

First start reads the committed B2-2 files
and assignments in [submission-roles.json](submission-roles.json) from local `HEAD`.
It stages those files at the destination repository root in role order, using the destination
`main` as the base. If the destination has no branches yet, the coordinator creates an empty
`main` baseline before publishing the plan. Commit any B2-2 changes you want included before starting.
Each generated commit is a work assignment, with the coordinator as its author.
Record actual contribution and review evidence separately.

### Starting from an existing standalone plan

Participant 1 prepares a linear plan branch based on the team repository's `main`. Add one
optional Git trailer to a planned commit's message, separated from the body by a blank line:

```text
B2-2-Role: 2
```

Valid values are 2–5. The plan needs at least one tagged contribution commit after its merge
base with `origin/main`. Only tagged commits are replayed. Keep shared prerequisites in the base.
In the standalone coordinator clone, set `origin` to the authorized team repository, fetch
`origin`, and check out the local plan branch. Before starting, review the commits for material
you are authorized to share with that repository. Run
`just submit start <github-owner>/<github-repo> <number>`. For example, for a team of three:

```sh
just submit start example/b2-2-team 3
```

On first start in the standalone clone, the command resolves the team repository through `gh`
and pins the current commit and its merge base with `origin/main`.

### Published plan and session

Both flows publish the plan to the coordinator-owned
`b2-2/submission-plan` branch. If the branch already exists, the push uses an explicit lease so a
concurrent remote update blocks replacement. Reserve this branch for the coordinator's plan
and keep participant work on separate branches. Keep the command running while people join.
Restarting with the saved state reuses the plan and progress without publishing again.
Share the same plain coordinator URL with the team. If several addresses are printed, choose
one the team can reach. Keep the state file at `artifacts/b2-2/state.json` out of Git and run
one server per state file. The server binds to all IPv4 interfaces on `0.0.0.0`.
Anyone who can reach the server can claim an available slot. Use a trusted network for direct
HTTP connections. With an SSH tunnel (`ssh -N -L 8212:127.0.0.1:8212 coordinator-host`),
use `http://127.0.0.1:8212`.

| Team size | Participant 1 | Participant 2 | Participant 3 | Participant 4 | Participant 5 |
| --- | --- | --- | --- | --- | --- |
| 3 | Coordinator | 2, 4 | 3, 5 | — | — |
| 4 | Coordinator | 2, 5 | 3 | 4 | — |
| 5 | Coordinator | 2 | 3 | 4 | 5 |

## 2. Prepare the contribution and open a PR

Run from `coursework/B2-2` or from a clean personal clone with your own Git committer identity.
Reuse the same coordinator URL for the later `--server` commands.

```sh
server=http://coordinator-host:8212
just submit join "$server"
```

In Windows PowerShell, select the B2-2 Justfile explicitly from `coursework/B2-2`:

```powershell
mise exec -- just --justfile workflow.just submit join 'http://coordinator-host:8212'
```

The recipe uses the POSIX shell from Git for Windows. If `sh` is outside your PowerShell
`PATH`, add the Git installation's `bin` directory or run the command from Git Bash.

When the local plan or base ref is missing, `join` fetches it from the GitHub repository selected
by the coordinator. From the monorepo the command prints a separate checkout path under
`artifacts/b2-2/checkouts/`. Continue running Just from `coursework/B2-2`, and run Git editing
and push commands in the printed checkout. Add your personal fork as `origin` there before pushing.

`join` assigns slots in connection order starting at participant 2. The clone saves its
registration in Git's metadata directory and reuses it on retries to the same URL.
`join` creates a new branch and rebases
your assigned commits in plan order onto the fetched `upstream/main`. It preserves original Git
authors and records the new head. On conflict, resolve and run `git rebase --continue`, then
inspect the result and run `just submit record --server "$server" --head HEAD` to sync.
After a failed or aborted rebase, `join` can retry an existing participant branch that still points
at the original plan. If the branch has other commits, inspect it before retrying or record its
completed head manually.

Inspect the commits and run the team's checks before explicitly publishing to your fork. Substitute
your own branch number; the fork must have the same repository name as the team repository.

```sh
git push origin feature/b2-2/participant-2
just submit pr --server "$server" --title "$pr_title" --body "$pr_body"
```

`pr` uses the signed-in `gh` account, checks the fork branch against the recorded head, opens a
PR against the approved team's `main`, and syncs its URL. It does not push a branch or request
merge. You may open a PR yourself instead (including for the coordinator or unassigned work).
If PR creation succeeded but sync failed, record the existing URL rather than opening another PR.

## 3. Record evidence and generate the index

Each participant records their actual GitHub login, contribution head, team issue, PR, and
substantive review and response links. `--review` is repeatable. `record` replaces your entry;
include any links you want to keep. `status` shows synchronized progress, not proof of reviews or merges.
Participant 1 uses the loopback URL and supplies `--state artifacts/b2-2/state.json` to
`status` or `record` to act as coordinator.

```sh
just submit record --server "$server" --head "$contribution_sha" \
  --account "$github_login" --issue "$issue_url" --pr "$pr_url" \
  --review "$review_url" --review "$response_url"
```

Participant 1 fetches and pins the actual team history after the merges. Use commit-pinned file
links or PR discussion permalinks for the genuine conflict and troubleshooting records:

```sh
just submit export --state artifacts/b2-2/state.json --history "$history_sha" \
  --conflict "$conflict_url" --troubleshooting "$troubleshooting_url" \
  > artifacts/b2-2/submission.md
```

When using `B2_2_WORKTREE` to export from the submission clone, pass the absolute path to the
coordinator state file created under the monorepo's `coursework/B2-2/artifacts/`.

The same saved progress and history SHA produce the same Markdown index and Git graph. Missing
records leave the index marked Draft. The CLI checks link shape, not their contents or merge
status; confirm those directly before hand-in. Only the minimum real submission evidence is an
exception to the repo's no-run-transcripts rule. Never submit synthetic actors or placeholder links.
