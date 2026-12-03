# Repository tools and environment coverage

Status: unreviewed. Scope: root tooling, shared coursework tooling, repository CI and publication, and the full `environment/codyssey-init/` tree. `E/` in a path means `environment/codyssey-init/`. Rows name tracked files individually, grouping only tightly related inputs or evidence. The IDs include unchanged draft claims; expanded claims are in [environment automation](environment-automation.md). See the [review inventory](review-inventory-env.md) for source and test evidence and open decisions.

Source baseline: `2099fdfbcba81ef53a2e04f8098efa62f0dd3c70`. The counts and paths below describe that tree, not the current checkout. Commit `49e13e2229a5fe120eed0db5c74f9ed175d542ca` delegated classroom setup to the pinned setup-c SDK and removed the former in-tree setup SDK and GOST tunnel dashboard. See the [current setup guide](../environment/codyssey-init/README.md) for the supported entry point.

For current coverage work, start with `init.sh` (bootstrap transport), `E/init.sh` (pinned SDK acquisition), and `E/setup.mjs` (Codyssey task registration and delegation). `tests/init-test.sh` covers the root transport offline; the [verification guide](../environment/codyssey-init/docs/verification.md) separates SDK composition, guest orchestration fixtures, and native input checks. None of these paths establishes coverage of the removed SDK or dashboard.

