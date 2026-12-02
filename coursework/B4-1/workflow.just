run_targets := 'demo'
server_targets := ''
minimum_environment := if os() == 'linux' { 'local' } else { 'docker' }
verifier := 'synthetic'

# Monitor and report on a synthetic process; Linux only, never the supplied target.
_run-demo: _test-local

# Exercise the Linux monitoring fixture, thresholds, rotation, and report parser.
_test-local:
    bash tests/run.sh
