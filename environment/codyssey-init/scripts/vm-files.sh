#!/usr/bin/env bash
# The VM payload is an allowlist: never send local profiles, .env, or host files.
vm_files=(
  init.sh setup.mjs enable-korean.swift lib/preparation.sh mise.vm.toml
  scripts/vm-tart.sh scripts/vm-fusion.sh scripts/vm-aqua-exec.py scripts/vm-guest-path.sh
  scripts/prepare-macos-vm.sh scripts/verify-macos-vm.sh scripts/install-preinstalled-apps.sh
  scripts/check-preinstalled-apps.py scripts/install-orbstack.sh scripts/install-gureum.sh
  scripts/install-iterm2.sh scripts/configure-iterm2.sh scripts/vm-progress.sh
  tests/preinstalled-tools-test.py
  scripts/intel-macos-vm/run-unattended.sh scripts/intel-macos-vm/guest_credential.py
)
