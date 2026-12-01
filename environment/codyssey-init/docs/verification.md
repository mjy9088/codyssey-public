# Verify Codyssey environment setup

From the repository root, run `sh environment/codyssey-init/scripts/check.sh` with Node.js, Python 3.10+ and Docker. It checks syntax, application bundle fixtures and VM orchestration. Guest command fixtures run in a read-only Linux container without network or a Docker socket. On macOS, add `--native-python` to run the Swift activation simulation and native installer fixtures. No VM or real preference changes are involved.

On a machine that can fetch the pinned setup-c source, `sh init.sh --list` checks real SDK composition without applying tasks. `sh scripts/check-init.sh` separately tests the root transport offline.

## Terminal typing check

From `environment/codyssey-init` in a disposable macOS desktop with Gureum, Swift, and the [bootstrap prerequisites](../README.md#requirements):

```sh
bash scripts/verify-macos-vm.sh --disposable --input-desktop
```

Choose Allow if prompted. The test checks actual Hangul composition, Control-Space to Latin, and Control-Space back to Hangul. It changes the disposable user's input settings. On Apple Silicon, `bash scripts/run-tart-input-check.sh BASE_VM` makes a disposable Tart clone and drives the same test via loopback VNC. Use a reviewed stopped base with Guest Agent and a logged-in desktop.

## VM check scope and cleanup

Use the [Intel Fusion guide](intel-macos-vm.md) or run `bash scripts/create-macos-vm.sh --image SOURCE --workstation` from `environment/codyssey-init` with a reviewed Tart base and Guest Agent. The guest needs Node.js 22+ with npm, Python 3.10+, Swift, Chrome, preinstalled Gureum, and access to the pinned setup-c source. If using an approved mirror, configure it in the guest environment, not in the host payload.

The workstation check applies setup-c workstation tasks and verifies the live Gureum source. Use the typing check for physical input validation. To build a separate stopped base with the classroom apps but no Gureum activation, use `bash scripts/create-preinstalled-macos-image.sh --image SOURCE --name BASE`.

The default VM route provisions a dedicated test Docker engine and checks that setup-c's default Tailnet reaches `NeedsLogin` without authenticating. It refuses pre-existing project data or an occupied SOCKS port, removes only the test project, and stops the guest engine before stopping the VM. It does not test Tailnet login or proxy routing. Existing source VMs are unchanged; the verification clone is retained by default.
