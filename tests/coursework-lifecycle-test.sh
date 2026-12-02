#!/bin/sh
set -eu
root=$(CDPATH='' cd -- "$(dirname -- "$0")/.." && pwd -P)
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
cd "$tmp"
export COURSEWORK_JUST="$tmp/server" COURSEWORK_JUSTFILE=fixture
cat > server <<'EOF'
#!/bin/sh
set -eu
group=${5#_server-}
case $6 in
  start) [ "${FAIL_START-}" != "$group" ] || exit 7; touch "$group.up" ;;
  stop) [ "${FAIL_STOP-}" != "$group" ] || exit 7; rm -f "$group.up" ;;
  running) if [ -f "$group.up" ]; then printf '%s\n' "$group"; fi; exit 0 ;;
  *) exit 2 ;;
esac
printf '%s %s\n' "$6" "$group" >> calls
EOF
chmod +x server
lifecycle() { sh "$root/coursework-tools/servers.sh" lifecycle "$@" 'demo dev'; }
lifecycle start auto
test ! -e calls
lifecycle start demo
lifecycle stop all
lifecycle stop all
lifecycle start auto
test -f demo.up && test ! -e dev.up
# Outside changes affect restart auto, not start auto's intended set.
rm demo.up
touch dev.up
: > calls
lifecycle restart auto
printf 'stop dev\nstart dev\n' | cmp - calls
rm dev.up
: > calls
lifecycle start auto
printf 'start demo\nstart dev\n' | cmp - calls
lifecycle stop dev
lifecycle stop all
if FAIL_START=demo lifecycle start auto; then exit 1; fi
: > calls
lifecycle start auto
printf 'start demo\n' | cmp - calls
lifecycle start dev
if FAIL_STOP=dev lifecycle stop all; then exit 1; fi
test ! -e demo.up
test -f dev.up
lifecycle stop all
lifecycle start auto
test -f demo.up
test -f dev.up
if lifecycle stop auto || lifecycle start 'demo dev'; then exit 1; fi
printf '%s\n' 'Coursework lifecycle history checks passed.'
