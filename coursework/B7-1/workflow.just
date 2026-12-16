run_targets := 'demo'
server_targets := ''
default_profile := 'default'
verifier := 'standard'

# Start Study Desk after starting the local model, or setting B7_AI_URL.
_run-demo:
    uv run --locked uvicorn study_desk.web:create_app --factory

# Check source formatting and exercise the authentication, persistence, and model failure paths.
_test-local:
    uv run --locked ruff format --check .
    uv run --locked ruff check .
    uv run --locked python -m unittest discover -s tests