| Tracked paths | Surface or responsibility | Disposition |
| --- | --- | --- |
| `init.sh` | File and stdin bootstrap modes, download and status | `repo-bootstrap-entry`, `env-root-init-args`, `env-root-stream-mode` |
| `justfile` | Root list, materialize, prepare-only submit | `env-root-recipes` |
| `mise.toml` | Maintainer tool pins and venv settings | `env-root-toolchain` |
| `.editorconfig` | Editor formatting defaults only, no application behavior | trivial |
| `.gitignore` | Local artifact and private-data ignore rules, not a publication or build boundary | `env-repo-ignores` |
| `.github/pull_request_template.md` | Text prompt for authors only | excluded: document |
| `.github/workflows/repository-checks.yml` | Repository checks matrix and job lifetime | `env-repo-ci` |
| `.github/workflows/b1-1-pages.yml` | Trigger, staged artifact and deployment authority | `repo-pages-prefix`, `env-pages-job`, `env-pages-deploy` |
| `scripts/check-init.sh`, `tests/init.Dockerfile` | Isolated verifier for root bootstrap | `env-root-init-check` |
| `scripts/check-repository.sh`, `tests/repository-integrity.Dockerfile`, `tests/repository-integrity-test.Dockerfile` | Scanner modes, archive authority and checks | `repo-integrity`, `env-integrity-archive`, `env-integrity-links` |
| `scripts/coursework.sh` | Materialize or open a shell; tool matrix, filename and ownership guards | `repo-coursework-materialize`, `repo-coursework-context`, `env-course-profiles`, `env-course-context-rules`, `env-course-tool-matrix`, `env-course-generated-files` |
| `coursework-tools/context-exclusions` | Final Docker ignore rules | `env-course-context-rules` |
| `coursework-tools/mise.toml`, `coursework-tools/justfile` | Generated setup, locked dependencies, emulator, browser, Terraform and verification recipes | `env-course-native`, `env-course-recipes`, `env-course-tool-matrix`, `env-course-emulator-cache`, `env-course-dependency-hooks` |
| `coursework-tools/Dockerfile`, `coursework-tools/shell.sh` | Image build, default command, TTY and port mapping | `env-course-shell`, `env-course-shell-image` |
| `scripts/package-pages.sh` | Artifact layout and validation of optional B1-2 distribution | `repo-pages-package`, `env-pages-layout`, `env-pages-dist-admission` |
| `scripts/publish-coursework.sh` | Source selection, standalone root, consent | `repo-submission-prepare`, `repo-submission-consent`, `env-submission-input`, `env-submission-artifact` |
| `scripts/setup-pstack.sh`, `scripts/setup-pstack.mjs` | Pinned, isolated Git installer | `env-skills-source`, `env-skills-git` |
| `scripts/lib/pstack.mjs` | Owned skill and license installation | `repo-skills-install`, `repo-skills-recovery`, `env-skills-validation` |
| `tests/init-test.sh`, `tests/repository-integrity-test.sh` | Bootstrap and scanner fixtures | evidence: `repo-bootstrap-entry`, `repo-integrity`, `env-root-stream-mode` |
| `tests/docker-context-policy-test.sh` | Standalone synthetic Docker build probe | `repo-docker-privacy`, `env-context-probe` |
| `tests/coursework-workflow-test.sh`, `tests/pages-package-test.sh`, `tests/publish-coursework-test.sh`, `tests/pstack-installer.test.mjs` | Shared workflow, Pages, publisher and copier assertions | evidence: `repo-coursework-materialize`, `repo-pages-package`, `repo-submission-prepare`, `repo-skills-install` |
| `E/init.sh` | Setup branching, release staging and publication, ownership and pending state | `setup-remote-install`, `setup-optional-choices`, `env-setup-location`, `env-release-manifest`, `env-release-publication`, `env-release-ownership`, `env-release-lock`, `env-setup-optional-failure`, `env-setup-handoff` |
| `E/lib/options.sh` | Opt-in settings parser | `setup-optional-choices`, `env-setup-option-input` |
| `E/lib/auth.sh`, `E/.env.example` | Optional key grammar, precedence and secret-file publication | `tailnet-authentication`, `env-auth-precedence`, `env-auth-key-input`, `env-auth-file` |
| `E/lib/bootstrap-tools.sh`, `E/mise.toml`, `E/mise.vm.toml` | Docker fallback, host mise/Node and VM tool pins | `setup-reused-tools`, `env-setup-engine-selection`, `env-setup-mise`, `env-setup-node`, `env-tailnet-recipes`, `env-vm-toolchain` |
| `E/lib/logging.sh` | Local metadata log and opt-in upload | `setup-diagnostic-log`, `env-log-storage`, `env-log-upload` |
| `E/lib/preparation.sh`, `E/scripts/prepare-startup.sh` | Background build/pull, result join and cancellation | `setup-preparation-lifecycle`, `env-prep-join`, `env-prep-cancel`, `env-step-output` |
| `E/lib/readiness.zsh`, `E/next-script.zsh` | Legacy guard, runtime readiness, browser and shell handoff | `tailnet-upgrade-guard`, `tailnet-readiness`, `env-start-input`, `env-start-polls`, `env-start-browser` |
| `E/sdk/cli.mts`, `E/sdk/setup.mts` | SDK CLI, child runner and typed operations | `setup-sdk-operations`, `env-sdk-cli`, `env-sdk-run`, `env-sdk-start`, `env-sdk-prepare`, `env-sdk-preferences`, `env-sdk-workstation-entries` |
| `E/justfile`, `E/tailnet.sh` | Local commands, guest shell and owner-key retrieval | `tailnet-command-shell`, `env-tailnet-recipes`, `env-tailnet-exec` |
| `E/docker-compose.yml`, `E/Dockerfile`, `E/.dockerignore` | Compose topology, runtime image and build privacy | `tailnet-runtime`, `repo-docker-privacy`, `env-tailnet-container`, `env-tailnet-tools`, `env-tunnel-deploy` |
| `E/.gitignore`, `E/tunnel-ui/.gitignore` | Local workspace exclusions | `env-repo-ignores` |
| `E/tailscale-entrypoint.sh`, `E/scripts/tailnet-dns.sh`, `E/scripts/install-tailnet-tools.sh` | Ephemeral daemon and helper process lifetime, auth key lifetime, DNS format and tool installation | `tailnet-runtime`, `env-daemon-key`, `env-daemon-processes`, `env-daemon-dns`, `env-dns-resolver-format`, `env-tailnet-tools` |
| `E/gost/gost.yaml` | Initial tunnel configuration and default chain | `env-gost-chain` |
| `E/macos-setup.sh` | macOS scope selection, preference groups, Dock application | `setup-macos-preferences`, `setup-macos-recovery`, `env-mac-scopes`, `env-mac-groups`, `env-mac-dock` |
| `E/enable-korean.swift`, `E/scripts/install-gureum.sh` | Gureum package, input-source activation and retry, diagnostics and active shortcuts | `setup-hangul-activation`, `env-gureum-install`, `env-gureum-state`, `env-gureum-retry`, `env-gureum-trace`, `env-input-diagnostics`, `env-mac-live-shortcuts` |
| `E/scripts/install-iterm2.sh`, `E/scripts/configure-iterm2.sh` | App installation and default profile configuration | `setup-terminal-preferences`, `env-iterm-install`, `env-iterm-profile` |
| `E/scripts/configure-shell.sh`, `E/scripts/install-managed-j.sh` | Shell configuration and managed launcher | `setup-shell-configuration`, `setup-managed-launcher`, `env-shell-block`, `env-j-ownership` |
| `E/scripts/install-orbstack.sh`, `E/scripts/install-preinstalled-apps.sh`, `E/scripts/check-preinstalled-apps.py` | App acquisition, reuse and image prerequisites | `setup-reused-tools`, `vm-preinstalled-image`, `env-orbstack-app`, `env-preinstalled-apps`, `env-vm-image-cold-path` |
| `E/verify-macos-setup.py` | macOS preference verifier entry and assertions | `env-mac-verify` |
| `E/scripts/tailnet-browser.sh`, `E/scripts/browser-version.sh` | Version and download/cache verification, dedicated profile, registry reader and launch | `tailnet-browser-cache`, `tailnet-browser-extensions`, `env-browser-input`, `env-browser-profile`, `env-browser-registry`, `env-browser-archive-pin` |
| `E/scripts/configure-tailnet-browser.py` | Dedicated Chrome profile provisioning via temporary local browser control | `env-browser-cdp`, `env-browser-close` |
| `E/scripts/install-chrome-extension.sh`, `E/chrome-extension/manifest.json`, `E/chrome-extension/startup.json`, `E/chrome-extension/background.mjs` | Unpacked extension setup, permissions, install/update and startup events | `tailnet-proxy-opt-in`, `env-extension-lifecycle`, `env-extension-manifest` |
| `E/chrome-extension/proxy.mjs` | Proxy selection and ownership | `tailnet-proxy-routing`, `env-proxy-modes`, `env-proxy-control` |
| `E/chrome-extension/popup.mjs`, `E/chrome-extension/popup.html`, `E/chrome-extension/popup.css` | Routing selector, enable/disable, status and control link | `env-proxy-popup` |
| `E/tunnel-ui/Dockerfile`, `E/tunnel-ui/package.json`, `E/tunnel-ui/.dockerignore` | Installation, bundling, build context and runtime | `env-tunnel-build`, `env-tunnel-deploy` |
| `E/tunnel-ui/package-lock.json` | Generated dependency resolution consumed by npm, not an independent feature | excluded: generated metadata |
| `E/tunnel-ui/server/main.mjs` | Owner key generation and asset/server startup | `tunnel-owner-api`, `env-tunnel-key` |
| `E/tunnel-ui/server/http.mjs` | HTTP route authority, form boundary and response mapping | `tunnel-owner-api`, `env-tunnel-http`, `env-tunnel-body`, `env-tunnel-static`, `env-tunnel-http-results` |
| `E/tunnel-ui/server/policy.mjs` | Input schema, addresses and response projection | `tunnel-forward-policy`, `env-tunnel-form`, `env-tunnel-target`, `env-tunnel-list` |
| `E/tunnel-ui/server/tunnels.mjs` | Live/saved reconciliation, save serialization and compensation | `tunnel-persistence`, `env-tunnel-list`, `env-tunnel-save`, `env-tunnel-rollback` |
| `E/tunnel-ui/server/config-file.mjs` | YAML format, insertion and persistent publication | `tunnel-persistence`, `env-gost-yaml`, `env-gost-yaml-placement`, `env-gost-file` |
| `E/tunnel-ui/server/gost.mjs` | Live GOST adapter and control-chain checks | `env-gost-chain`, `env-gost-transport` |
| `E/tunnel-ui/index.html`, `E/tunnel-ui/src/App.tsx`, `E/tunnel-ui/src/styles.css` | Unlock, list, add and responsive presentation | `env-ui-unlock`, `env-ui-add`, `env-ui-list`, `env-ui-responsive` |
| `E/scripts/create-macos-vm.sh`, `E/scripts/vm-tart.sh`, `E/scripts/create-preinstalled-macos-image.sh` | Tart source, clone lifecycle and preinstalled image mode | `vm-tart-source`, `vm-tart-lifecycle`, `vm-preinstalled-image`, `env-vm-tart-flow`, `env-vm-preinstalled-mode` |
| `E/scripts/vm-files.sh`, `E/scripts/vm-guest-path.sh`, `E/scripts/vm-progress.sh` | Guest file allowlist, guest command path and per-step output | `vm-guest-transfer`, `env-vm-payload`, `env-vm-progress` |
| `E/scripts/prepare-macos-vm.sh`, `E/scripts/verify-macos-vm.sh` | Guest preparation, profile ownership, desktop input and isolated Tailnet validation | `vm-guest-docker-ownership`, `vm-guest-docker-isolation`, `env-vm-guest-prepare`, `env-vm-colima-managed`, `env-vm-guest-lab`, `env-vm-guest-verify`, `env-vm-input-modes` |
| `E/scripts/run-tart-input-check.sh`, `E/scripts/verify-tart-input.py`, `E/scripts/vm-aqua-exec.py` | Tart input check, local console diagnostics, transcript and Aqua job result | `vm-desktop-input-check`, `env-vm-input-check`, `env-vm-aqua`, `env-vm-tart-console`, `env-vm-tart-input-result` |
| `E/scripts/verify-portable-browser.py`, `E/scripts/verify-tailnet-runtime.py` | Guest browser and container behavioral checks | `env-vm-browser-probe`, `env-vm-tailnet-probe` |
| `E/scripts/create-fusion-installer.sh`, `E/scripts/intel-macos-vm/01-create-install-media.sh` | Intel install media discovery, authorization and image generation | `vm-fusion-installer`, `env-fusion-media` |
| `E/scripts/intel-macos-vm/02-create-base-vm.sh`, `E/scripts/intel-macos-vm/02-watch-installation.sh`, `E/scripts/watch-fusion-installer.py` | Base creation, Recovery discovery and installer wait/observation | `vm-fusion-installer`, `env-fusion-base`, `env-fusion-watch`, `env-fusion-recovery-discovery` |
| `E/scripts/intel-macos-vm/create-install-target.sh`, `E/scripts/intel-macos-vm/03-boot-target-disk.sh` | Install target disk and post-install boot | `env-fusion-target`, `env-fusion-boot-target` |
| `E/scripts/intel-macos-vm/04-checkpoint-and-mount-tools.sh`, `E/scripts/intel-macos-vm/open-guest-setup.py`, `E/scripts/intel-macos-vm/guest-setup.sh` | Setup checkpoint, tools media and guest configuration | `env-fusion-checkpoint`, `env-fusion-guest-setup`, `env-fusion-guest-public-key` |
| `E/scripts/intel-macos-vm/05-prepare-base.sh`, `E/scripts/prepare-fusion-base.sh` | Base provisioning and stop | `vm-fusion-base-identity`, `env-fusion-prepare`, `env-fusion-base-tools` |
| `E/scripts/intel-macos-vm/06-verify-workstation.sh`, `E/scripts/verify-intel-macos.sh`, `E/scripts/vm-fusion.sh` | Base readiness wait, clone, storage, SSH and retention | `vm-fusion-base-identity`, `vm-fusion-lifecycle`, `env-fusion-clone`, `env-fusion-storage`, `env-fusion-ssh`, `env-fusion-nat-lease`, `env-fusion-prepare-wait` |
| `E/scripts/intel-macos-vm/07-close-fusion.sh` | Optional Fusion application shutdown | `env-fusion-close` |
| `E/scripts/intel-macos-vm/run-unattended.sh` | Intel orchestration, lock, cache and invalidation | `vm-fusion-cache`, `env-fusion-cache`, `env-fusion-stages` |
| `E/scripts/intel-macos-vm/fusion_console.py`, `E/scripts/intel-macos-vm/install-guest.py`, `E/scripts/intel-macos-vm/quit-installer.js`, `E/scripts/intel-macos-vm/guest_credential.py` | Foreground installer state, host installer quit and preset credential scope | `vm-fusion-installer`, `vm-fusion-base-identity`, `env-fusion-console`, `env-fusion-install`, `env-fusion-host-installer` |
| `E/scripts/intel-macos-vm/drive-workstation-input.py`, `E/scripts/intel-macos-vm/watch-workstation-console.py`, `E/scripts/intel-macos-vm/recognize-screen.swift` | Console-driven Gureum recovery and observation | `env-fusion-input`, `env-fusion-watch` |
| `E/scripts/check.sh`, `E/tests/check.Dockerfile`, `E/tests/run.sh` | Internal test launcher, isolation and scheduling | `env-setup-check`, `env-setup-check-schedule` |
| `E/tests/tunnel-ui-check.sh` | Isolated live GOST and Chromium verifier | `env-tunnel-check` |
| `E/tests/auth-prompt-test.sh`, `E/tests/bootstrap-remote.sh`, `E/tests/bootstrap-runtime.sh`, `E/tests/bootstrap-static.sh`, `E/tests/diagnostic-upload-test.py`, `E/tests/options-test.py`, `E/tests/preparation-safety-test.sh`, `E/tests/setup-sdk-test.mts`, `E/tests/startup-overlap-test.sh` | Bootstrap and startup evidence | evidence: `setup-remote-install`, `setup-preparation-lifecycle`, `tailnet-authentication`, `tailnet-readiness`, `setup-sdk-operations` |
| `E/tests/gureum-activation-test.sh`, `E/tests/gureum-activation-test.swift`, `E/tests/installer-recovery-test.py`, `E/tests/iterm2-test.py`, `E/tests/macos-setup-test.py`, `E/tests/macos-fake-tools.py`, `E/tests/managed-j-runtime.sh`, `E/tests/preinstalled-tools-test.py` | Workstation assertions and fake host tools | evidence: `setup-hangul-activation`, `setup-terminal-preferences`, `setup-macos-recovery`, `setup-managed-launcher`, `setup-reused-tools` |
| `E/tests/browser-configuration-test.py`, `E/tests/chrome-extension-test.mjs`, `E/tests/portable-browser-test.py`, `E/tests/tailnet-dns-test.sh`, `E/tunnel-ui/test/browser.test.mjs`, `E/tunnel-ui/test/policy.test.mjs` | Browser, DNS and tunnel integration and policy evidence | evidence: `tailnet-browser-cache`, `tailnet-proxy-routing`, `tailnet-runtime`, `tunnel-owner-api`, `tunnel-persistence` |
| `E/tests/fusion-console-setup-test.py`, `E/tests/fusion-install-console-test.py`, `E/tests/vm-guest-test.py`, `E/tests/vm-orchestration-test.py` | Mocked guest, installer and orchestration assertions | evidence: `vm-fusion-installer`, `vm-guest-docker-isolation`, `vm-tart-lifecycle`, `vm-fusion-cache` |
| `E/tests/fixtures/dockerignore`, `E/tests/fixtures/gost.yaml` | Synthetic scanner/guest fixture data | excluded: fixture input, no shipped surface |
| `E/README.md`, `E/chrome-extension/README.md`, `E/docs/bootstrap.md`, `E/docs/intel-macos-vm.md`, `E/docs/portable-browser.md`, `E/docs/setup-sdk.md`, `E/docs/tailnet.md`, `E/docs/verification.md`, `E/docs/workstation.md` | Operator instructions; compared against code where relevant | excluded: documents |
| `E/docs/images/orbstack-01-launch.png`, `E/docs/images/orbstack-02-skip-update.png`, `E/docs/images/orbstack-03-welcome.png`, `E/docs/images/orbstack-04-ready.png` | OrbStack walkthrough captures | excluded: generated illustrations |
| `AGENTS.md`, `CONTRIBUTING.md`, `README.md`, `docs/AGENT_WORKFLOW.md`, `docs/COURSEWORK_DEVELOPMENT.md`, `docs/QUALITY_STANDARDS.md`, `docs/REPOSITORY_POLICY.md`, `docs/SUBMISSION_WORKFLOW.md` | Root guidance; not executable input | excluded: documents |

