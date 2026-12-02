set -eu
if [ -n "${COURSEWORK_PROJECT-}" ]; then
  tools=$(CDPATH='' cd -- "$(dirname -- "$0")" && pwd -P)
  exec sh "$tools/../scripts/coursework.sh" shell "$COURSEWORK_PROJECT" "$@"
fi
cd "$(CDPATH='' cd -- "$(dirname -- "$0")/.." && pwd -P)"
web=false vm=false vm_action=shell
case ${1-} in
  --web) web=true; shift ;;
  --vm) vm=true; shift ;;
  --vm-test) vm=true; vm_action='test'; shift ;;
esac
case ${1-} in
  --) shift ;;
  -h|--help) printf '%s\n' 'Usage: sh .coursework-dev/shell.sh [--web|--vm|--vm-test] [-- COMMAND ...]'; exit 0 ;;
  '') ;;
  *) printf 'Expected -- before the command.\n' >&2; exit 2 ;;
esac
stage=$(mktemp -d)
trap 'rm -rf "$stage"' EXIT
trap 'exit 130' INT
trap 'exit 143' TERM
if [ "$vm" = true ] && [ "$#" -ne 0 ]; then
  printf '%s\n' 'VM mode opens its own console or runs its own test; no command arguments allowed.' >&2
  exit 2
fi
if [ "$vm" = true ]; then
  docker build --target vm --iidfile "$stage/image" --file .coursework-dev/Dockerfile .
  set -- --network none "$(cat "$stage/image")" "$vm_action"
else
  docker build --target shell --iidfile "$stage/image" --file .coursework-dev/Dockerfile .
  set -- "$(cat "$stage/image")" "$@"
fi
rm -rf "$stage"
trap - EXIT INT TERM
if [ "$web" = true ]; then set -- -p 127.0.0.1:8000:8000 "$@"; fi
if [ "$vm_action" != test ]; then
  set -- -i "$@"
  if [ -t 0 ] && [ -t 1 ]; then set -- -t "$@"; fi
fi
exec docker run --rm --init --cap-drop ALL --security-opt no-new-privileges --shm-size 1g "$@"
