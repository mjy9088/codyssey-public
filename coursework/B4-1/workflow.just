run_targets := 'demo'
server_targets := ''
default_profile := 'default'
verifier := 'synthetic'

# Monitor and report on a synthetic process; Linux only, never the supplied target.
_run-demo: _test-local

# Exercise the Linux monitoring fixture, thresholds, rotation, and report parser.
_test-local:
    bash tests/run.sh