Project-local files under `coursework/` belong to the 16 coursework areas. Cross-cutting integration remains represented here by `repo-docker-privacy`, `repo-verifier-lifecycle` and `repo-pages-prefix`; this area does not restate each project's build, preview, VM or verification implementation. Third-party packages, container images, actions, browsers and host tools are inputs, not checked-in source in this scope. Materialized recipes, installer payloads and build outputs are generated at runtime; the checked-in generators and templates are in the table.

| Cross-area surface | Owning scope and linked contract |
| --- | --- |
| `coursework/<COURSE>/workflow.just` and each project's own CLI, API, UI, data and deployment | Each of the 16 coursework areas owns its feature and local verification specs. The repository tool imports these recipes via `env-course-recipes` without restating them. |
| `coursework/{B1-2,B4-1,B4-2,B5-1,B6-2,B6-3}/scripts/verify.sh` | Shared interruption and cleanup contract only: `repo-verifier-lifecycle`. The matching tests are listed in the review inventory. |
| Project `.dockerignore` and deployment build inputs | The project owns individual policies; the cross-project privacy probe is `repo-docker-privacy`. |
| B1-1 static runtime and B1-2 Pages build and router | Site implementation remains with B1-1/B1-2; `repo-pages-prefix`, `env-pages-job` and `env-pages-deploy` cover the Pages handoff. |

