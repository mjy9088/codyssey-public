set -eu

just_recipe() {
  exec "$COURSEWORK_JUST" --justfile "$COURSEWORK_JUSTFILE" --working-directory "$PWD" -- "$@"
}

usage_error() { printf '%s\n' "$*" >&2; exit 2; }
case $1 in
  list)
    "$COURSEWORK_JUST" --justfile "$COURSEWORK_JUSTFILE" --working-directory "$PWD" --list
    printf '\nRun targets (first is the default): %s\nServer groups: %s\n' "$2" "${3:-none}"
    ;;
  run)
    targets=$2
    target=${3:-${targets%% *}}
    shift 2
    if [ "$#" -gt 0 ]; then shift; fi
    for option in $targets; do
      if [ "$target" = "$option" ]; then just_recipe "_run-$target" "$@"; fi
    done
    usage_error "Unknown run target: $target (available: $targets)"
    ;;
  environment)
    operation=$2 environment=$3 profile=$4 minimum=$5 verifier=$6
    case $environment in
      auto|local|docker|vm) ;;
      *) usage_error "Unknown environment: $environment (use auto, local, docker, or vm)" ;;
    esac
    if [ -f scripts/workflow-environment.sh ]; then
      exec sh scripts/workflow-environment.sh "$operation" "$environment" "$profile"
    fi
    if [ "$environment" = auto ]; then environment=$minimum; fi
    [ "$profile" = default ] || usage_error "Unknown profile: $profile (available: default)"
    case $operation:$environment in
      shell:local) exec "${SHELL:-/bin/sh}" -i ;;
      shell:docker) exec sh "$COURSEWORK_DEV_TOOLS/shell.sh" ;;
      shell:vm) exec sh "$COURSEWORK_DEV_TOOLS/shell.sh" --vm ;;
      test:local) just_recipe _test-local ;;
      test:vm)
        if [ "$verifier" = docker-only ]; then
          exec sh "$COURSEWORK_DEV_TOOLS/shell.sh" --vm-test
        fi
        if [ "$verifier" = synthetic ]; then environment=synthetic-vm; fi
        exec sh scripts/verify.sh "$environment"
        ;;
      test:docker)
        if [ "$verifier" = synthetic ]; then environment=synthetic-docker; fi
        exec sh scripts/verify.sh "$environment"
        ;;
    esac
    ;;
esac
