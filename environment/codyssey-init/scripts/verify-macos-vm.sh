#!/usr/bin/env bash
set -euo pipefail

if [[ ${1:-} == --help ]]; then
  printf 'Usage: bash scripts/verify-macos-vm.sh --disposable [--workstation | --input-desktop]\n--workstation runs the live setup-c workstation tasks and Gureum activation.\n--input-desktop exercises Hangul typing and Control-Space.\nThe default exercises the setup-c Docker Tailnet task without logging in.\n'
  exit 0
fi
[[ ${1:-} == --disposable && ( $# == 1 ||
  ( $# == 2 && ( $2 == --workstation || $2 == --input-desktop || $2 == --input-from-console ) ) ) ]] || { printf 'Use --disposable: this changes the VM user shell and preferences.\n' >&2; exit 1; }
[[ $(uname -s) == Darwin ]] || { printf 'This verifier requires macOS.\n' >&2; exit 1; }
[[ $(id -u) != 0 ]] || { printf 'Run as the VM desktop user, not root.\n' >&2; exit 1; }
root=$(CDPATH='' cd -- "$(dirname -- "$0")/.." && pwd -P)
. "$root/scripts/vm-guest-path.sh"
if [[ ${2:-} == --workstation ]]; then
  cd "$root"
  vm_guest_python_ready || { printf 'Python 3.10+ required.\n' >&2; exit 1; }
  . "$root/scripts/vm-progress.sh"
  if [[ ${CODYSSEY_FUSION_TEST_TYPING:-0} == 1 ]]; then
    vm_progress "Checking the preinstalled workstation apps" python3 scripts/check-preinstalled-apps.py --workstation
  fi
  vm_progress 'Running classroom and setup-c tasks' bash init.sh --run classroom-input --run mise --run zsh \
    --run iterm2 --run iterm2-keys --run mac-text --run mac-dock --run mac-shortcuts
  [[ $(/usr/bin/swift enable-korean.swift --current-source) == org.youknowone.inputmethod.Gureum.han2 ]]
  if [[ ${CODYSSEY_FUSION_TEST_TYPING:-0} == 1 ]]; then
    (
      work=$(mktemp -d "$root/.input-desktop.XXXXXX")
      transcript_pid=
      trap '
        if [[ -n $transcript_pid ]]; then
          kill "$transcript_pid" 2>/dev/null || :
          wait "$transcript_pid" 2>/dev/null || :
        fi
        rm -rf -- "$work"
      ' EXIT
      mkfifo "$work/transcript"
      /bin/cat "$work/transcript" &
      transcript_pid=$!
      cat > "$work/Verify Input.command" <<'COMMAND'
#!/bin/bash
cd "$(dirname "$0")" || exit 1
umask 077
clear
/usr/bin/script -qF transcript /bin/bash ../scripts/verify-macos-vm.sh --disposable --input-from-console
result=$?
printf '%s\n' "$result" > status.tmp && mv status.tmp status
COMMAND
      chmod 700 "$work/Verify Input.command"
      printf 'Checking actual Hangul and Latin typing through the Fusion console.\n'
      /usr/bin/open -a Terminal "$work/Verify Input.command"
      deadline=$((SECONDS + 420))
      while [[ ! -f $work/status && $SECONDS -lt $deadline ]]; do sleep 2; done
      [[ -f $work/status ]] || { printf 'Timed out waiting for the Terminal typing check.\n' >&2; exit 1; }
      wait "$transcript_pid"
      transcript_pid=
      [[ $(cat "$work/status") == 0 ]]
    )
  else
    printf 'To verify typing in the guest Terminal, run: bash %q --disposable --input-desktop\n' "$0"
  fi
  printf 'PASS: setup-c workstation tasks and live Gureum activation.\n'
  exit 0
fi
if [[ ${2:-} == --input-desktop || ${2:-} == --input-from-console ]]; then
  [[ -t 0 && -t 1 ]] || { printf 'Use Terminal in the disposable VM desktop.\n' >&2; exit 1; }
  helper="$root/enable-korean.swift"
  hangul=org.youknowone.inputmethod.Gureum.han2
  input_mode=$2
  vm_guest_desktop_prompt() {
    if [[ $input_mode == --input-from-console ]]; then
      local foreground
      foreground=$(/usr/bin/osascript -l JavaScript -e '
        ObjC.import("AppKit");
        ObjC.unwrap($.NSWorkspace.sharedWorkspace.frontmostApplication.bundleIdentifier);
      ')
      [[ $foreground == com.apple.Terminal ]] || {
        printf 'Terminal lost focus during the typing check.\n' >&2
        exit 1
      }
      printf '\nCodyssey typing %s\n' "$1"
    fi
  }
  if [[ $2 == --input-desktop ]]; then
    bash "$root/init.sh" --run classroom-input --run mac-shortcuts
  fi
  [[ $(/usr/bin/swift "$helper" --current-source) == "$hangul" ]]
  # The first activation may leave a separate Input Monitoring dialog to dismiss.
  # Space commits the Hangul composition and can also insert a trailing space.
  vm_guest_desktop_prompt A
  printf 'With Gureum selected, type gks, then press Space and Return (expected 한): '
  IFS= read -r -t 120 typed || { printf 'Timed out waiting for desktop input.\n' >&2; exit 1; }
  [[ $typed == 한 || $typed == '한 ' ]] || { printf 'Hangul composition failed.\n' >&2; exit 1; }

  vm_guest_desktop_prompt B
  printf 'Press Control-Space to switch to Latin input.\n'
  /usr/bin/swift "$helper" --wait-for-source is-not "$hangul"
  vm_guest_desktop_prompt C
  printf 'Type abc and press Return: '
  IFS= read -r -t 60 typed || { printf 'Timed out waiting for desktop input.\n' >&2; exit 1; }
  latin=$(/usr/bin/swift "$helper" --current-source)
  [[ $typed == abc && -n $latin && $latin != "$hangul" ]] || {
    printf 'Control-Space did not switch to Latin input.\n' >&2; exit 1;
  }

  vm_guest_desktop_prompt D
  printf 'Press Control-Space again to switch to Hangul.\n'
  /usr/bin/swift "$helper" --wait-for-source is "$hangul"
  vm_guest_desktop_prompt E
  printf 'Type gks, then press Space and Return: '
  IFS= read -r -t 60 typed || { printf 'Timed out waiting for desktop input.\n' >&2; exit 1; }
  [[ ( $typed == 한 || $typed == '한 ' ) && $(/usr/bin/swift "$helper" --current-source) == "$hangul" ]] || {
    printf 'Control-Space did not switch back to Gureum Hangul.\n' >&2; exit 1;
  }
  printf 'PASS: Gureum activation, Hangul composition and Control-Space switching in both directions.\n'
  exit 0
fi
vm_guest_python_ready || { printf 'Python 3.10+ required.\n' >&2; exit 1; }
[[ -z ${DOCKER_HOST:-} ]] || { printf 'DOCKER_HOST overrides are not allowed for VM verification.\n' >&2; exit 1; }
docker_context=${DOCKER_CONTEXT:-}
[[ -n $docker_context ]] || docker_context=$(docker context show)
docker_endpoint=$(docker context inspect "$docker_context" --format '{{ (index .Endpoints "docker").Host }}')
case $docker_endpoint in
  unix:///*) ;;
  *) printf 'Docker context %s is not a local absolute Unix socket.\n' "$docker_context" >&2; exit 1 ;;
esac
export DOCKER_CONTEXT=$docker_context
unset DOCKER_HOST DOCKER_TLS_VERIFY DOCKER_CERT_PATH
unset COMPOSE_FILE COMPOSE_ENV_FILES COMPOSE_PROFILES COMPOSE_PROJECT_NAME
docker info >/dev/null
docker compose version >/dev/null

# The pinned setup-c default task owns this project. Refuse pre-existing data.
project=setup-c-tailnet-default
label="label=com.docker.compose.project=$project"
containers=$(docker ps -aq --filter "$label")
volumes=$(docker volume ls -q --filter "$label")
if [[ -n $containers || -n $volumes ]] || nc -z 127.0.0.1 1055 2>/dev/null; then
  printf 'Existing default setup-c Tailnet project or occupied SOCKS port; use a clean disposable guest.\n' >&2
  exit 1
fi
# Only the project/service/volume names matter for exec and down, not its runtime config.
compose() {
  printf '%s\n' '{"services":{"tailscale":{"image":"tailscale/tailscale"}},"volumes":{"state":{}}}' |
    docker compose -p "$project" -f - "$@"
}
finish() {
  local result=$?
  trap - EXIT
  if ! compose down --volumes; then
    printf 'Failed to remove disposable setup-c Tailnet project %s.\n' "$project" >&2
    if (( result == 0 )); then result=1; fi
  fi
  if (( result == 0 )); then printf 'PASS: setup-c Docker Tailnet startup and cleanup without authentication.\n'; fi
  exit "$result"
}
trap finish EXIT
trap 'exit 130' INT
trap 'exit 143' TERM
bash "$root/init.sh" --run tailnet-up-default
for (( attempt=0; attempt<60; attempt++ )); do
  if state=$(compose exec -T tailscale tailscale status --json 2>/dev/null) &&
    printf '%s' "$state" | python3 -c 'import json,sys; sys.exit(json.load(sys.stdin)["BackendState"] != "NeedsLogin")'; then
    exit 0
  fi
  sleep 1
done
printf 'Expected unauthenticated Tailscale NeedsLogin state.\n' >&2
exit 1
