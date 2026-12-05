# Codyssey classroom workstation

Run `sh init.sh` from the root of a reviewed checkout. The checklist starts empty. Use Space to select tasks and Enter to apply them. `classroom-input` selects the preinstalled Gureum Hangul 2-set input source. Choose **Allow** if macOS asks. It does not install Gureum. Select `mac-shortcuts` as well if you want Control-Space for input switching.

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

### Opt in to host SSH from the tailnet

Select **Enable host SSH on the tailnet** in the checklist, or run `sh init.sh --run tailnet-ssh` from the host's local console. This enables persistent Tailscale SSH on the **host**, not in the Docker Tailnet container. It requires an already connected native Tailscale daemon on Linux or the open-source `tailscale` + `tailscaled` variant on macOS; the macOS Standalone and App Store apps cannot host Tailscale SSH. `tailscale` must be on `PATH`, and the caller must already be allowed to change the daemon's settings. Setup does not invoke `sudo` or log in for you.

Before enabling, make sure the host allows inbound Tailnet traffic (`shields-up` is off). Review the tailnet's network and SSH access rules: allow TCP port 22 and SSH only from the intended peers or identities to a specific non-root local account. Existing rules, including default SSH rules, govern access. Setup does not change those rules, `shields-up`, or OpenSSH settings and does not add a LAN or public SSH listener. Tailscale SSH takes over port 22 on the host's Tailscale IP; enabling it may interrupt an existing SSH connection to that address.

From an authorized peer, use `ssh -T localuser@TAILNET_HOST 'uname -n'` for a command result, or `ssh -T localuser@TAILNET_HOST 'cat'` for streaming stdin and stdout. `TAILNET_HOST` is the host's MagicDNS name or Tailscale IP. See the [two-node verification](docs/verification.md#two-node-tailnet-ssh-check) for stderr, exit status, and access rejection. To disable the feature, run `tailscale set --ssh=false` from the host's local console as a permitted Tailscale operator. Not selecting the task does not change an existing setting.

## Verification

- [Gureum activation and troubleshooting](docs/workstation.md)
- [Local checks and macOS verification](docs/verification.md)
- [Intel macOS verification with Fusion](docs/intel-macos-vm.md)
