<!-- akb-spec:format:v1 -->

# Repository tooling and environment automation

Unreviewed expansion of the repository, setup, Tailnet and macOS VM draft. Existing claims remain in [repository](repository.md), [setup](setup.md), [tailnet](tailnet.md) and [VMs](macos-vms.md). See the [scoped inventory](review-inventory-env.md) for evidence and unresolved questions. A polling count is not a wall-clock guarantee unless the underlying operation is also bounded.

These blocks preserve the contracts proposed for the [historical source baseline](coverage-env.md). The former in-tree installer, setup SDK, Tailnet service and tunnel UI were replaced on `main` by the setup-c integration. The corresponding blocks are retained for review, not claimed as current behavior or a request to restore those implementations. See the [current installer documentation](../environment/codyssey-init/README.md).

## Repository commands and CI

<!-- akb-spec:v1:env-root-init-args -->
The root bootstrap accepts no positional arguments; `-h` or `--help` alone prints usage and exits 0 without invoking the installer. Other inputs exit 2 before installer discovery or download.
<!-- /akb-spec:v1:env-root-init-args -->

<!-- akb-spec:v1:env-root-recipes -->
Root `just` lists recipes. `just materialize COURSE` delegates to the shared materializer, and `just submit COURSE` delegates to the publisher in `--prepare` mode; neither recipe requests remote publication.
<!-- /akb-spec:v1:env-root-recipes -->

<!-- akb-spec:v1:env-root-toolchain -->
Root mise configuration selects Node 24.11.1, pnpm 12.10.1, Python 3.13.18, ShellCheck 0.11.0 and uv 0.13.5 and enables automatic creation and sourcing of uv virtual environments. The generated coursework and environment configurations have separate tool selections.
<!-- /akb-spec:v1:env-root-toolchain -->

<!-- akb-spec:v1:env-repo-ignores -->
Repository Git ignore defaults omit local `.env` variants other than `.env.example`, `*.key`, `*.pem`, common dependency and build outputs, and generated per-course development files. The tunnel UI also ignores its test artifacts. Git ignores do not remove already tracked files from an archive.
<!-- /akb-spec:v1:env-repo-ignores -->

<!-- akb-spec:v1:env-root-init-check -->
The root bootstrap verifier builds from a temporary context containing only the root script and its test inputs, then runs the test image without networking, with a read-only root and an executable 16 MiB `/tmp`. It removes the context when it exits.
<!-- /akb-spec:v1:env-root-init-check -->

<!-- akb-spec:v1:env-integrity-archive -->
Default repository verification runs the scanner self-test before scanning a tar archive of present working-tree paths named by the Git index, with an exception for its own runner and image sources when present but untracked. This checks the current contents of those paths, not `HEAD`, and does not scan arbitrary untracked files. `--scan ROOT` inspects the supplied directory; `--scan-archive` unpacks stdin in a temporary directory and removes it on exit.
<!-- /akb-spec:v1:env-integrity-archive -->

<!-- akb-spec:v1:env-integrity-links -->
The integrity scanner checks local inline Markdown link and image targets outside fenced text. It skips symlinked Markdown files, external schemes, protocol-relative references and fragment-only targets; resolves percent-encoded paths with query and fragment removed; and rejects missing or out-of-tree resolved paths. It reports findings in sorted order and returns 1 if there are any.
<!-- /akb-spec:v1:env-integrity-links -->

<!-- akb-spec:v1:env-repo-ci -->
Repository CI runs on pushes to `main`, pull requests and manual dispatch with contents read permission. Runs on the same ref cancel an in-progress run. The Ubuntu job gates on the repository, bootstrap, publication, verifier lifecycle, Docker context and E1 command checks in the workflow, without deploying.
<!-- /akb-spec:v1:env-repo-ci -->

<!-- akb-spec:v1:env-course-profiles -->
The shared coursework command accepts `materialize COURSE` or `shell COURSE`, requiring an alphanumeric first character and only alphanumerics, underscores or hyphens thereafter. It requires a local workflow and one of the 16 explicit toolchain profiles; a missing workflow or unrecognized profile returns 1. On success it prints materialization guidance or delegates to the generated shell.
<!-- /akb-spec:v1:env-course-profiles -->

<!-- akb-spec:v1:env-course-context-rules -->
The materializer rejects tracked names that cannot be represented literally in its Docker ignore patterns, before publishing the generated files. The context permits tracked paths plus generated recipe inputs, then reapplies exclusion rules for environment/key files, Firebase CLI credentials and Terraform state, variables and plans even when their paths were previously allowed.
<!-- /akb-spec:v1:env-course-context-rules -->

<!-- akb-spec:v1:env-course-native -->
Generated `mise run setup` first installs the course's selected tools, then invokes `just install`. The recipe selects dependency installers from present lockfiles: uv locked sync, npm CI with lifecycle scripts disabled, or pnpm frozen install. Absence of one lockfile skips its installer, not the remaining steps; command failure stops the recipe.
<!-- /akb-spec:v1:env-course-native -->

<!-- akb-spec:v1:env-course-recipes -->
Generated `just` recipes import the course's `workflow.just`, dispatch `verify-docker` and `verify-vm` to the course verifier, and use locked uv runs for Python format, lint, type and test checks. The default Playwright browser path is `0` unless supplied by the caller.
<!-- /akb-spec:v1:env-course-recipes -->

<!-- akb-spec:v1:env-course-shell -->
The generated shell builds from the course directory and runs the exact image ID from that build. It forwards arguments after `--` without splitting and enables interactive TTY mode only when both stdin and stdout are terminals. It publishes no host port unless `--web` requests loopback port 8000, and starts an auto-removed container with no host volume or Docker socket mount, dropped capabilities and no new privileges.
<!-- /akb-spec:v1:env-course-shell -->

<!-- akb-spec:v1:env-course-shell-image -->
The development image builds on a digest-pinned Debian mise base, installs the generated locked toolchain and dependencies inside the isolated context, and runs as the `coursework` user under `mise exec`. Without an explicit command its entrypoint opens Bash without user startup files.
<!-- /akb-spec:v1:env-course-shell-image -->

<!-- akb-spec:v1:env-pages-layout -->
The Pages packager defaults to `_site` at the repository root, emits `.nojekyll` and an index with relative links, and adds the B1-2 link only when a B1-2 distribution is staged. It rejects a preexisting output path or invalid B1-2 input before creating the output directory.
<!-- /akb-spec:v1:env-pages-layout -->

<!-- akb-spec:v1:env-pages-job -->
The Pages package job builds B1-2 in remote Firebase and hash-router modes with a repository-prefixed asset base. It uploads the staged artifact only after testing that prefix with Chromium in a network-disabled container. It passes configured Firebase client values to the build, not an administrative credential.
<!-- /akb-spec:v1:env-pages-job -->

<!-- akb-spec:v1:env-pages-deploy -->
Pages runs on manual dispatch and on `main` pushes affecting the B1 projects, workflow or packaging code/tests. The shared `pages` concurrency group cancels a superseded run. Only the deploy job receives Pages write and identity-token permissions, after the package job has succeeded.
<!-- /akb-spec:v1:env-pages-deploy -->

<!-- akb-spec:v1:env-submission-input -->
Submission preparation resolves `--source` as a local commit, defaulting to `HEAD`, and requires `coursework/COURSE` to be a tree in that commit. It validates the course name and target branch before creating a worktree; malformed CLI inputs return 2 and a missing commit or tree returns 1.
<!-- /akb-spec:v1:env-submission-input -->

<!-- akb-spec:v1:env-submission-artifact -->
The standalone submission commit has the selected source commit as its parent. The detached source worktree supplies both course content and, if present, the version of the materializer used for that payload. The output identifies the generated commit and lists its root. The temporary worktree is removed on normal exit and handled signals, including on prepare-only or declined publication.
<!-- /akb-spec:v1:env-submission-artifact -->

<!-- akb-spec:v1:env-skills-source -->
The skill installer accepts no options other than standalone `--help`, requires Node 22+ and absolute canonical `HOME`, and installs the reviewed pstack 0.15.32 selection only after detached `HEAD` matches the full pinned commit. It executes no upstream package tooling or checkout scripts.
<!-- /akb-spec:v1:env-skills-source -->

