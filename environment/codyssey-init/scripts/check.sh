#!/bin/sh
set -eu
root=$(CDPATH='' cd -- "$(dirname -- "$0")/.." && pwd -P)
export PYTHONDONTWRITEBYTECODE=1
case ${1:-} in
  '') [ "$#" -eq 0 ] ;;
  --native-python)
    [ "$#" -eq 1 ]
    if [ "$(uname -s)" != Darwin ]; then
      printf '%s\n' '--native-python requires macOS.' >&2
      exit 1
    fi
    bash "$root/tests/gureum-activation-test.sh"
    python3 "$root/tests/installer-recovery-test.py"
    python3 "$root/tests/iterm2-test.py"
    ;;
  *) printf 'Usage: sh scripts/check.sh [--native-python]\n' >&2; exit 2 ;;
esac
bash -n "$root/init.sh"
node --check "$root/setup.mjs"
python3 "$root/tests/preinstalled-tools-test.py"
context=$(mktemp -d)
trap 'rm -rf "$context"' EXIT HUP INT TERM
tar -C "$root" -cf "$context/check.tar" lib/preparation.sh scripts/prepare-macos-vm.sh \
  scripts/check.sh scripts/verify-macos-vm.sh scripts/vm-guest-path.sh tests/vm-guest-test.py
cat > "$context/Dockerfile" <<'EOF'
FROM python:3.13.7-alpine3.22@sha256:9ba6d8cbebf0fb6546ae71f2a1c14f6ffd2fdab83af7fa5669734ef30ad48844
RUN apk add --no-cache 'bash~5' coreutils
ADD check.tar /src/
ENTRYPOINT ["python3", "/src/tests/vm-guest-test.py"]
EOF
image=codyssey-init-check:local
docker build --tag "$image" "$context"
docker run --rm --network none --read-only --cap-drop ALL --security-opt no-new-privileges \
  --tmpfs /tmp:rw,exec,size=64m,mode=1777 "$image"
python3 "$root/tests/vm-orchestration-test.py"
