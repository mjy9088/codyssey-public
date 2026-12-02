run_targets := 'demo'
server_targets := 'demo'
minimum_environment := 'local'
verifier := 'standard'

# Run the interactive planner and its emulators in the foreground.
_run-demo: (_server-demo 'foreground')

# Check types, unit behavior, browser flows, and the owner-isolation policy.
_test-local:
    npm run check
    npm test
    node scripts/verify-native.mjs

# Start and stop the planner and its emulators as one group.
_server-demo action: (_compose action 'web firebase' 'compose.preview.yaml')
