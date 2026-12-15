set -efu

just_recipe() {
  exec "$COURSEWORK_JUST" --justfile "$COURSEWORK_JUSTFILE" --working-directory "$PWD" -- "$@"
}

usage_error() { printf '%s\n' "$*" >&2; exit 2; }
case $1 in
  list)
    "$COURSEWORK_JUST" --justfile "$COURSEWORK_JUSTFILE" --working-directory "$PWD" --list
    printf '\nRun targets: %s (default: %s; or all)\nServer groups: %s\nDefault shell/test profile: %s\n' \
      "$2" "${2%% *}" "${3:-none}" "$4"
    ;;
  run)
    targets=$2
    target=${3:-${targets%% *}}
    shift 2
    if [ "$#" -gt 0 ]; then shift; fi
    if [ "$target" = all ]; then
      [ "$#" -eq 0 ] || usage_error 'Pass application arguments to a single run target, not all.'
      for option in $targets; do (just_recipe "_run-$option"); done
      exit
    fi
    for option in $targets; do
      if [ "$target" = "$option" ]; then just_recipe "_run-$target" "$@"; fi
    done
    usage_error "Unknown run target: $target (available: $targets)"
    ;;
  environment)
    operation=$2 environment=$3 profile=$4 default_profile=$5 verifier=$6
    case $environment in
      local|docker|vm) ;;
      *) usage_error "Unknown environment: $environment (use local, docker, or vm)" ;;
    esac
    if [ "$profile" != "$default_profile" ]; then
      if [ -f scripts/workflow-environment.sh ]; then
        exec sh scripts/workflow-environment.sh "$operation" "$environment" "$profile"
      fi
      usage_error "Unknown profile: $profile (available: $default_profile)"
    fi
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
