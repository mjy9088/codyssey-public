#!/usr/bin/env bash
set -euo pipefail
umask 077

revision=3ade836f988e81cb41a2f40bb1f68c203ed18e9f
repository=${CODYSSEY_SETUP_C_REPOSITORY:-https://github.com/ai-slops/setup-c.git}
root=$(CDPATH='' cd -- "$(dirname -- "$0")" && pwd -P)
export PATH="$HOME/.local/bin:$HOME/.local/share/mise/shims:$PATH"
for tool in git node npm tar; do
  command -v "$tool" >/dev/null || { printf 'Codyssey setup requires %s on PATH (Node.js 22+ with npm).\n' "$tool" >&2; exit 1; }
done
node -e 'process.exit(Number(process.versions.node.split(".")[0]) < 22 ? 1 : 0)' || {
  printf 'Codyssey setup requires Node.js 22 or newer.\n' >&2
  exit 1
}

work=$(mktemp -d "${TMPDIR:-/tmp}/codyssey-setup.XXXXXX")
trap 'rm -rf -- "$work"' EXIT
trap 'exit 129' HUP
trap 'exit 130' INT
trap 'exit 143' TERM
if [[ ${CODYSSEY_REMOTE_BOOTSTRAP:-0} == 1 ]]; then
  root=$work/classroom
  mkdir "$root"
  for asset in setup.mjs enable-korean.swift; do
    curl -fsSL --proto '=https' --proto-redir '=https' \
      "https://raw.githubusercontent.com/mjy9088/codyssey-public/main/environment/codyssey-init/$asset" -o "$root/$asset"
  done
fi

objects=$work/source.git
sdk=$work/setup-c
mkdir "$sdk"
git init --quiet --bare --template= "$objects"
if ! GIT_TERMINAL_PROMPT=0 git --git-dir="$objects" fetch --quiet --no-tags --depth=1 -- "$repository" "$revision"; then
  printf 'Cannot fetch pinned setup-c %s. Set CODYSSEY_SETUP_C_REPOSITORY to a reviewed Git source containing that commit.\n' "$revision" >&2
  exit 1
fi
[[ $(git --git-dir="$objects" rev-parse --verify 'FETCH_HEAD^{commit}') == "$revision" ]] || {
  printf 'Fetched setup-c commit does not match %s.\n' "$revision" >&2
  exit 1
}
git --git-dir="$objects" archive "$revision" | tar -xf - -C "$sdk"
(cd "$sdk" && npm ci --ignore-scripts --no-audit --no-fund)

# In curl | sh, stdin carries the script, not keyboard input.
if [[ -t 1 && ! -t 0 ]] && ( : </dev/tty ) 2>/dev/null; then
  node "$root/setup.mjs" "$sdk" "$@" </dev/tty
else
  node "$root/setup.mjs" "$sdk" "$@"
fi
