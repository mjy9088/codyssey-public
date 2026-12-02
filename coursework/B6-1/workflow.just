run_targets := 'demo'
server_targets := ''
minimum_environment := 'local'
verifier := 'standard'

# Run and display all 17 SQLite queries against a disposable database.
_run-demo:
    #!/bin/sh
    set -eu
    scratch=$(mktemp -d)
    trap 'rm -rf "$scratch"' EXIT
    sh scripts/render-results.sh "$scratch/library.db"

# Check the schema, seed, query contract and golden results.
_test-local:
    sh scripts/check.sh
