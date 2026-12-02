run_targets := 'demo'
server_targets := ''
minimum_environment := 'local'
verifier := 'standard'

# Simulate Git conflicts, amend, reset, revert and stash in a disposable repository.
_run-demo:
    bash verify/check.sh

# Check the simulation, utility tests and documented collaboration contracts.
_test-local: _run-demo
    sh verify/test-source-contract.sh .
