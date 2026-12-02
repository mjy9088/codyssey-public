#!/bin/sh
set -eu
case ${1-} in test|shell) mode=$1 ;; *) printf 'Usage: %s test|shell\n' "$0" >&2; exit 2 ;; esac
root=$(CDPATH='' cd -- "$(dirname -- "$0")/.." && pwd -P)
stage=$(mktemp -d)
trap 'rm -rf "$stage"' EXIT
trap 'exit 129' HUP
trap 'exit 130' INT
trap 'exit 143' TERM
# Only the explicitly selected AWS test inputs are in the build context.
docker build --iidfile "$stage/image" "$root/verify/aws"
set -- "$(cat "$stage/image")" "$mode"
if [ "$mode" = shell ]; then set -- -i "$@"; fi
if [ -t 0 ] && [ -t 1 ] && [ "$mode" = shell ]; then set -- -t "$@"; fi
rm -rf "$stage"
trap - EXIT HUP INT TERM
exec docker run --rm --init --stop-timeout 60 --network none --cap-drop ALL \
  --security-opt no-new-privileges --read-only --tmpfs /tmp:rw,nosuid,nodev,mode=1777 \
  "$@"
