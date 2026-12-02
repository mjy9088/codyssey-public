<!-- akb-spec:format:v1 -->

# Coursework workflow and verification boundaries

Unreviewed assertions. These are lab contracts, not instructions to execute projects, private input or deployment. Evidence: [labs review inventory](review-inventory-labs.md).

<!-- akb-spec:v1:labs-workflow-entries -->
Each coursework project's `workflow.just` must expose `demo` and `check` for that project from its own directory. These recipes must keep the project's input paths and runtime working directory local to the project rather than requiring callers to run from the monorepo root.
<!-- /akb-spec:v1:labs-workflow-entries -->

<!-- akb-spec:v1:labs-guest-verification -->
The B-series VM verification entry points must boot the lab kernel and initramfs with QEMU and use guest initialization rather than substituting a host test run. Guest networking and completion conditions are lab-specific. In B2-1, the wrapper must require the guest boot and test-pass serial markers before reporting success.
<!-- /akb-spec:v1:labs-guest-verification -->

<!-- akb-spec:v1:labs-workstation-verifier -->
The E1-1 Docker verifier must stage only the workstation lab inputs in a fresh directory and disable the preview port mappings. It must use isolated synthetic Git context and remove its own Compose resources and staging directory, treating failed resource cleanup as failure even after successful exercises.
<!-- /akb-spec:v1:labs-workstation-verifier -->

<!-- akb-spec:v1:labs-npu-verifier -->
The E1-3 Docker verifier must accept only the default or explicit `docker` mode. Its build and verification run must disable networking, and the run must have a read-only filesystem except for temporary `/tmp`. On exit it must attempt to remove its own container and image.
<!-- /akb-spec:v1:labs-npu-verifier -->

## Project-specific verification gates

<!-- akb-spec:v1:labs-portfolio-verify-snapshot -->
B1-1 verifier snapshot replacement must be explicitly requested with `UPDATE_SNAPSHOTS=1` in Docker mode. Invalid update values and VM or all-mode update requests must fail before starting Compose. Snapshot artifacts may be copied back only after a successful Docker test run.
<!-- /akb-spec:v1:labs-portfolio-verify-snapshot -->

<!-- akb-spec:v1:labs-browser-verify-artifacts -->
The B1-1 and B1-2 Docker/VM browser verifiers must reserve a per-mode artifact directory, moving an older directory aside rather than overwriting it. They must copy browser evidence from the named runner even when its tests fail and attempt to save service logs and remove the runner and project on exit.
<!-- /akb-spec:v1:labs-browser-verify-artifacts -->

<!-- akb-spec:v1:labs-workshop-verify-topology -->
B1-2 Compose verification must wait for both Firebase and the selected web or VM service before starting the browser suite, using a 240-second readiness bound. The browser base URL must name that selected service; VM verification must also fetch the guest-proof response.
<!-- /akb-spec:v1:labs-workshop-verify-topology -->

<!-- akb-spec:v1:labs-budget-verify-failure -->
B2-1 VM verification must keep the QEMU exit status distinct from textual proof. A nonzero run must fail even with positive markers. For a zero exit, missing boot or test-pass markers, or the presence of a test-failure marker, must fail the verifier.
<!-- /akb-spec:v1:labs-budget-verify-failure -->

<!-- akb-spec:v1:labs-text-git-verify-guest -->
B2-2 guest verification must require a zero guest-run status and an exact `VM-CHECK-PASS` line after stripping carriage returns. Neither a successful process exit alone nor a positive marker from a failed run is evidence of a completed Git exercise.
<!-- /akb-spec:v1:labs-text-git-verify-guest -->

<!-- akb-spec:v1:labs-draft-verify-offline -->
B3-2 Docker verification must run its test service, then demonstrate a fixture PR with `api_requests=0` and a How to Test section. It must fail if the dirty-repository API command can succeed without the network opt-in.
<!-- /akb-spec:v1:labs-draft-verify-offline -->

<!-- akb-spec:v1:labs-redis-verify-lifecycle -->
B5-1 `all` verification must run Docker first, attempt removal of that mode's Compose project and local images, and only then start VM verification. A signal while a Compose child is active must stop and reap that child, attempt project cleanup, and return 130 for INT or 143 for TERM.
<!-- /akb-spec:v1:labs-redis-verify-lifecycle -->

<!-- akb-spec:v1:labs-redis-verify-guest -->
B5-1 VM verification must require a zero guest-run status, an exact `VM-TEST-SUCCESS` line after carriage-return normalization and no `VM-TEST-FAILURE:` record.
<!-- /akb-spec:v1:labs-redis-verify-guest -->

<!-- akb-spec:v1:labs-redis-verify-transcript -->
B5-1 Docker verification must check the executable REPL after its unit suite. For the supplied quoted-value fixture it must require both the returned quoted value and the expected nineteen-byte key-plus-value total before reporting success.
<!-- /akb-spec:v1:labs-redis-verify-transcript -->

<!-- akb-spec:v1:labs-minigit-verify-guest -->
B5-2 VM verification must require guest completion and evidence that the real REPL both initialized a repository and rejected an unknown branch. A process exit without the expected guest and CLI output must not count as a successful simulator run.
<!-- /akb-spec:v1:labs-minigit-verify-guest -->

<!-- akb-spec:v1:labs-sql-verify-guest -->
B6-1 VM verification must check both `VM-CHECK-PASS` and `SQL-CHECK-PASS` output before declaring success. The former proves guest completion and the latter distinguishes a completed SQL check from boot alone.
<!-- /akb-spec:v1:labs-sql-verify-guest -->

<!-- akb-spec:v1:labs-library-verify-order -->
B6-2 and B6-3 verification must run Python checks before the Docker browser suite in `docker` and `all` modes. `all` must attempt Docker teardown before starting the VM browser suite; `vm` alone must use the guest service and fetch its proof without rerunning the separate Python check. Failure in the Python check, browser run, or required guest proof must stop later stages.
<!-- /akb-spec:v1:labs-library-verify-order -->

<!-- akb-spec:v1:labs-quiz-verify-container -->
The E1-2 Docker verification container must run as UID and GID 65532, network disabled and root filesystem read-only, with writable temporary scratch only. A suite failure must propagate without printing the verifier's success message. Exit must attempt removal of the named test container and image.
<!-- /akb-spec:v1:labs-quiz-verify-container -->
