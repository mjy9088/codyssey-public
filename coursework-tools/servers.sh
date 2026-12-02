set -eu

checkout_id() {
  # Namespace Compose projects by the physical checkout, not the course basename.
  if command -v sha256sum >/dev/null 2>&1; then
    pwd -P | sha256sum | cut -c1-20
  else
    pwd -P | shasum -a 256 | cut -c1-20
  fi
}

if [ "$1" = compose ]; then
  action=$2 services=$3 override=$4
  compose() {
    if [ -n "$override" ]; then set -- -f "$override" "$@"; fi
    docker compose --env-file /dev/null -p "$project" -f compose.yaml "$@"
  }
  case $action in
    foreground)
      project=coursework-$(checkout_id)-run-$$
      trap 'compose down --volumes --remove-orphans' EXIT
      trap 'exit 130' INT
      trap 'exit 143' TERM
      compose up --build $services
      ;;
    *)
      project=${COURSEWORK_COMPOSE_PROJECT:?missing server group namespace}
      case $action in
        start) compose up --build --wait --wait-timeout 180 $services ;;
        stop) compose down --volumes --remove-orphans ;;
        running) compose ps --status running --services $services ;;
      esac
      ;;
  esac
  exit
fi

operation=$2 target=$3 groups=$4
contains() { case " $1 " in *" $2 "*) return 0 ;; *) return 1 ;; esac; }
case $operation:$target in
  stop:auto) printf '%s\n' 'stop accepts all or a server group, not auto.' >&2; exit 2 ;;
  *:all|*:auto) ;;
  *)
    case $target in ''|*[!a-z0-9-]*) target_valid=false ;; *) target_valid=true ;; esac
    if [ "$target_valid" = false ] || ! contains "$groups" "$target"; then
      printf 'Unknown server group: %s (available: %s)\n' "$target" "${groups:-none}" >&2
      exit 2
    fi
    ;;
esac
if [ -z "$groups" ]; then printf '%s\n' 'No background server groups.'; exit 0; fi

state=.coursework-state
mkdir -p "$state"
if ! mkdir "$state/lock" 2>/dev/null; then
  printf 'Lifecycle is locked (%s/lock). Remove the lock only if no command is active.\n' "$state" >&2
  exit 1
fi
trap 'rm -f "$state/next"; rmdir "$state/lock"' EXIT
trap 'exit 130' INT
trap 'exit 143' TERM
wanted='' resume=-
if [ -f "$state/history" ]; then
  { IFS= read -r wanted; IFS= read -r resume; } < "$state/history"
fi
save() {
  printf '%s\n%s\n' "$wanted" "$resume" > "$state/next"
  mv "$state/next" "$state/history"
}
project_prefix=coursework-$(checkout_id)
server() {
  COURSEWORK_COMPOSE_PROJECT=$project_prefix-$1 \
    "$COURSEWORK_JUST" --justfile "$COURSEWORK_JUSTFILE" --working-directory "$PWD" "_server-$1" "$2"
}
without() {
  for item in $1; do if [ "$item" != "$2" ]; then printf '%s ' "$item"; fi; done
}
# Only restart auto inspects live state. Start auto replays lifecycle intent, even
# if a previously started service was stopped outside Just or crashed.
case $operation:$target in
  start:auto)
    selected=$wanted
    if [ "$resume" != - ]; then selected=$resume; fi
    ;;
  restart:auto)
    selected=
    for group in $groups; do
      running=$(server "$group" running)
      if [ -n "$running" ]; then selected="$selected $group"; fi
    done
    ;;
  *:all) selected=$groups ;;
  *) selected=$target ;;
esac
before=$wanted
# Preserve the restore set across duplicate or partially failed whole stops.
if [ "$operation:$target" = stop:all ] && [ "$resume" = - ]; then
  resume=$before
  save
fi
for group in $groups; do
  contains "$selected" "$group" || continue
  if [ "$operation" != start ]; then
    server "$group" stop
    wanted=$(without "$wanted" "$group")
    case $operation:$target in stop:all|*:auto) ;; *) resume=- ;; esac
    save
  fi
  if [ "$operation" != stop ]; then
    server "$group" start
    if ! contains "$wanted" "$group"; then wanted="$wanted $group"; fi
    if [ "$target" != auto ]; then resume=-; fi
    save
  fi
done
case $operation:$target in
  start:auto) resume=-; save ;;
  restart:auto) if [ -n "$selected" ]; then resume=-; save; fi ;;
esac