<!-- akb-spec:v1:env-skills-git -->
The pstack installer runs Git with a private temporary home, no interactive prompting, system or global Git configuration, hooks, templates or credential helpers. The initial fetch is shallow, tagless and from the fixed upstream; failure prevents copying installed skills and the temporary checkout is removed.
<!-- /akb-spec:v1:env-skills-git -->

<!-- akb-spec:v1:env-skills-validation -->
Each selected skill must supply a regular top-level `SKILL.md` with exactly one matching `name` declaration and no nested skill declaration. The copier validates the full selection and regular license before replacing any destination; the 30 selected names and `pstack.LICENSE` are the only managed payload paths.
<!-- /akb-spec:v1:env-skills-validation -->

## Bootstrap and SDK

<!-- akb-spec:v1:env-setup-location -->
The environment installer with a sibling `next-script.zsh` runs in place and rejects `CODYSSEY_INIT_DIR` pointing elsewhere. Without the sibling it downloads the manifest into a staging directory and uses `CODYSSEY_INIT_DIR` or `$HOME/.local/share/codyssey-init` as the release directory.
<!-- /akb-spec:v1:env-setup-location -->

<!-- akb-spec:v1:env-release-ownership -->
A release path may be created if absent or replaced if it is a regular file matching a supported predecessor digest. Byte-identical current files are untouched, existing GOST configuration is preserved, and `.env` is not part of the release manifest. Reject symlinked managed targets or parent components rather than treating them as owned release files.
<!-- /akb-spec:v1:env-release-ownership -->

<!-- akb-spec:v1:env-release-lock -->
Remote release publication holds a nonblocking descriptor lock in the install directory. It checks ownership for the whole manifest before publishing, rechecks entries just before replacement and creates `.codyssey-install-pending` before the first write. A subsequent installer run may finish a partial release; the installed bootstrap and startup continuation must refuse to start services while the pending marker exists.
<!-- /akb-spec:v1:env-release-lock -->

<!-- akb-spec:v1:env-setup-option-input -->
Bootstrap overrides `CODYSSEY_TAILNET_SETUP`, `CODYSSEY_INSTALL_J` and, on Darwin only, `CODYSSEY_MACOS_SETUP` accept exactly `0` and `1` or the prompting default. A nonempty invalid override returns 2 when evaluated. Unset or empty prompts only on a usable controlling terminal with terminal stdout; `y`, `Y`, `yes` and `YES` opt in, and EOF declines.
<!-- /akb-spec:v1:env-setup-option-input -->

<!-- akb-spec:v1:env-setup-optional-failure -->
Container preparation failure must not suppress later independent workstation setup. On macOS, attempt iTerm2 installation and configuration independently when the SDK is available; report incomplete preferences or iTerm2 separately. When Tailnet was declined the bootstrap reports skipped services and can exit 0 even with an incomplete workstation warning.
<!-- /akb-spec:v1:env-setup-optional-failure -->

<!-- akb-spec:v1:env-setup-handoff -->
The bootstrap must join successful preparation before handing off runtime startup. For an installed remote release it keeps the installation lock through startup readiness, closes it before opening the optional user shell, and propagates failure without invoking a second diagnostic prompt.
<!-- /akb-spec:v1:env-setup-handoff -->

<!-- akb-spec:v1:env-setup-mise -->
A missing host mise is installed automatically only on supported Darwin arm64 and x86_64. Verify the pinned v2026.10.5 binary against the architecture's SHA-256 before staging and installing it executable in `$HOME/.local/bin`; failure must not publish an unchecked binary.
<!-- /akb-spec:v1:env-setup-mise -->

<!-- akb-spec:v1:env-setup-node -->
Resolve the setup SDK runtime by testing whether the existing Node can import the SDK; otherwise install the configured `node@24.11.1` with mise and use that binary. SDK operations do not proceed without a usable runtime.
<!-- /akb-spec:v1:env-setup-node -->

<!-- akb-spec:v1:env-auth-precedence -->
An explicitly exported `TS_AUTHKEY`, even empty, bypasses prompting and `.env` creation. With an existing `.env`, headless startup leaves saved authentication to Compose; an interactive key or blank browser choice overrides it only in the child environment. Without an explicit key, a nonempty prompt response without a complete supported key is rejected before service startup.
<!-- /akb-spec:v1:env-auth-precedence -->

<!-- akb-spec:v1:env-auth-file -->
When `.env` is absent, authentication stages `TS_AUTHKEY` with a private umask and publishes by hard link without replacing a concurrent file. A failed write removes the temporary file; if another caller already published `.env`, the later publish must leave that file intact.
<!-- /akb-spec:v1:env-auth-file -->

<!-- akb-spec:v1:env-log-storage -->
Bootstrap writes a private per-run metadata file under `$HOME/Library/Logs/codyssey-init`. The continuation reuses only a regular non-symlink run file matching the expected path and name; otherwise it creates a new run file. Log setup or append failure must not become the setup result.
<!-- /akb-spec:v1:env-log-storage -->

<!-- akb-spec:v1:env-log-upload -->
After an ordinary failure, offer optional upload of the private metadata log only with terminal stdout and a controlling terminal. Send just that file as an octet stream, with a 15-second timeout and curl configuration disabled. Report success only for HTTP 2xx; otherwise report the local copy and preserve the original exit status.
<!-- /akb-spec:v1:env-log-upload -->

<!-- akb-spec:v1:env-prep-join -->
The preparation worker starts the Tailnet/UI image build and GOST image pull concurrently and publishes readiness for the prompt owner after launch. A build failure terminates the pull; only successful build and pull allow mise trust and the configured `just` install. The parent consumes the atomically published result, treats a missing result as failure, and must not start services on nonzero preparation status.
<!-- /akb-spec:v1:env-prep-join -->

<!-- akb-spec:v1:env-prep-cancel -->
On HUP, INT or TERM, the bootstrap restores terminal state, cancels its owned preparation worker and returns 129, 130 or 143 respectively. The worker terminates its owned command groups, gives them a bounded grace period before killing remaining processes, and reaps them. The parent clears the preparation run's private temporary state.
<!-- /akb-spec:v1:env-prep-cancel -->

<!-- akb-spec:v1:env-step-output -->
Quiet setup steps capture temporary stdout and stderr privately. If a command fails, report its original exit code with at most the last 12 lines limited to 240 characters per line and remove the capture. Only step metadata belongs in the shareable run log.
<!-- /akb-spec:v1:env-step-output -->

<!-- akb-spec:v1:env-sdk-cli -->
The Node setup CLI dispatches named workstation operations, `prepare-worker` with exactly two paths and `start-prepared` for the continuation. The terminal preference and continuation modes inherit the terminal; an unknown operation reports an error and exits 1.
<!-- /akb-spec:v1:env-sdk-cli -->

<!-- akb-spec:v1:env-sdk-run -->
An SDK operation runs in the installation directory and returns its exit code and child signal. Nonterminal calls ignore stdin, expose decoded stdout/stderr chunks to the per-operation callback and signal the child group on abort; terminal calls inherit stdio and signal the child. Pre-aborted calls do not launch work, and an output callback failure rejects the operation.
<!-- /akb-spec:v1:env-sdk-run -->

<!-- akb-spec:v1:env-sdk-start -->
`startTailnet` starts an already prepared environment without opening a browser or shell. Saved mode leaves key selection to Compose, browser mode supplies an empty key, and key mode validates before passing the key in the child environment. A nonzero child result is `failed`; successful output distinguishes `running` from `needs-login`, and login pending must include a Tailscale login URL. Clean up the private result directory even when startup or result validation fails.
<!-- /akb-spec:v1:env-sdk-start -->

<!-- akb-spec:v1:env-sdk-prepare -->
`prepareTailnet` owns a per-call temporary directory with ready and result paths, passes a deliberately empty auth key to preparation, and removes the directory on return or rejection.
<!-- /akb-spec:v1:env-sdk-prepare -->

