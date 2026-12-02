#!/bin/sh
set -eu

root=$(CDPATH='' cd -- "$(dirname -- "$0")/.." && pwd -P)
temporary=$(mktemp -d)
trap 'rm -rf "$temporary"' EXIT
mkdir "$temporary/bin" "$temporary/staging"
cat >"$temporary/bin/docker" <<'EOF'
#!/bin/sh
printf 'docker %s\n' "$*" >>"$CALLS"
case "$*" in
  'compose config --quiet') exit "$CONFIG_STATUS" ;;
  'compose down --volumes --remove-orphans --rmi local') exit "$DOWN_STATUS" ;;
  *) exit 99 ;;
esac
EOF
cat >"$temporary/bin/bash" <<'EOF'
#!/bin/sh
printf 'bash %s\n' "$*" >>"$CALLS"
exit "$LAB_STATUS"
EOF
chmod +x "$temporary/bin/docker" "$temporary/bin/bash"

run_verifier() {
    : >"$temporary/calls"
    status=0
    env PATH="$temporary/bin:$PATH" TMPDIR="$temporary/staging" CALLS="$temporary/calls" \
        CONFIG_STATUS="$1" LAB_STATUS="$2" DOWN_STATUS="$3" \
        sh "$root/scripts/verify.sh" docker || status=$?
    test "$status" -eq "$4" || { printf 'Expected status %s, got %s\n' "$4" "$status" >&2; exit 1; }
    test -z "$(ls -A "$temporary/staging")"
    if [ "$1" -eq 0 ]; then
        test "$(cat "$temporary/calls")" = 'docker compose config --quiet
bash lab.bash run
docker compose down --volumes --remove-orphans --rmi local'
    else
        test "$(cat "$temporary/calls")" = 'docker compose config --quiet'
    fi
}

run_verifier 0 0 0 0
run_verifier 0 37 0 37
run_verifier 0 37 1 37
run_verifier 0 0 1 1
run_verifier 23 0 0 23
printf '%s\n' 'E1-1 verifier lifecycle checks passed.'
