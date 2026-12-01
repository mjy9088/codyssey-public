# Codyssey classroom workstation

Run `sh init.sh` from the root of a reviewed checkout. The checklist starts empty. Use Space to select tasks and Enter to apply them. The only Codyssey task is `classroom-input`, which selects the preinstalled Gureum Hangul 2-set input source. Choose **Allow** if macOS asks. It does not install Gureum. Select `mac-shortcuts` as well if you want Control-Space for input switching.

## Requirements

Git, Node.js 22+ with npm, and access to the pinned setup-c source and npm packages are required. For Gureum activation, use the logged-in macOS desktop user with Swift tools available. No administrator privileges are needed; setup-c shows administrator-only tasks as skipped, including native Tailscale installation. Docker Tailnet is a separate setup-c task and needs a running Linux Docker engine with Compose.

The installer fetches exactly setup-c `3ade836f988e81cb41a2f40bb1f68c203ed18e9f`, verifies the Git commit, and installs its lockfile dependencies without lifecycle scripts in temporary storage. It never falls back to setup-c `main`. The default source is `https://github.com/ai-slops/setup-c.git`. If it does not serve the pin, point `CODYSSEY_SETUP_C_REPOSITORY` at a classroom-provided Git mirror or local repository containing the exact commit. Do not include credentials in the URL.

```sh
CODYSSEY_SETUP_C_REPOSITORY=/path/to/reviewed/setup-c.git sh init.sh --list
sh init.sh --run classroom-input --run mac-shortcuts
```

Without a terminal, use `--list` to preview or one or more `--run ID` flags to apply. A skipped task is not a failure. An attempted task that fails returns a nonzero exit status after independent tasks have run.

To run the public Codyssey entry point without a checkout, pass options with `sh -s --`:

```sh
curl -fsSL https://raw.githubusercontent.com/mjy9088/codyssey-public/main/init.sh | sh -s -- --list
```

## Personal settings and Tailnet

There is no built-in `j` command or Dock launcher. Keep shortcuts in setup-c's personal `~/.config/setup-c/local.zsh` or in a reviewed personal profile. A GitHub profile is a version 1 `setup-c.json`: a GitHub ID means `ID/setup-c` on `main`, while `github:OWNER/REPO@REF` selects a repository and ref. Preview the command arguments and prefer a full commit for remote profiles.

```sh
sh init.sh octocat --list
sh init.sh github:OWNER/REPO@FULL_COMMIT
sh init.sh --profile /path/to/profile.json --list
```

Profiles can run commands as your user. Interactive runs require confirmation before applying remote profile commands; unattended runs require explicit selections and `--trust-profile`.

For Tailnet login, SOCKS5 browser usage, and additional Tailnet instances, use the `tailnet up|login|browser|down` commands in the pinned setup-c checkout. Its userspace SOCKS proxy is not a system-wide VPN and does not replace the old GOST dashboard or Chrome extension. Existing Codyssey services and user shortcuts are not migrated, stopped, or removed automatically.

## Verification

- [Gureum activation and troubleshooting](docs/workstation.md)
- [Local checks and macOS verification](docs/verification.md)
- [Intel macOS verification with Fusion](docs/intel-macos-vm.md)