<!-- akb-spec:v1:env-sdk-preferences -->
`configureMacOSPreferences` takes `all`, `input`, `dock` or `shortcuts` scope. It supplies Control-Space, defaults both Dock cleanup and Dock launcher to off, and passes options to the child without modifying the parent environment.
<!-- /akb-spec:v1:env-sdk-preferences -->

## Workstation setup

<!-- akb-spec:v1:env-mac-scopes -->
On Darwin, `macos-setup.sh` defaults to the full preference run. `--input-only` excludes text and Dock; `--desktop-only` runs only Dock; `--shortcuts-only` excludes Gureum installation and activation; `--no-dock` excludes Dock. Control-Space is the default; a Caps Lock request is rejected rather than silently switching to another input method.
<!-- /akb-spec:v1:env-mac-scopes -->

<!-- akb-spec:v1:env-mac-groups -->
macOS preference groups use a private run backup directory. A present domain must be exportable; an absent non-global domain is recorded distinctly from an unreadable one. Text setup disables the selected automatic substitutions, input-switch setup disables native Caps Lock switching, and shortcut setup updates the selected symbolic hotkeys without discarding unrelated entries. The overall result is nonzero if any independently attempted group fails.
<!-- /akb-spec:v1:env-mac-groups -->

<!-- akb-spec:v1:env-mac-dock -->
With clean-Dock enabled and Terminal and Chrome available, set the permanent application pins to Terminal and Chrome, disable recents and static-only mode, and configure the requested launcher stack. With cleanup declined or Chrome missing, preserve existing pins and add only the opted-in launcher if its file URL is absent. Preserve an existing unowned launcher and keep the Dock domain backup for recovery.
<!-- /akb-spec:v1:env-mac-dock -->

<!-- akb-spec:v1:env-gureum-install -->
On macOS, reuse a valid user or system Gureum bundle regardless of its version; reject an invalid present bundle rather than replacing it. A fresh install checks the pinned 1.13.2 package digest and stages its app under the user's Input Methods directory before publishing it, without running installer package scripts.
<!-- /akb-spec:v1:env-gureum-install -->

<!-- akb-spec:v1:env-gureum-state -->
Gureum activation has a 120-second deadline and treats `noErr` from an enable request as pending until the input source state confirms it. Offer desktop recovery if the parent remains unavailable or selection is rejected. Disable the previous Apple Korean sources only after confirming Gureum Hangul is current; keep the Latin layout.
<!-- /akb-spec:v1:env-gureum-state -->

<!-- akb-spec:v1:env-iterm-install -->
On Darwin, validate and reuse an existing iTerm2 bundle before downloading. A fresh installation verifies the pinned 3.7.7 archive and bundle identity, stages the extracted app under `$HOME/Applications`, and publishes it without launching it.
<!-- /akb-spec:v1:env-iterm-install -->

<!-- akb-spec:v1:env-iterm-profile -->
Refuse iTerm2 preference writes when the current user's iTerm2 is running, the preferences use a custom folder, or the current default profile cannot be identified. For a confirmed empty profile list create a Default profile; otherwise update the identified profile only. Left Option sends Esc+ and modifyOtherKeys is allowed. Skip import on matching typed values and retain a private backup before importing changes.
<!-- /akb-spec:v1:env-iterm-profile -->

<!-- akb-spec:v1:env-shell-block -->
Shell configuration uses `$ZDOTDIR` or `$HOME`, resolves up to 40 symlink hops, and updates the target `.zshrc` by same-directory replacement. Add the OrbStack PATH fallback and mise activation once each, recognized by their individual comment markers. Do not replace the link itself when writing the configuration.
<!-- /akb-spec:v1:env-shell-block -->

<!-- akb-spec:v1:env-j-ownership -->
Install `j` in `$HOME/.local/bin` only over an absent or marked managed command. Publish the executable from a sibling temporary file; capture the chosen mise executable and installation directory at generation time and forward all caller arguments to `mise exec -- just`.
<!-- /akb-spec:v1:env-j-ownership -->

<!-- akb-spec:v1:env-orbstack-app -->
The disposable-guest OrbStack installer validates an existing app identity and bundled executables before reusing it. For a new app, verify the pinned 2.2.4 digest for the host architecture, mount the archive read-only, and stage a validated copy in `$HOME/Applications` without starting the engine. If the mount cannot be detached, retain the work path and report failure.
<!-- /akb-spec:v1:env-orbstack-app -->

<!-- akb-spec:v1:env-preinstalled-apps -->
The preinstalled-app check runs as a non-root Darwin desktop user. It verifies the expected bundle identities, the Gureum executable and the OrbStack binaries, runs bounded version checks of the Docker CLI/plugins and Swift, and does not start an engine. Cold-base mode requires Docker absent from the login PATH; `--workstation` omits that PATH restriction.
<!-- /akb-spec:v1:env-preinstalled-apps -->

<!-- akb-spec:v1:env-mac-verify -->
`verify-macos-setup.py` requires Darwin and the explicit destructive-check opt-in. It applies and checks settings twice, with `--desktop-only` limiting the live mutations and assertions to Dock and its launcher. Successful verification leaves the applied state. On failed or interrupted verification, restore the captured domains and retain the snapshot if restoration fails.
<!-- /akb-spec:v1:env-mac-verify -->

<!-- akb-spec:v1:env-input-diagnostics -->
The macOS input helper exposes shortcut application and verification, current source reporting and a 30-second wait for a named source to become current or cease being current. Gureum diagnostic snapshot records the observed activation state; `retry-parent` explicitly retries only an available, enable-capable, disabled parent and observes the result without claiming Hangul selection.
<!-- /akb-spec:v1:env-input-diagnostics -->

## Tailnet runtime and browser

<!-- akb-spec:v1:env-start-input -->
The Tailnet continuation accepts no arguments for standalone preparation and authentication, or `--prepared` to skip both. The internal `--prepared --result PATH` requires an existing regular non-symlink result file; successful startup writes state, UI URL and optional login URL as three lines for SDK consumers. Invalid arguments exit 2.
<!-- /akb-spec:v1:env-start-input -->

<!-- akb-spec:v1:env-start-polls -->
After passing the legacy guard, startup requests Compose startup without rebuilding. Poll up to 90 times for a running Tailscale service with `Running` or `NeedsLogin` backend; the pending path polls up to 60 times for a Tailscale login URL, preferring current status over logs. Report the UI ready only when both services are running and loopback `/health` succeeds within its poll budget. A failed Compose launch or readiness decision causes nonzero exit.
<!-- /akb-spec:v1:env-start-polls -->

<!-- akb-spec:v1:env-start-browser -->
Startup prints the login and tunnel UI URLs when available. `CODYSSEY_OPEN_BROWSER=0` suppresses browser launches; otherwise the Tailscale login uses the system opener and the macOS tunnel UI uses the portable launcher unless `CODYSSEY_BROWSER=system`. Browser launch failure is a warning, not a failed readiness check. The optional final shell requires interactive stdin and stdout and no explicit shell opt-out.
<!-- /akb-spec:v1:env-start-browser -->

<!-- akb-spec:v1:env-tailnet-recipes -->
The environment's default and `bash` just recipes enter the Tailnet Bash session, `zellij` enters Zellij, `chrome-extension` provides unpacked-extension setup, `browser` starts the dedicated browser, and `tunnel-key` reads the current owner key from the UI container without allocating a TTY. Environment mise selects just 1.43.0.
<!-- /akb-spec:v1:env-tailnet-recipes -->

<!-- akb-spec:v1:env-tailnet-exec -->
`tailnet.sh` executes in the installation's Compose project and defaults to Bash. Bash or Zellij requests against an already running service check for Bash, mise and Zellij; if incomplete they rebuild and recreate just the Tailnet service before executing the requested command. Other commands skip that upgrade. Use Compose's non-TTY exec when either stdin or stdout is not a terminal.
<!-- /akb-spec:v1:env-tailnet-exec -->

