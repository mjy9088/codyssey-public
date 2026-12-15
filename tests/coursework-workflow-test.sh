#!/bin/sh
set -eu
root=$(CDPATH='' cd -- "$(dirname -- "$0")/.." && pwd -P)
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
trap 'exit 130' INT
trap 'exit 143' TERM

export GIT_MASTER=1
export GIT_AUTHOR_NAME=Test GIT_AUTHOR_EMAIL=test@example.invalid
export GIT_COMMITTER_NAME=Test GIT_COMMITTER_EMAIL=test@example.invalid
mkdir -p "$tmp/repo/scripts" "$tmp/repo/coursework/B2-1"
cp "$root/scripts/coursework.sh" "$root/scripts/publish-coursework.sh" "$tmp/repo/scripts/"
cp -R "$root/coursework-tools" "$tmp/repo/"
cp "$root/.gitignore" "$root/justfile" "$tmp/repo/"
cd "$tmp/repo"
git init -q
course=coursework/B2-1
cat >"$course/workflow.just" <<'EOF'
run_targets := 'demo'
server_targets := ''
minimum_environment := 'local'
verifier := 'standard'
_run-demo:
    @cat example.txt
_test-local:
    @test "$(cat example.txt)" = tracked-public-input
EOF
printf '%s\n' 'tracked-public-input' >"$course/example.txt"
printf '%s\n' '*.course-only' '!.vscode/' >"$course/.gitignore"
printf '\n%s\n%s\n' 'root-marker:' '    @echo root-recipe' >>justfile
printf '%s\n' '[tools]' 'python = "3.13.18"' >"$course/.mise.toml"
mkdir "$course/nested"
printf '%s\n' 'nested-public-input' >"$course/nested/example.txt"
if command -v just >/dev/null 2>&1; then
  (cd "$course/nested"; test "$(../../../coursework-tools/bin/just run)" = tracked-public-input)
  test "$(coursework-tools/bin/just root-marker)" = root-recipe
  (cd "$course"; test "$(../../coursework-tools/bin/just --justfile ../../justfile root-marker)" = root-recipe)
  (cd "$course"; ../../coursework-tools/bin/just test)
  test ! -e "$course/justfile"
  test ! -e "$course/mise.toml"
  test ! -e "$course/.coursework-dev"
fi
git add .
git commit -qm source
source=$(git rev-parse HEAD)

# An indexed path replaced by a worktree symlink cannot enter a Docker snapshot.
mv "$course/example.txt" "$tmp/public-input"
ln -s "$tmp/public-input" "$course/example.txt"
if sh scripts/coursework.sh shell B2-1 -- true >"$tmp/shell-log" 2>&1; then exit 1; fi
grep -q 'Not a regular coursework input: example.txt' "$tmp/shell-log"
rm "$course/example.txt"
mv "$tmp/public-input" "$course/example.txt"

mv "$course/nested" "$tmp/outside"
ln -s "$tmp/outside" "$course/nested"
if sh scripts/coursework.sh shell B2-1 -- true >"$tmp/shell-log" 2>&1; then exit 1; fi
grep -q 'Not a regular coursework input: nested/example.txt' "$tmp/shell-log"
rm "$course/nested"
mv "$tmp/outside" "$course/nested"

# Submission materialization refuses to take over user files.
printf '%s\n' 'user-owned' >"$course/mise.toml"
if sh scripts/coursework.sh materialize B2-1; then exit 1; fi
test "$(cat "$course/mise.toml")" = user-owned
rm "$course/mise.toml"
printf '%s\n' 'local-only' >"$course/local.txt"
sh scripts/coursework.sh materialize B2-1
cp "$course/.coursework-dev/Dockerfile.dockerignore" "$tmp/context"
sh scripts/coursework.sh materialize B2-1
cmp "$tmp/context" "$course/.coursework-dev/Dockerfile.dockerignore"
git check-ignore -q "$course/justfile"
if grep -q '^!local.txt$' "$tmp/context"; then exit 1; fi

# A dirty checkout or newer template must not affect an explicitly selected revision.
printf '%s\n' 'newer-template' >>coursework-tools/recipes.just
printf '%s\n' 'newer-public-input' >"$course/example.txt"
printf '\n%s\n' '*.newer-only' >>.gitignore
git add coursework-tools "$course/example.txt" .gitignore
git commit -qm newer
head=$(git rev-parse HEAD)
if command -v just >/dev/null 2>&1; then
  out=$(just submit B2-1)
  local_submission=$(printf '%s\n' "$out" | awk '/^Prepared submission commit / {print $4}')
  test "$(git rev-parse "$local_submission^")" = "$head"
  git cat-file -e "$local_submission:.coursework-dev/recipes.just"
fi
out=$(sh scripts/publish-coursework.sh --prepare --source "$source" B2-1)
prepared=$(printf '%s\n' "$out" | awk '/^Prepared submission commit / {print $4}')
test "$(git rev-parse "$prepared^")" = "$source"
test "$(git rev-parse HEAD)" = "$head"
test "$(git worktree list --porcelain | grep -c '^worktree ')" -eq 1
mkdir "$tmp/standalone"
git archive "$prepared" >"$tmp/payload.tar"
tar -xf "$tmp/payload.tar" -C "$tmp/standalone"
cd "$tmp/standalone"
test -f .coursework-dev/Dockerfile
test -f .coursework-dev/shell.sh
test -f mise.toml
test -f .mise.toml
test ! -e local.txt
test ! -e scripts/coursework.sh
if grep -q 'newer-template' .coursework-dev/recipes.just; then exit 1; fi
cmp "$tmp/context" .coursework-dev/Dockerfile.dockerignore

# A fresh repository must get the selected revision's ignore policy from the export alone.
git init -q --template=
for path in .env nested/.env.local nested/key.pem nested/node_modules/pkg nested/example.course-only; do
  if ! git -c core.excludesFile=/dev/null check-ignore -q -- "$path"; then
    printf 'Expected standalone .gitignore to ignore %s\n' "$path" >&2
    exit 1
  fi
done
for path in .env.example nested/.vscode/settings.json core _site/index.html .coursework-dev/extra.txt demo.newer-only; do
  if git -c core.excludesFile=/dev/null check-ignore -q -- "$path"; then
    printf 'Expected standalone .gitignore to leave %s visible\n' "$path" >&2
    exit 1
  fi
done

if command -v just >/dev/null 2>&1; then test "$(just run)" = tracked-public-input; fi
printf '%s\n' 'Coursework materialization and standalone submission checks passed.'
