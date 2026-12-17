# Submission Handoff

Run `mise install` from `coursework/B2-2` to install the project's Node and GitHub CLI plus
the repository's shared Just. Run the commands below from the same directory. If mise is
outside your shell's active environment, prefix each command with `mise exec --`. Git and
`gh` must already have access to the team repository.

```sh
just submit start example/b2-2-team 3
just submit join http://coordinator-host:8212
```

The coordinator runs `start` in one terminal and keeps it open. It force-pushes an empty
baseline to `main`, publishes a fresh submission plan from the committed B2-2 files, deletes
other remote branches, and closes open PRs and issues in the target repository. Around the
`main` push it replaces its own `B2-2 PR-only main` ruleset with an active rule requiring one
approval. The destination must allow the reset and ruleset changes. Share the coordinator's
reachable address on port 8212.

Each team member runs `join` once. The coordinator occupies slot 1, and successive joins receive
slots 2 onward. Each join fetches its assigned commit into a temporary Git checkout, pushes a
feature branch, and creates an issue and a linked PR against `main`. Team members review and
merge PRs on GitHub.