<!-- akb-spec:v1:env-tailnet-container -->
The Tailnet and GOST containers use host networking. The Tailnet container explicitly receives `/dev/net/tun`, `NET_ADMIN` and `NET_RAW`, uses kernel TUN, accepts routes and sets shields-up. SOCKS5 listens on `127.0.0.1:1055`; guest terminal commands start in the caller's host home mounted read-write at `/host` in the container.
<!-- /akb-spec:v1:env-tailnet-container -->

<!-- akb-spec:v1:env-daemon-key -->
The container entrypoint uses a fresh memory-only node, waits up to 60 polls for the daemon and, when a key is supplied, writes it to a private temporary file for `tailscale up` instead of placing it in argv. Remove the key file after authentication completes or on entrypoint cleanup. Do not expire a pending browser login merely because startup remains unauthenticated.
<!-- /akb-spec:v1:env-daemon-key -->

<!-- akb-spec:v1:env-daemon-dns -->
The Tailnet container records a bootstrap resolver baseline and restores it before daemon startup if the prior resolver was the MagicDNS resolver. While running, refresh every five seconds; when connected with a valid MagicDNS suffix use it as the search domain with resolver `100.100.100.100` and `ndots:1`. Reject invalid suffixes without writing and restore the baseline when the backend is not running.
<!-- /akb-spec:v1:env-daemon-dns -->

<!-- akb-spec:v1:env-tailnet-tools -->
The Tailnet build supplies Bash, Git, SSH, DNS tools, curl and jq and installs pinned mise and Zellij for musl x86_64 or aarch64. Verify both release binaries, fail on unsupported architectures, and activate mise in the container's Bash configuration rather than installing tools on ordinary shell entry.
<!-- /akb-spec:v1:env-tailnet-tools -->

<!-- akb-spec:v1:env-browser-input -->
The portable launcher requires Darwin arm64 or x86_64 and accepts only HTTP(S) URLs, `chrome://extensions/` URLs or `about:blank`, following an optional first `--prepare`. Refuse other arguments before downloading. Without arguments launch the loopback tunnel UI; prepare-only installs cache and extension assets but does not start a browser.
<!-- /akb-spec:v1:env-browser-input -->

<!-- akb-spec:v1:env-browser-profile -->
Portable Chrome uses a versioned architecture-specific cache and a dedicated support directory with its own profile and extension copy. Cache and support paths are independently overridable. Refresh changed bundled files, invalidate the setup marker when those files differ, and record successful profile provisioning before launching Chrome with session restoration.
<!-- /akb-spec:v1:env-browser-profile -->

<!-- akb-spec:v1:env-browser-registry -->
Read registered unpacked extensions from the support directory's `unpacked-extension-paths`, one absolute canonical directory per line with a regular `manifest.json` and no comma or CR. Keep the built-in extension first and accepted entries in first-seen order. Warn and skip invalid, duplicate or stale entries and ignore a nonregular registry.
<!-- /akb-spec:v1:env-browser-registry -->

<!-- akb-spec:v1:env-browser-cdp -->
Automatic portable profile setup may restart only the matching dedicated Chrome process. Use a temporary loopback browser control endpoint to enable that profile's Developer mode and confirm the bundled extension is responding. Do not override a separately disabled extension or a policy-controlled proxy, or modify protected preference files directly.
<!-- /akb-spec:v1:env-browser-cdp -->

<!-- akb-spec:v1:env-browser-close -->
Profile provisioning must close only its own setup tabs, close control sockets, stop its temporary browser normally and remove its debug endpoint. Retry at most once after a transient timeout with completed cleanup; do not retry a policy refusal, tab cleanup failure or unconfirmed browser shutdown. Normal launch must not retain debugging flags.
<!-- /akb-spec:v1:env-browser-close -->

<!-- akb-spec:v1:env-extension-lifecycle -->
Ordinary unpacked extension installation gives manual setup instructions and starts with routing disabled. Portable first installation may enable All websites. Startup and update migrate only extension-owned legacy PAC routing to All websites, preserving an explicitly selected Tailnet-only PAC, disabled routing and settings the extension does not own.
<!-- /akb-spec:v1:env-extension-lifecycle -->

<!-- akb-spec:v1:env-proxy-modes -->
Both routing modes use SOCKS5 on loopback port 1055 and bypass localhost, loopback and `.local`. Tailnet-only uses mandatory PAC without DNS lookup: send `.ts.net`, single-label hosts, Tailscale IPv6 prefixes, private IPv4 and Tailscale IPv4 ranges through the proxy with no direct fallback; other names are direct. All websites uses Chrome's fixed proxy with only the explicit local bypasses.
<!-- /akb-spec:v1:env-proxy-modes -->

<!-- akb-spec:v1:env-proxy-control -->
Derive enabled and blocked state from Chrome's current proxy ownership. Enabling validates the mode, refuses a policy or competing extension controller and verifies that the new setting is owned. Disabling clears only the extension's regular-scope setting. The worker accepts status and routing messages only from this extension and reports Chrome errors to the caller.
<!-- /akb-spec:v1:env-proxy-control -->

<!-- akb-spec:v1:env-proxy-popup -->
The routing popup shows enabled, disabled or externally controlled proxy state; the mode can be changed only while disabled and controllable. The toggle is disabled while submitting; display a failed change as an error and refresh status. The extension badge reflects the effective setting or proxy failure. The tunnel UI link does not authenticate the user to Tailnet.
<!-- /akb-spec:v1:env-proxy-popup -->

## Tunnel controls

<!-- akb-spec:v1:env-tunnel-build -->
The tunnel UI image builds from the checked-in npm lock with lifecycle scripts disabled, bundles React and styles into browser assets and prunes development dependencies. The production image serves the bundle, HTML and server modules without a dev server. The Docker build context excludes local build output, test files and local credentials.
<!-- /akb-spec:v1:env-tunnel-build -->

<!-- akb-spec:v1:env-tunnel-deploy -->
Compose publishes the control UI on IPv4 loopback port 18081 only. GOST uses a Unix control socket rather than a host HTTP API, and mounts the configuration read-only. The UI container has a read-only root, private key tmpfs, a read-only socket volume mount and a writable configuration mount for the editor.
<!-- /akb-spec:v1:env-tunnel-deploy -->

<!-- akb-spec:v1:env-tunnel-key -->
The control server generates a random 32-byte base64url bearer on start and creates `/run/tunnel-owner/key` exclusively with mode 0600. The key is not served as an HTTP asset. An owner can retrieve it through the local Compose recipe; a client presenting an earlier key after a fresh start must unlock again.
<!-- /akb-spec:v1:env-tunnel-key -->

<!-- akb-spec:v1:env-tunnel-http -->
Match the literal `127.0.0.1` Host and actual server port before serving any route. At `/api/tunnels`, return 403 for a supplied foreign Origin, a supplied `Sec-Fetch-Site` other than `same-origin`, or a POST without the exact local Origin. GET may omit Origin and Fetch Metadata. After those checks, a missing or incorrect bearer returns 401, before interpreting form input.
<!-- /akb-spec:v1:env-tunnel-http -->

<!-- akb-spec:v1:env-tunnel-body -->
POST requires the exact Content-Type `application/json` and Content-Length written with one to four decimal digits and at most 2048 bytes. Unsupported media returns 415, missing or invalid length returns 413, and malformed JSON returns 400. The server configures a 10-second request timeout, a 5-second headers timeout, and an 8192-byte header limit.
<!-- /akb-spec:v1:env-tunnel-body -->

<!-- akb-spec:v1:env-tunnel-static -->
The UI server serves only `/`, `/App.js` and `/App.css` as static assets. `/health` returns ready only when the GOST service list is readable, without disclosing owner data. All HTTP responses the application constructs carry no-store and same-origin resource restrictions; scripts, styles and connections are limited to self and frames are disallowed.
<!-- /akb-spec:v1:env-tunnel-static -->

<!-- akb-spec:v1:env-tunnel-form -->
Tunnel creation accepts exactly five own string fields: `name`, `listenPort`, `route`, `destinationHost`, `destinationPort`. Trim the name and allow 1 to 40 ASCII letters, digits, hyphens and underscores starting with a letter or digit. A port is one to five decimal digits with no sign, exponent or surrounding whitespace; leading zeroes are accepted. Require 1024 through 65535 for listeners, excluding 1055, 18080 and 18081, and 1 through 65535 for destination ports.
<!-- /akb-spec:v1:env-tunnel-form -->

