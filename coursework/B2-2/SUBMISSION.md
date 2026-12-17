# Submission Handoff

Use the submission workflow in a dedicated GitHub repository with your team's own accounts.
Use Just, Node.js 22+, the Git already available on your machine, and GitHub CLI (`gh`).
Sign in with `gh auth login` on each machine. The workflow uses that session.

## Start the coordinator

From `coursework/B2-2`, run:

```sh
just submit start example/b2-2-team 3
```

The coordinator needs GitHub administrator access. Each start **resets the specified repository**.
It force-pushes the submission baseline to `main`, replaces `b2-2/submission-plan`, deletes every
other remote branch, and closes every open PR and issue. Closed items retain their history.
The destination must use `main` as its default branch. Git uses an atomic push with an explicit
lease on every affected branch. The workflow temporarily suspends its own **B2-2 PR-only main**
ruleset for the reset and restores it before accepting participants. Other repository rules still apply.

The monorepo workflow uses an empty baseline and builds the plan from committed B2-2 files and
[role assignments](submission-roles.json) at `HEAD`. In a standalone team clone, check out a
linear plan branch based on the fetched `origin/main`, with assigned commits carrying a
`B2-2-Role: 2` through `B2-2-Role: 5` trailer. The reset uses the plan's merge base
with `origin/main` as its baseline.

The coordinator is participant 1. Leave `start` running and share one reachable URL with the team.
The server binds to all IPv4 interfaces. Anyone who can reach it can claim an available slot,
so use a trusted network. Each start creates a new in-memory session.

| Team size | Participant 1 | Participant 2 | Participant 3 | Participant 4 | Participant 5 |
| --- | --- | --- | --- | --- | --- |
| 3 | Coordinator | 2, 4 | 3, 5 | — | — |
| 4 | Coordinator | 2, 5 | 3 | 4 | — |
| 5 | Coordinator | 2 | 3 | 4 | 5 |

## Join and publish

Each participant runs the following from their own checkout. Participants need write access to
the team repository.

```sh
just submit join http://coordinator-host:8212
```

In Windows PowerShell, select the project Justfile explicitly:

```powershell
mise exec -- just --justfile workflow.just submit join 'http://coordinator-host:8212'
```

The command prints your participant number and, from the monorepo, a separate checkout path for
the current session. It fetches the plan when needed, rebases your assigned commits, pushes a
feature branch to the team repository, and opens an issue and a PR with a closing reference.
Use `--local` to prepare without publishing. A completed join prints the recorded links on
subsequent runs. Retrying an incomplete publication can close existing open PRs and issues and
requires administrator access. Review and merge PRs on GitHub, and record actual team evidence there.
