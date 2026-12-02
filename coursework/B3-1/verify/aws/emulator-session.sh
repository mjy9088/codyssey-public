#!/bin/sh
set -eu
umask 077
HOME=$(mktemp -d)
export HOME
export AWS_ENDPOINT_URL=https://127.0.0.1:9297 AWS_DEFAULT_REGION=us-east-1
export AWS_EC2_METADATA_DISABLED=true AWS_DISABLE_HOST_PREFIX_INJECTION=true
export AWS_MAX_ATTEMPTS=1 AWS_PAGER='' AWS_CLI_AUTO_PROMPT=off
export AWS_SHARED_CREDENTIALS_FILE="$HOME/.aws/emulator/9297/emulator_credentials"
export AWS_CA_BUNDLE="$HOME/.aws/emulator/9297/ca.pem" AWS_CONFIG_FILE=/dev/null
aws-emulator --telemetry off >/dev/null 2>&1 &
emulator=$!
cleanup() { kill "$emulator" 2>/dev/null || :; wait "$emulator" 2>/dev/null || :; rm -rf "$HOME"; }
trap cleanup EXIT
trap 'exit 129' HUP
trap 'exit 130' INT
trap 'exit 143' TERM
attempts=0
until [ -f "$AWS_SHARED_CREDENTIALS_FILE" ] &&
    [ "$(curl -fsS --max-time 1 --cacert "$AWS_CA_BUNDLE" "$AWS_ENDPOINT_URL/__admin/health" 2>/dev/null)" = ok ]; do
  attempts=$((attempts + 1))
  if [ "$attempts" -ge 30 ] || ! kill -0 "$emulator" 2>/dev/null; then
    printf '%s\n' 'AWS Emulator did not become ready.' >&2
    exit 1
  fi
  sleep 1
done
exec 3<&0
network-lab "$1" <&3 3<&- &
exec 3<&-
lab=$!
# Forward host/container termination and keep the emulator alive for API cleanup.
trap 'kill -TERM "$lab" 2>/dev/null || :; wait "$lab" || :; exit 143' HUP TERM
trap 'kill -INT "$lab" 2>/dev/null || :; wait "$lab" || :; exit 130' INT
wait "$lab"