<!-- akb-spec:v1:env-tunnel-target -->
Normalize the destination host by trimming and lowercasing. A `loopback` forward may target only `127.0.0.1`, on a port other than its own listener and the reserved control ports. A `tailnet` forward may target only a literal in `100.64.0.0/10` or a valid unscoped IPv6 literal with the `fd7a:115c:a1e0:` prefix. Select the Tailnet chain for that route and bracket IPv6 in the forwarder's destination. A managed listener always binds `127.0.0.1` and uses TCP.
<!-- /akb-spec:v1:env-tunnel-target -->

<!-- akb-spec:v1:env-tunnel-list -->
List live services in GOST order, reconciling saved state by service name. Return endpoints only for saved forwards matching the simple supported shape. Otherwise show a safe name and a runtime or advanced classification; if saved YAML cannot be read safely, return an advanced-only listing and a notice without exposing raw configuration.
<!-- /akb-spec:v1:env-tunnel-list -->

<!-- akb-spec:v1:env-tunnel-save -->
Serialize creation within the single control server. Reject concurrent adds and duplicate live or saved names with 409. Stage a compatible YAML change before asking GOST to create a service, but publish the staged file only after GOST confirms creation. A port conflict leaves the file unchanged; a successful save returns the managed tunnel summary.
<!-- /akb-spec:v1:env-tunnel-save -->

<!-- akb-spec:v1:env-tunnel-rollback -->
If GOST created a service but the file commit fails, attempt removal of that service. If removal is unconfirmed, report 503 and advise reload before retrying rather than claiming the service stopped. If creation itself is unconfirmed, report 503 and advise reload. Release the add lock even when staged-file cleanup fails.
<!-- /akb-spec:v1:env-tunnel-rollback -->

<!-- akb-spec:v1:env-gost-yaml -->
The writer accepts a single YAML 1.1 mapping document with no case-ambiguous root `services` key or root merge key. When `services` exists it must be an untagged sequence of mappings with scalar, non-merge keys and string names. Incompatible content or a saved duplicate of the requested name returns 409.
<!-- /akb-spec:v1:env-gost-yaml -->

<!-- akb-spec:v1:env-gost-file -->
The GOST writer reads only single-link regular configuration files up to 4 MiB with strict UTF-8. Stage a mode-0600, ownership-preserving, synced replacement in the same directory. Before renaming, compare the observed device, inode, change time and source bytes to the staging snapshot. Refuse a detected change rather than overwrite it.
<!-- /akb-spec:v1:env-gost-file -->

<!-- akb-spec:v1:env-gost-chain -->
The default GOST configuration defines an empty services list and the `tailnet` chain with one TCP-dialed SOCKS5 node at `127.0.0.1:1055`. Before starting a Tailnet forward, check the live chain name, hop and node cardinality, node address, connector and dialer, and reject unexpected fields or a missing chain with 409.
<!-- /akb-spec:v1:env-gost-chain -->

<!-- akb-spec:v1:env-gost-transport -->
The UI uses GOST's Unix socket for listing, chain lookup, creation and compensating removal, with a 3-second abort deadline and a 4 MiB JSON response limit. A live list must be a successful service list response; create and removal need HTTP 200 and GOST `OK`. Translate a reported port-in-use conflict to a listener-field error instead of returning raw daemon output.
<!-- /akb-spec:v1:env-gost-transport -->

<!-- akb-spec:v1:env-ui-unlock -->
The tunnel screen asks for the owner key as password input and verifies it before storing it in this tab's session storage. Load the stored key on revisit, allow retry on transient failure, and clear the key and listing on Lock or a 401. Successful interactive unlock moves focus to the screen heading and Lock returns it to the owner field.
<!-- /akb-spec:v1:env-ui-unlock -->

<!-- akb-spec:v1:env-ui-add -->
The tunnel form defaults to This machine with read-only destination `127.0.0.1`; choosing Tailnet clears the address for input. Disable submission while saving or when the list has a read-only notice. On success append the returned summary and reset the form; on validation failure retain input and focus the reported field. Requests have a 12-second abort deadline.
<!-- /akb-spec:v1:env-ui-add -->

<!-- akb-spec:v1:env-ui-list -->
The tunnel screen shows a count and an empty message or the ordered live summaries. Render simple forward endpoints, but for advanced and runtime-only services show a label without raw endpoints or an edit/delete action. A configuration notice leaves the list visible and the add form disabled.
<!-- /akb-spec:v1:env-ui-list -->

## macOS guests and validation

<!-- akb-spec:v1:env-vm-toolchain -->
The VM mise environment is opt-in with `-E vm` and pins Tart 2.40.1 for macOS. The Tart verifier requires macOS 14+ and installs only Tart on demand; ordinary environment setup and Linux verification do not load that tool selection.
<!-- /akb-spec:v1:env-vm-toolchain -->

<!-- akb-spec:v1:env-vm-tart-flow -->
The macOS verifier requires `--image`, accepts an optional safe VM name and otherwise generates one. Select Tart on arm64 and Fusion on x86_64. Tart starts a headless clone with four CPUs and 8192 MiB; both backends require desktop connectivity within the six-minute readiness loop before transferring files. Report a passed run only after owned guest cleanup succeeds.
<!-- /akb-spec:v1:env-vm-tart-flow -->

<!-- akb-spec:v1:env-vm-preinstalled-mode -->
Image build mode provisions the app baseline and retains the stopped VM; reject combining it with deletion on success. Preinstalled verification checks the apps and cold-start fixtures before preparing test Docker. Workstation-only mode is separate from both and skips Docker provisioning.
<!-- /akb-spec:v1:env-vm-preinstalled-mode -->

<!-- akb-spec:v1:env-vm-payload -->
Transfer a file-allowlisted environment archive into a fresh guest working directory. The host does not mount its home in the guest or copy the local `.env` or edited GOST file. The guest Docker verifier installs the synthetic GOST fixture in its private copy before exercising Compose.
<!-- /akb-spec:v1:env-vm-payload -->

<!-- akb-spec:v1:env-vm-progress -->
The VM progress wrapper keeps native output and command status, emits a heartbeat every ten seconds and includes written size when a progress path is available. Stop the owned reporter when the command exits or the wrapper handles interruption.
<!-- /akb-spec:v1:env-vm-progress -->

<!-- akb-spec:v1:env-vm-guest-prepare -->
Guest Docker preparation requires Darwin, a non-root user and `--disposable`. Resolve guest tools using architecture-specific Homebrew paths or Intel MacPorts paths, and start only the dedicated Colima profile with QEMU, Docker and a Linux architecture different from the guest's. Use two CPUs, 4 GiB RAM, 30 GiB disk and an overridable Lima DHCP timeout. Validate profile driver, architecture and runtime before reporting Docker ready.
<!-- /akb-spec:v1:env-vm-guest-prepare -->

<!-- akb-spec:v1:env-vm-guest-lab -->
The guest Docker verifier freezes a local Unix-socket context, clears alternate Compose settings and refuses collisions with production container names and control ports before starting its private project. Use a fresh working copy, a unique project name, and an explicitly empty auth key. Remove owned containers and volumes on exit after startup has been attempted; retain the working directory and report failure if cleanup cannot be confirmed.
<!-- /akb-spec:v1:env-vm-guest-lab -->

<!-- akb-spec:v1:env-vm-guest-verify -->
Default guest verification runs isolated checks and twice exercises keyless macOS startup, expecting `NeedsLogin`, no `.env`, working guest terminal tools, a healthy tunnel UI and no legacy TCP control endpoint. Require the private Tailnet lab, portable browser and live shortcut and Dock checks as well. Workstation-only verification checks native setup without starting Docker; full activation and typing require the desktop check.
<!-- /akb-spec:v1:env-vm-guest-verify -->

