set -eu
operation=$1 environment=$2 profile=$3
case $profile in
  aws)
    if [ "$environment" = docker ]; then exec sh scripts/aws-emulator.sh "$operation"; fi
    printf 'The aws profile requires Docker. Use %s docker aws or choose the azure profile.\n' "$operation" >&2
    exit 2
    ;;
  *) printf 'Unknown B3-1 profile: %s (available: azure, aws)\n' "$profile" >&2; exit 2 ;;
esac
