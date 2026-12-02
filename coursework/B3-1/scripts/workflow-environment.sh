set -eu
operation=$1 environment=$2 profile=$3
case $profile in
  default|aws)
    case $environment in
      auto|docker) exec sh scripts/aws-emulator.sh "$operation" ;;
      *) printf 'The aws profile requires Docker. Use %s docker aws or choose the azure profile.\n' "$operation" >&2; exit 2 ;;
    esac
    ;;
  azure)
    if [ "$environment" = auto ]; then environment=local; fi
    case $operation:$environment in
      shell:local) exec "${SHELL:-/bin/sh}" -i ;;
      shell:docker) exec sh "$COURSEWORK_DEV_TOOLS/shell.sh" ;;
      shell:vm) exec sh "$COURSEWORK_DEV_TOOLS/shell.sh" --vm ;;
      test:local) exec "$COURSEWORK_JUST" --justfile "$COURSEWORK_JUSTFILE" --working-directory "$PWD" _test-local ;;
      test:docker|test:vm) exec sh scripts/verify.sh "$environment" ;;
    esac
    ;;
  *) printf 'Unknown B3-1 profile: %s (available: aws, azure)\n' "$profile" >&2; exit 2 ;;
esac