<!-- akb-spec:v1:env-vm-input-check -->
The Tart input check accepts a local base name and requires Apple Silicon, mise and uv. Clone to a fresh name and wait for both the temporary console and guest agent. Check real Hangul composition and Control-Space switching rather than treating a preference write as input proof. Stop the owned clone, delete it only after success, and retain a failed clone for diagnosis.
<!-- /akb-spec:v1:env-vm-input-check -->

<!-- akb-spec:v1:env-vm-aqua -->
`vm-aqua-exec.py` requires Darwin, a non-root user and a positive timeout. Register one uniquely named launchd job in that user's Aqua domain, preserve command arguments, stream output and read the result after the child finishes. Attempt job removal even if registration timed out or was interrupted. Retain the work directory and disallow a successful result when removal is unconfirmed.
<!-- /akb-spec:v1:env-vm-aqua -->

<!-- akb-spec:v1:env-vm-browser-probe -->
The disposable real-browser check uses a private profile and reusable browser cache. It verifies the initial setup marker and absence of a surviving debug endpoint, then checks that unchanged relaunch preserves both the browser process and marker timestamp. Stop only the matching test browser and retain its profile on unconfirmed shutdown.
<!-- /akb-spec:v1:env-vm-browser-probe -->

<!-- akb-spec:v1:env-vm-tailnet-probe -->
The guest Tailnet probe requires a disposable local Docker context and fixes the test image by ID. Its private internal network and local control plane exercise ephemeral identities, short and qualified MagicDNS names, resolver restoration and terminal tools. Restart and recreation must both discard old node identity. Remove owned lab containers, volume and network and fail on unsuccessful cleanup.
<!-- /akb-spec:v1:env-vm-tailnet-probe -->

## Intel Fusion workflow

<!-- akb-spec:v1:env-fusion-storage -->
Fusion storage uses the explicit `CODYSSEY_FUSION_STORAGE` override first, a saved canonical storage selection second and the user's default Fusion directory otherwise. Numbered steps can take an explicit base or use the saved selection. Store base and media paths relative to the chosen storage when possible; write selection files by private staging and replacement, and refuse malformed selection data.
<!-- /akb-spec:v1:env-fusion-storage -->

<!-- akb-spec:v1:env-fusion-media -->
On Intel macOS, step 01 can list available installers, stage media from an explicit full installer app or select a Sequoia release (default 15.8.3). Reuse a nonempty regular cached ISO for that version. Build a new ISO or DMG only at a fresh output path, and remember the media only after successful creation. Recovery conversion uses a separate backing image and sector-aligned descriptor.
<!-- /akb-spec:v1:env-fusion-media -->

<!-- akb-spec:v1:env-fusion-base -->
Step 02 creates a fresh Fusion bundle for a valid name and selected installer ISO or recovery image. Use a four-CPU, 8192 MiB EFI guest with NAT and host shares disabled. Save the new VMX selection and open the requested guest; existing bundles are not reused as new destinations.
<!-- /akb-spec:v1:env-fusion-base -->

<!-- akb-spec:v1:env-fusion-watch -->
The observational installer watcher publishes private `screen.png` and `status.json` snapshots. A visual menu candidate is a signal to inspect, not proof of install success. Monitor mode keeps sampling until timeout or confirmed absence from Fusion's running inventory; `timeout` returns 124 and confirmed absence returns 1. Screenshots and OCR logs remain local artifacts.
<!-- /akb-spec:v1:env-fusion-watch -->

<!-- akb-spec:v1:env-fusion-target -->
Create the unattended installer target only in a fresh target path. Format only the newly attached virtual whole-disk image if it matches the expected 80 GiB size, and detach it before VMDK conversion.
<!-- /akb-spec:v1:env-fusion-target -->

<!-- akb-spec:v1:env-fusion-checkpoint -->
Step 04 requires a stopped base and verifies the VMware Tools ISO before packaging the Tools installer, guest setup launcher and public SSH identity into its setup disc. Take the named first-desktop snapshot only if absent, then connect the disc and start the guest; do not claim a verified SSH session from mounting the disc alone.
<!-- /akb-spec:v1:env-fusion-checkpoint -->

<!-- akb-spec:v1:env-fusion-guest-setup -->
Guest setup operates on the selected desktop user. It installs Tools, enables Remote Login, installs the validated public key and publishes the guest's host key and readiness through VMware guest properties. The host still verifies a pinned SSH connection; the temporary console watcher may assist only at recognized prompts for the opted-in disposable account.
<!-- /akb-spec:v1:env-fusion-guest-setup -->

<!-- akb-spec:v1:env-fusion-prepare -->
Step 05 prepares a running base only after its guest user and desktop are reachable through verified SSH. Provision missing guest prerequisites and the workstation apps there, then stop the base, disconnect recognized setup media and retain the prepared base for later verification. A failed preparation must not mark the base ready.
<!-- /akb-spec:v1:env-fusion-prepare -->

<!-- akb-spec:v1:env-fusion-clone -->
Intel verification requires a local regular VMX and a stopped, nonsuspended base. Reserve a fresh destination and make a full clone, disabling shared folders before boot. Use a bounded stop request followed by inventory confirmation; keep the clone if verification, shutdown confirmation or deletion fails. The workstation launcher writes a run log and retains the stopped clone by default.
<!-- /akb-spec:v1:env-fusion-clone -->

<!-- akb-spec:v1:env-fusion-ssh -->
Fusion guest commands use batch IPv4 SSH with strict host checking under the `codyssey-fusion` alias and the configured host pin. When provided, use the explicit identity with `IdentitiesOnly`. Preserve argument boundaries in the remote command and give normal noninteractive exec no stdin; archive transfer and the explicitly chosen credential path supply controlled input.
<!-- /akb-spec:v1:env-fusion-ssh -->

<!-- akb-spec:v1:env-fusion-close -->
Step 07 succeeds without action when Fusion is already closed. Otherwise quit the app only if Fusion reports exactly zero running guests. Wait for it to exit, and return nonzero if the shutdown deadline expires or another VM is in use.
<!-- /akb-spec:v1:env-fusion-close -->

<!-- akb-spec:v1:env-fusion-cache -->
Unattended Intel verification serializes access per storage root. Mark the cache pending before running and passed only after verification and cleanup. Automatic reuse requires a matching Git commit, usable credentials, a stopped base and its named snapshot. `--invalidate` builds a new base; `--no-invalidate` can reuse an otherwise usable pending or different-revision base, but not one lacking its snapshot.
<!-- /akb-spec:v1:env-fusion-cache -->

<!-- akb-spec:v1:env-fusion-stages -->
The unattended Intel entry point requires `--accept-license`, accepts at most one installer app or ISO, and records the exact checkout commit in a private per-run directory. Build the recognizer, prepare or reuse a base, verify a workstation clone, then close the temporary console and clean up the clone before marking the run passed. Keep per-stage diagnostics local.
<!-- /akb-spec:v1:env-fusion-stages -->

<!-- akb-spec:v1:env-fusion-console -->
Fusion console automation is bound to the selected VM and a confirmed loopback console. Require consecutive consistent observations before clicking a recognized prompt, and do not treat missing or unrelated OCR text as authorization. Scope preset credential entry to the unattended disposable account, not a custom user.
<!-- /akb-spec:v1:env-fusion-console -->

<!-- akb-spec:v1:env-fusion-install -->
The installer console advances through recognized installer steps until the named target and complete account form are confirmed. Reject installer verification errors or a return to Recovery after installation. The install run must confirm the first desktop and then the guest's shutdown against a complete Fusion inventory; it fails rather than treating the two-hour timeout as completion.
<!-- /akb-spec:v1:env-fusion-install -->

<!-- akb-spec:v1:env-fusion-input -->
Fusion desktop verification relays input only at the expected ordered typing checkpoints and only when the selected guest's loopback console is confirmed. Unexpected markers or premature completion fail the relay. Report an actual guest failure without replacing it with the relay's secondary error.
<!-- /akb-spec:v1:env-fusion-input -->