## Coverage reconciliation and second pass

The draft had 47 blocks in this area; the expanded inventory has 203 (156 new). The 182 paths in the primary table partition into 123 direct block links, 33 test/evidence links, 1 trivial editor configuration and 25 excluded non-source or generated inputs. The 669 paths owned by the coursework areas and the specification documents themselves are outside this denominator. Cross-area references above are not counted a second time.

The second pass compared the release and guest manifests, public command dispatches, CI callers, and test failure cases against the first table. It added separate review units for release staging, engine selection, live shortcut verification, cold-image cleanup, managed Colima ownership, desktop input, Intel boot and host-installer control, Fusion address and identity handling, prerequisite acquisition, and tunnel browser verification. It moved unresolved external-writer, consent and native rollback behavior to the inventory questions rather than treating it as tested. Test evidence and runtime verification are separate.

The later edge pass followed the same tracked paths down to public options, response statuses, file formats and background state. It added the tool selection matrix, dependency hooks, synthetic Docker probe command, precise request and response boundaries, release publication, DNS and Gureum limits, Tart diagnostic modes, native test scheduling and Intel Recovery discovery. It also promoted the Docker context probe from evidence-only to a directly specified verifier. Unproven live and cross-process behavior remains in the owner question table.

From the repository root, this inventory check must print nothing. It derives scope from the full baseline tree, excluding only `coursework/` and `spec/`. It detects omitted, duplicated, and surplus entries in the primary table for that revision.

```bash
comm -3 \
  <(git ls-tree -r --name-only 2099fdfbcba81ef53a2e04f8098efa62f0dd3c70 | grep -vE '^(coursework|spec)/' | LC_ALL=C sort) \
  <(awk -F '|' '/^Project-local files under/ {exit} /^\| `/ {print $2}' spec/coverage-env.md | \
      grep -oE '`[^`]+`' | tr -d '`' | sed 's#^E/#environment/codyssey-init/#' | LC_ALL=C sort)
```
