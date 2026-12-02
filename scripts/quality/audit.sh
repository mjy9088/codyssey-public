#!/bin/sh
set -eu

case $#:${1-} in
  1:npm) lock=package-lock.json ;;
  1:pnpm) lock=pnpm-lock.yaml ;;
  1:uv) lock=uv.lock ;;
  *) printf 'Usage: sh scripts/quality/audit.sh npm|pnpm|uv\n' >&2; exit 2 ;;
esac

root=$(CDPATH='' cd -- "$(dirname -- "$0")/../.." && pwd -P)
cd "$root"
locks=$(git ls-files -- ":(glob)**/$lock")
test -n "$locks" || { printf 'No tracked %s files\n' "$lock" >&2; exit 1; }

status=0
while IFS= read -r path; do
  printf '\nAudit %s\n' "$path"
  if ! (
    cd "$(dirname -- "$path")" || exit
    case $lock in
      package-lock.json) npm audit --package-lock-only ;;
      pnpm-lock.yaml) pnpm audit ;;
      uv.lock)
        UV_PROJECT_ENVIRONMENT=$(mktemp -d) || exit
        export UV_PROJECT_ENVIRONMENT
        trap 'rm -rf "$UV_PROJECT_ENVIRONMENT"' EXIT
        uv sync --locked --no-install-project || exit
        libraries=$(uv run --no-sync python -c 'import sysconfig; print(sysconfig.get_path("purelib"))') || exit
        pip-audit --path "$libraries" ;;
    esac
  ); then
    status=1
  fi
done <<EOF_LOCKS
$locks
EOF_LOCKS
exit "$status"