<!-- akb-spec:v1:env-setup-check -->
The internal bootstrap runner builds from a fixed source and test allowlist with synthetic configuration. Run the image without networking, with a read-only root and bounded temporary storage. `--native-python` requires macOS and first runs native fixture checks; `--remote-upgrade` requires the exact historical local tree and mounts its release files read-only to exercise ownership checks without fetching it.
<!-- /akb-spec:v1:env-setup-check -->

## Additional independently reviewable boundaries

<!-- akb-spec:v1:env-release-manifest -->
The remote installer downloads the fixed release manifest and checks selected Bash and Zsh files for syntax before publishing any release entries. A failed download or syntax check prevents publication and startup and removes download staging; syntax validation does not authenticate the downloaded revision.
<!-- /akb-spec:v1:env-release-manifest -->

<!-- akb-spec:v1:env-setup-engine-selection -->
When `docker info` succeeds, use that engine as selected. Otherwise only Darwin with neither `DOCKER_HOST` nor `DOCKER_CONTEXT` set to a nonempty value may start the supported preinstalled OrbStack app, first preferring the system application path. Append the bundled CLI rather than replacing the existing one, register only missing plugins, and fail if startup or the subsequent Docker readiness poll fails.
<!-- /akb-spec:v1:env-setup-engine-selection -->

<!-- akb-spec:v1:env-mac-live-shortcuts -->
Shortcut verification checks active WindowServer bindings, not only an exported plist. Apply mode configures Control-Space input switching and Command-Space Spotlight, including shifted variants, then retries mismatched live bindings within the ten-second registration loop. Missing live APIs or incorrect active bindings must fail the check.
<!-- /akb-spec:v1:env-mac-live-shortcuts -->

<!-- akb-spec:v1:env-vm-image-cold-path -->
Disposable image preparation leaves an inactive engine and no Docker CLI on the login PATH. It may stop the cloned verification Colima profile, unlink existing Homebrew Docker tooling without deleting its disks, and remove the marked OrbStack PATH block after creating an exclusive backup. It requires Chrome preinstalled and does not activate Gureum or start OrbStack.
<!-- /akb-spec:v1:env-vm-image-cold-path -->

<!-- akb-spec:v1:env-vm-colima-managed -->
Managed Colima preparation records the guest working directory as profile owner and leaves that record after readiness. Its stop command first records cancellation so a delayed prepare cannot newly acquire the profile; it waits for a recorded predecessor and stops the profile only when acquisition was recorded for the same directory. A stop failure must not be treated as permission to shut down the guest normally.
<!-- /akb-spec:v1:env-vm-colima-managed -->

<!-- akb-spec:v1:env-vm-input-modes -->
The guest input verifier requires Terminal stdin and stdout, and the console-driven mode also requires the Terminal app to retain foreground focus. Verify both the current input source and typed Hangul, Latin and Hangul again across two Control-Space switches. Time out each typing step independently and fail on unexpected source or text.
<!-- /akb-spec:v1:env-vm-input-modes -->

<!-- akb-spec:v1:env-fusion-boot-target -->
Step 03 requires a stopped VM and disconnects recognized installer media before setting the installed disk first in BIOS and EFI boot order and starting it in the GUI. The media helper refuses to disconnect a slot backed by an unrecognized data disk.
<!-- /akb-spec:v1:env-fusion-boot-target -->

<!-- akb-spec:v1:env-fusion-host-installer -->
The host installer quit helper considers only Apple InstallAssistant bundle IDs and running instances at the selected resolved bundle path. It requests normal termination and waits up to ten seconds; the media wrapper warns if it could not close the installer.
<!-- /akb-spec:v1:env-fusion-host-installer -->

<!-- akb-spec:v1:env-fusion-nat-lease -->
Fusion prefers the Tools-reported IPv4 address. When headless or explicitly permitted and Tools cannot supply one, the NAT fallback requires a generated guest MAC on the NAT network and returns the last matching address only if that address still belongs to the MAC and its lease has not expired.
<!-- /akb-spec:v1:env-fusion-nat-lease -->

<!-- akb-spec:v1:env-fusion-guest-public-key -->
The setup disc must supply a validated Ed25519 public key and the expected non-root macOS account. Do not append the same key if it already appears in `authorized_keys`. For the disposable `vmuser` account, require effective public-key-only SSH authentication before publishing readiness.
<!-- /akb-spec:v1:env-fusion-guest-public-key -->

<!-- akb-spec:v1:env-fusion-base-tools -->
Fusion base preparation reuses supported guest tools when present. Missing Command Line Tools require the normal macOS installer or the opted-in unattended administrator path. Missing Python uses a checksum-verified official package and missing Chrome uses a read-only image and a verified Apple Developer ID signature before staging the app. Failure to obtain the prerequisites prevents the base-ready outcome.
<!-- /akb-spec:v1:env-fusion-base-tools -->

<!-- akb-spec:v1:env-tunnel-check -->
The tunnel verifier copies GOST from the pinned image, runs dependency, type and policy checks, and serves the built UI to Chromium in a network-disabled browser container using a synthetic TCP destination. The browser phase tests owner access, port-conflict recovery and configuration surviving GOST restart without using a hosted Tailnet.
<!-- /akb-spec:v1:env-tunnel-check -->

## Repository tool boundaries

<!-- akb-spec:v1:env-root-stream-mode -->
A root bootstrap read from standard input does not select a local installer from the caller's current directory. For fallback, require curl, mktemp and Bash, use `TMPDIR` or `/tmp`, and execute the complete temporary download only after curl succeeds. Preserve a download error without running an incomplete file.
<!-- /akb-spec:v1:env-root-stream-mode -->

<!-- akb-spec:v1:env-context-probe -->
The repository Docker privacy probe considers immediate coursework and environment project directories with a `Dockerfile`. Reject symlinked areas, symlinked projects and missing or symlinked project ignore files. For each project copy its ignore rules into a synthetic context and build with build-step networking disabled. Require at least one expected input to survive while planted local, nested secret and Git metadata files do not. Report the project on failure and attempt cleanup of owned contexts and probe image on exit.
<!-- /akb-spec:v1:env-context-probe -->

<!-- akb-spec:v1:env-course-tool-matrix -->
Generated coursework mise configuration always selects just 1.43.1 and disables automatic compilation. Node means 24.13.0, Python 3.13.18 and uv 0.13.5. Select the remaining runtimes by course, not from the maintainer's root mise file:

- B1-1: Node and Python. B1-2: Node and Temurin Java 21.0.10+7.0.LTS.
- B2-1, B3-2, B5-1, E1-2 and E1-3: Python only. B2-2: Node only. B3-1: Python and Terraform 1.16.5.
- B4-1, B4-2 and E1-1: no additional mise tool. B5-2: Python and uv.
- B6-1: conda SQLite 3.49.2. B6-2: Python, uv and Node. B6-3: Python, uv, Node and pnpm 12.10.1.
<!-- /akb-spec:v1:env-course-tool-matrix -->

<!-- akb-spec:v1:env-course-generated-files -->
The materializer owns exactly `justfile`, `mise.toml`, and `Dockerfile`, `Dockerfile.dockerignore` and `shell.sh` under `.coursework-dev`. It checks all destinations before replacement. An existing file must be regular and have the generator marker on its first line, and `.coursework-dev` must be a real directory if present. Regenerate from a course-local temporary stage and remove that stage on exit, including handled interruption.
<!-- /akb-spec:v1:env-course-generated-files -->

<!-- akb-spec:v1:env-course-emulator-cache -->
When `ops/firebase/package-lock.json` exists, install that project's npm dependencies without lifecycle scripts and fetch the local Firestore emulator into `artifacts/native-emulator-cache`. Launch Firebase with a temporary HOME, a clean environment carrying PATH and emulator settings, and update checks and usage reporting disabled. Remove the temporary home after the recipe.
<!-- /akb-spec:v1:env-course-emulator-cache -->

<!-- akb-spec:v1:env-course-dependency-hooks -->
The common installation recipe selects Chromium when `package.json` contains the Playwright test dependency. Use pnpm when its lockfile is present; otherwise invoke the already installed Playwright command without downloading the command itself. The separate `_browser-deps` recipe installs Chromium's platform dependencies using the same selection. A deployment Terraform lockfile triggers the project's local Terraform initialization command.
<!-- /akb-spec:v1:env-course-dependency-hooks -->

