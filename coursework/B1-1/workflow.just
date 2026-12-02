run_targets := 'demo'
server_targets := 'demo'
minimum_environment := 'local'
verifier := 'standard'

# Serve only the public portfolio files at http://127.0.0.1:8000.
_run-demo:
    python scripts/serve-native.py

# Run static checks, contracts, and the local Chromium suite.
_test-local:
    VERIFY_MODE=native npm test

_server-demo action: (_compose action 'web' 'compose.preview.yaml')
