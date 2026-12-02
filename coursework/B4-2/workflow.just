run_targets := 'demo'
server_targets := ''
minimum_environment := if os() == 'linux' { 'local' } else { 'docker' }
verifier := 'synthetic'

# Observe bounded synthetic memory, CPU, and thread scenarios; Linux only.
_run-demo: _test-local

# Compile into a temporary directory and exercise the synthetic resource lab.
_test-local:
    #!/bin/sh
    set -eu
    test "$(uname -s)" = Linux || { echo 'Requires Linux /proc and procps.' >&2; exit 1; }
    build=$(mktemp -d)
    trap 'rm -rf "$build"' EXIT
    cc -std=c11 -O2 -Wall -Wextra -Werror -pthread fixture/resource-fixture.c -o "$build/resource-fixture"
    LAB_RESOURCE_FIXTURE="$build/resource-fixture" LAB_OUTPUT_DIR="$PWD/artifacts/native" sh tests/run.sh
