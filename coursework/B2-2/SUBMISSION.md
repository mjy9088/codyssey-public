# Submission Handoff

The disposable lab is not evidence of human collaboration. Use the CLI below only in a
separately authorized GitHub team repository, with real participants and their own accounts.
Use Just, Node.js 22+, the Git already available on your machine, and the installed GitHub CLI (`gh`).
On macOS, the Git supplied by the system developer tools works for this workflow.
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
The coordinator needs permission to manage repository rulesets. `start` requires `main` as the
default branch and installs the **B2-2 PR-only main** ruleset with one required approval and an
empty bypass list. Review and merge participant work through its GitHub PR.
Participant 1 runs `start` in the foreground and leaves it running while others join or record
evidence. Each run creates a fresh session, with participant assignments and progress in memory.
Export the evidence before stopping with Ctrl+C. `join` is a one-shot command.
Share the same plain coordinator URL with the team. If several addresses are printed, choose
one the team can reach. The server binds to all IPv4 interfaces on `0.0.0.0`.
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

The submission recipe runs directly with Node from mise.
On macOS or Linux in the monorepo, `just submit join` also works when native Just discovers
the root Justfile. The root recipe forwards B2-2 commands issued from the project directory.

When the local plan or base ref is missing, `join` fetches it from the GitHub repository selected
by the coordinator. From the monorepo the command prints a separate checkout path under
`artifacts/b2-2/checkouts/`. Continue running Just from `coursework/B2-2`, and run Git editing
commands in the printed checkout.

`join` assigns slots in connection order starting at participant 2. The clone saves its
registration in Git's metadata directory and reuses it on retries to the same URL.
`join` creates a new branch and rebases
your assigned commits in plan order onto the fetched `upstream/main`. It preserves original Git
authors and records the new head. On conflict, resolve and run `git rebase --continue`, then
inspect the result and run `just submit record --server "$server" --head HEAD` to sync.
After a failed or aborted rebase, `join` can retry an existing participant branch that still points
at the original plan. If the branch has other commits, inspect it before retrying or record its
completed head manually. Once the local head is ready, `join` pushes the participant branch to
the shared team repository,
creates a tracking issue and opens a PR against `main` using the signed-in `gh` account.
Each participant needs write access to that repository.
The PR closes its linked issue when merged. Once the coordinator records the PR, a repeated
`join` prints the saved links. If the coordinator has no recorded PR and `join` finds a previous
unmerged publication, it closes every open PR and issue in the team repository before publishing
a fresh pair. This cleanup requires an administrator account and preserves discussion history.
HTTP retries for writing coordinator progress resend the same record. Use
`just submit join "$server" --local` to prepare locally without publishing.

For manual publication, inspect the commits, run the team's checks, and push your feature branch
to the same team repository. Substitute the team repository and your participant number:

```sh
git push https://github.com/example/b2-2-team.git feature/b2-2/participant-2
just submit pr --server "$server" --title "$pr_title" --body "$pr_body" --issue "$issue_url"
```

For manual publication, `pr` uses the signed-in `gh` account, checks the team feature branch against the
recorded head, opens a linked PR against the team's `main`, and syncs its URL. For additional
contributions, create a separate issue and open a PR with a closing reference such as
`Closes #42`. Team members carry out the reviews and merges on GitHub.

## 3. Record evidence and generate the index

Each participant records their actual GitHub login, contribution head, team issue, PR, and
substantive review and response links. `--review` is repeatable. `record` replaces your entry;
include any links you want to keep. `status` shows synchronized progress, not proof of reviews or merges.
Participant 1 uses the loopback URL and supplies the private key printed by `start` with
`--admin-key` to `status`, `record`, or `export`. Keep the key within the coordinator's session.
The lower-level `init` and `serve --state` commands can use an explicit plan file, and `serve`
keeps new registrations and records in memory.

```sh
just submit record --server "$server" --head "$contribution_sha" \
  --account "$github_login" --issue "$issue_url" --pr "$pr_url" \
  --review "$review_url" --review "$response_url"
```

Participant 1 fetches and pins the actual team history after the merges. Before stopping the
coordinator, export the current evidence. Use commit-pinned file links or PR discussion permalinks
for the genuine conflict and troubleshooting records. Paste the private key at the `read` prompt:

```sh
IFS= read -r coordinator_key
just submit export --server http://127.0.0.1:8212 --admin-key "$coordinator_key" --history "$history_sha" \
  --conflict "$conflict_url" --troubleshooting "$troubleshooting_url" \
  > artifacts/b2-2/submission.md
```

Use `B2_2_WORKTREE` if the Git objects for the merged history are in a separate submission clone.

The same progress and history SHA produce the same Markdown index and Git graph. Missing
records leave the index marked Draft. The CLI checks link shape, not their contents or merge
status; confirm those directly before hand-in. Only the minimum real submission evidence is an
exception to the repo's no-run-transcripts rule. Never submit synthetic actors or placeholder links.
