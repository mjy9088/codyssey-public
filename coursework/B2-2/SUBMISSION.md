# Submission Handoff

Run `mise install` from `coursework/B2-2` to install the project's Node and GitHub CLI plus
the repository's shared Just. Run the commands below from the same directory. If mise is
outside your shell's active environment, prefix each command with `mise exec --`. Git and
`gh` must already have access to the team repository.

```sh
just submit start example/b2-2-team 3
just submit join http://coordinator-host:8212
```

The coordinator runs `start` in one terminal and keeps it open. It force-pushes the committed
neutral project from `submission/project/` to `main`, publishes a fresh plan, deletes
other remote branches, and closes open PRs and issues in the target repository. Around the
`main` push it replaces its own `B2-2 PR-only main` ruleset with an active rule requiring one
approval. The destination must allow the reset and ruleset changes. Share the coordinator's
reachable address on port 8212.

Each team member runs `join` once in a separate terminal and leaves it open until the workflow
finishes. The coordinator assigns slots 2 onward and schedules issue creation and linked PR
creation before reviews. Participants find their assigned commits by the `Role` trailer and
publish their branches from temporary checkouts.

The review round assigns each participant the next participant's PR. With a two-person team,
the coordinator reviews the only participant's PR. An interactive client shows the diff and
submits an approval through the signed-in `gh` account after the reviewer confirms. A client
without interactive input leaves its assigned PR for manual review.
The coordinator and joined terminals show the current stage and the number of completed steps.
The final summary reports approvals and skipped reviews.
Edit `submission/metadata.json` to change generated commit, issue, PR, and approval text.
Review findings and merges remain on GitHub.