<!-- akb-spec:v1:env-pages-dist-admission -->
Before creating the artifact directory, require a regular non-symlink B1-2 `index.html` and a real `assets` directory when B1-2 is included. Nested asset directories are permitted, but every non-directory asset must be a regular `.js` or `.css` file. A symlink or source map is rejected even if its target or sibling is an allowed runtime asset. Files outside the selected B1-2 index and assets are not staged.
<!-- /akb-spec:v1:env-pages-dist-admission -->

## Setup process and browser boundaries

<!-- akb-spec:v1:env-release-publication -->
Prepare each changed release file beside its destination before any publication and use mode 0644 except for the explicit executable script set at 0755. Publish an observed missing name without replacing an entry that appears first; replace a recognized predecessor at the exact path. Remove the incomplete-install marker only after all publishes finish, so a partial update remains diagnosable and resumable.
<!-- /akb-spec:v1:env-release-publication -->

<!-- akb-spec:v1:env-sdk-workstation-entries -->
The SDK exposes `installLauncher`, `installIterm2`, `configureIterm2` and `configureShell` as separate operations. Each invokes only its corresponding workstation script under the environment installation directory, with its own output and cancellation options. Installing iTerm2 does not imply configuring its preferences.
<!-- /akb-spec:v1:env-sdk-workstation-entries -->

<!-- akb-spec:v1:env-auth-key-input -->
Interactive Tailnet authentication accepts a key alone or extracts the first key candidate from pasted command text without evaluating it. The extracted token must start with `tskey-auth-` and contain at least one following ASCII letter, digit, underscore or hyphen, with no other characters. A nonempty response without a valid first candidate fails; an empty response selects browser login.
<!-- /akb-spec:v1:env-auth-key-input -->

<!-- akb-spec:v1:env-gureum-retry -->
During Gureum activation, retry failed parent enable requests no more often than every three seconds. Do not keep asking the OS after a parent request returns `noErr` while approval is pending. Offer desktop recovery once, after a rejected mode selection or when the parent remains disabled after 15 seconds. Wait three seconds after `paramErr`, otherwise poll about every half second until the activation deadline; treat only the current input source as success.
<!-- /akb-spec:v1:env-gureum-retry -->

<!-- akb-spec:v1:env-gureum-trace -->
Gureum diagnostics emit the macOS version, start timestamp and up to 32 elapsed-time events on stderr. Include changes in parent and Hangul source state and meaningful request results, suppress repeated identical state snapshots, and preserve the first eight events when dropping older observations. A failure trace is not proof of successful activation.
<!-- /akb-spec:v1:env-gureum-trace -->

<!-- akb-spec:v1:env-daemon-processes -->
The Tailnet container starts its DNS refresh worker and login child only after the daemon answers status with a state other than `NoState`. After successful login, its lifetime follows the daemon; keep a pending browser login active instead of restarting it after an application timeout. At entrypoint exit terminate the owned daemon, login and DNS processes and remove any remaining key file.
<!-- /akb-spec:v1:env-daemon-processes -->

<!-- akb-spec:v1:env-dns-resolver-format -->
The DNS worker can receive alternate resolver and baseline paths; otherwise it uses the container defaults. Strip a single terminal dot from a MagicDNS suffix, require at least two dot-separated ASCII letter, digit or hyphen components, and reject a suffix over 253 characters or one containing whitespace. Preserve non-`ndots` option tokens, write `ndots:1` and skip a byte-identical resolver rewrite. Write in place to preserve Docker's resolver mount.
<!-- /akb-spec:v1:env-dns-resolver-format -->

<!-- akb-spec:v1:env-browser-archive-pin -->
Select Chrome for Testing 155.0.8059.39 by `mac-arm64` or `mac-x64` with separate SHA-256 pins. For a cold cache use curl with up to three retries, check the archive before extraction, and require the expected executable application before moving it into the versioned cache path. Reuse a cache with an executable binary, and report an incomplete existing cache without deleting it.
<!-- /akb-spec:v1:env-browser-archive-pin -->

<!-- akb-spec:v1:env-extension-manifest -->
Ship a Chrome Manifest V3 extension with a module service worker, browser-action popup, and only the `proxy` permission. The extension must not request host permissions; unpacked installs use the bundled worker, popup and startup assets.
<!-- /akb-spec:v1:env-extension-manifest -->

## Tunnel and desktop observations

<!-- akb-spec:v1:env-tunnel-http-results -->
An authorized GET of `/api/tunnels` returns the listing with 200; successful POST returns the created summary with 201; other authorized methods return 405. Unrecognized paths return 404. A tunnel policy or transaction error returns its explicit status and message, with a field only when known. Unexpected service errors return 503 with a generic message rather than raw daemon or storage errors.
<!-- /akb-spec:v1:env-tunnel-http-results -->

<!-- akb-spec:v1:env-gost-yaml-placement -->
Insert the serialized new service at the start of the existing flow or block sequence, preserving the original bytes outside the insertion. If the supported document has no `services` key, insert a new sequence in its root mapping. Reparse before staging and require the new name first and the prior names unchanged in order; reject a source layout that cannot be changed by this insertion.
<!-- /akb-spec:v1:env-gost-yaml-placement -->

<!-- akb-spec:v1:env-ui-responsive -->
The unlocked tunnel screen uses separate form and list columns above 50rem and stacks them at 50rem or below. At 29rem or below, also stack form fields and endpoint descriptions. Wrap long names and endpoints within their columns. Honor the system color scheme and provide visible focus and field-error indications in both themes.
<!-- /akb-spec:v1:env-ui-responsive -->

<!-- akb-spec:v1:env-vm-tart-console -->
The Tart desktop verifier reads its private runner log and requires exactly one password-protected VNC endpoint on literal `127.0.0.1`, with a port. Use the password only to connect and do not print the endpoint. For `--capture` or `--click`, perform only the selected console operation and disconnect without starting the guest typing check. Reject combining those two operations with each other or with `--expect-recovery`.
<!-- /akb-spec:v1:env-vm-tart-console -->

<!-- akb-spec:v1:env-vm-tart-input-result -->
The Tart typing driver waits for each expected guest transcript prompt before sending that step's keys. `--expect-recovery` waits for the recovery text before asking the operator to approve Gureum; `--confirm-desktop` gates first input on the operator's Enter. The initial prompt and recovery loops each have a 300-second budget, later prompts and final completion have 60 seconds each, and each guest command has its own timeout. An early guest exit or missing prompt fails; only final status `0` can pass.
<!-- /akb-spec:v1:env-vm-tart-input-result -->

<!-- akb-spec:v1:env-fusion-recovery-discovery -->
When Intel base creation requests Recovery without an explicit image, accept automatic discovery only for a Sequoia host with an APFS volume group ID. Look for that group's `BaseSystem.dmg` at a known Recovery mount, or on the unique Recovery volume for the host container. Mount a newly found unmounted volume read-only and attempt to unmount only the volume mounted by this run. If discovery cannot identify the image, require an explicit path.
<!-- /akb-spec:v1:env-fusion-recovery-discovery -->

<!-- akb-spec:v1:env-fusion-prepare-wait -->
While preparing a running Intel base, require the desktop to be signed in as the configured guest account. The wait loop uses a default budget of 1800 seconds with a positive one-to-five-digit override. Report waiting conditions for address, host key, SSH, desktop and Command Line Tools separately. Expiry stops preparation with a next-step diagnostic instead of proceeding without the prerequisites.
<!-- /akb-spec:v1:env-fusion-prepare-wait -->

<!-- akb-spec:v1:env-setup-check-schedule -->
The isolated default test entry runs extension and SDK checks, DNS and bootstrap shell cases, Python fixtures, guest orchestration and diagnostic consent. Native Python mode performs its scheduled fixture and Swift checks before the container starts; the container skips only the already scheduled Python subset and still runs guest and diagnostic tests. Stop on the first failed command and print the suite's pass message only after the selected tests finish.
<!-- /akb-spec:v1:env-setup-check-schedule -->
