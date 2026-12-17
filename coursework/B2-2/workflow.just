set unstable

run_targets := 'demo'
server_targets := ''
default_profile := 'default'
verifier := 'standard'

# Simulate Git conflicts, amend, reset, revert and stash in a disposable repository.
_run-demo:
    bash verify/check.sh

# Check the simulation, utility tests and documented collaboration contracts.
_test-local: _run-demo
    sh verify/test-source-contract.sh .

# Start or join a real-team submission; see SUBMISSION.md.
[positional-arguments]
[script("node")]
submit *args:
    const { pathToFileURL } = require('node:url');
    import(pathToFileURL('scripts/submission.mjs').href);
