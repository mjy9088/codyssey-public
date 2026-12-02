run_targets := 'cli analyze demo'
server_targets := ''
minimum_environment := 'local'
verifier := 'docker-only'

# Start the interactive mode selector.
_run-cli:
    python3 -B main.py

# Analyze the bundled JSON data without interactive input.
_run-analyze:
    printf '2\n' | python3 -B main.py

# Run the standard-library unit test suite.
_test-local:
    python3 -B -m unittest discover -s tests -v

# Feed the assignment's 3x3 Cross/X example to manual mode.
_run-demo:
    printf '1\n0 1 0\n1 1 1\n0 1 0\n1 0 1\n0 1 0\n1 0 1\n1 0 1\n0 1 0\n1 0 1\n' | python3 -B main.py
