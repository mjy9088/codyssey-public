run_targets := 'demo'
server_targets := ''
minimum_environment := if os() == 'linux' { 'local' } else { 'docker' }
verifier := 'docker-only'

# Exercise file operations and Unix permissions without Docker.
_run-demo:
    bash scripts/10-cli-and-permissions.bash

# Check shell syntax and lab dispatch without a Docker daemon.
_test-local: _run-demo
    for script in lab.bash scripts/*.bash; do bash -n "$script" || exit; done
    sh -n scripts/verify.sh
    sh tests/lab-cli-test.sh
