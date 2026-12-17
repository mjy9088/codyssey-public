#!/bin/sh
set -eu

if [ "$#" -ne 2 ]; then
  echo 'usage: sh scripts/verify-conflict.sh PARTICIPANT changelog|examples|tests' >&2
  exit 2
fi

participant=$1
exercise=$2
case "$participant" in
  ''|0*|*[!0-9]*) echo 'participant must be a positive integer' >&2; exit 2 ;;
esac
case "$exercise" in
  changelog)
    path="docs/changelog/participant-$participant.md"
    if [ "$participant" = 1 ]; then path=changelog.md; fi
    expected=UU
    ;;
  examples) path="docs/examples/participant-$participant.md"; expected=UD ;;
  tests) path="cases/participant-$participant.json"; expected=UU ;;
  *) echo 'choose changelog, examples, or tests' >&2; exit 2 ;;
esac

plan=refs/remotes/origin/submission-plan
git rev-parse --verify "$plan" >/dev/null
mine=$(git log "$plan" --format=%H --all-match \
  --grep="^Role: participant-$participant\$" --grep="^Work: $exercise\$")
theirs=$(git log "$plan" --full-history --format=%H --grep="^Work: $exercise-seed\$" -- "$path")
if [ -z "$mine" ] || [ -z "$theirs" ]; then
  echo "Missing plan commits for participant $participant and $exercise" >&2
  exit 1
fi
base=$(git merge-base "$mine" "$theirs")
printf 'Participant %s | %s | %s\nBase: %s\nPR: %s\nPeer setup: %s\n' \
  "$participant" "$exercise" "$path" "$base" "$mine" "$theirs"
printf '\nChanges on the participant branch\n'
git --no-pager diff "$base" "$mine" -- "$path"
printf '\nChanges on the setup branch\n'
git --no-pager diff "$base" "$theirs" -- "$path"

checkout=$(mktemp -d)
if ! git worktree add --quiet --detach "$checkout" "$mine"; then
  rmdir "$checkout"
  exit 1
fi
trap 'git worktree remove --force "$checkout"' EXIT
if git -C "$checkout" -c user.name='Conflict verifier' -c user.email='verifier@example.invalid' \
    merge --no-commit --no-ff "$theirs"; then
  echo "Expected a conflict in $path" >&2
  exit 1
fi
status=$(git -C "$checkout" status --porcelain=v1 -- "$path")
if [ "$status" != "$expected $path" ]; then
  echo "Expected $expected $path; observed $status" >&2
  exit 1
fi
printf '\n%s\n' "$status"
git -C "$checkout" ls-files --unmerged -- "$path"
