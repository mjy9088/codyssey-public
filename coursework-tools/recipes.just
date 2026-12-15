export PLAYWRIGHT_BROWSERS_PATH := env_var_or_default('PLAYWRIGHT_BROWSERS_PATH', '0')
export COURSEWORK_JUST := just_executable()
export COURSEWORK_JUSTFILE := justfile()
export COURSEWORK_DEV_TOOLS := env_var_or_default('COURSEWORK_DEV_TOOLS', '.coursework-dev')
workflow := quote(COURSEWORK_DEV_TOOLS + '/workflow.sh')
servers := quote(COURSEWORK_DEV_TOOLS + '/servers.sh')

# List the available coursework workflows.
[default]
default:
    @sh {{workflow}} list {{quote(run_targets)}} {{quote(server_targets)}} {{quote(default_profile)}}

# Install locked dependencies after the runtime tools are available.
bootstrap:
    #!/bin/sh
    set -eu
    if [ -f uv.lock ]; then uv sync --locked; fi
    if [ -f package-lock.json ]; then npm ci --ignore-scripts --no-audit --no-fund; fi
    if [ -f ops/firebase/package-lock.json ]; then
      npm --prefix ops/firebase ci --ignore-scripts --no-audit --no-fund
      home=$(mktemp -d)
      trap 'rm -rf "$home"' EXIT
      mkdir -p artifacts/native-emulator-cache
      env -i PATH="$PATH" HOME="$home" FIREBASE_CLI_DISABLE_UPDATE_CHECK=true \
        FIREBASE_CLI_DISABLE_USAGE_STATS=true FIREBASE_EMULATORS_PATH="$PWD/artifacts/native-emulator-cache" \
        node ops/firebase/node_modules/firebase-tools/lib/bin/firebase.js setup:emulators:firestore
    fi
    if [ -f pnpm-lock.yaml ]; then pnpm install --frozen-lockfile; fi
    case $(cat package.json 2>/dev/null || :) in
      *'"@playwright/test"'*)
        if [ -f pnpm-lock.yaml ]; then pnpm exec playwright install chromium
        else npx --no-install playwright install chromium; fi ;;
    esac
    if [ -f infrastructure/deployment/.terraform.lock.hcl ]; then sh scripts/terraform-local.sh init; fi

# Install Chromium's system libraries (Debian/Ubuntu; requires root or sudo).
_browser-deps:
    #!/bin/sh
    set -eu
    case $(cat package.json 2>/dev/null || :) in
      *'"@playwright/test"'*)
        if [ -f pnpm-lock.yaml ]; then pnpm exec playwright install-deps chromium
        else npx --no-install playwright install-deps chromium; fi ;;
    esac

_python-check:
    uv run --locked ruff format --check .
    uv run --locked ruff check .
    uv run --locked basedpyright
    uv run --locked python -m pytest

# Start background servers (default: auto; see `just` for groups).
start target='auto':
    @sh {{servers}} lifecycle start {{quote(target)}} {{quote(server_targets)}}

# Stop background servers and remove their disposable data (default: all).
stop target='all':
    @sh {{servers}} lifecycle stop {{quote(target)}} {{quote(server_targets)}}

# Recreate background servers (default: auto, only currently running groups).
restart target='auto':
    @sh {{servers}} lifecycle restart {{quote(target)}} {{quote(server_targets)}}

# Run an application or example in the foreground (all runs targets in order).
[positional-arguments]
run target='' *args:
    @sh {{workflow}} run {{quote(run_targets)}} "$@"

# Open a shell in the selected environment, without running checks.
shell environment='local' profile=default_profile:
    @sh {{workflow}} environment shell {{quote(environment)}} {{quote(profile)}} {{quote(default_profile)}} {{quote(verifier)}}

# Run verification in local (default), docker, or vm without opening a shell.
test environment='local' profile=default_profile:
    @sh {{workflow}} environment test {{quote(environment)}} {{quote(profile)}} {{quote(default_profile)}} {{quote(verifier)}}

_compose action services override:
    @sh {{servers}} compose {{quote(action)}} {{quote(services)}} {{quote(override)}}
