<!-- akb-spec:format:v1 -->

# E1 workstation and console labs: detailed assertions

Unreviewed extensions to [Introductory labs](introductory-labs.md). Evidence: [labs review inventory](review-inventory-labs.md).

## E1-1 Workstation

<!-- akb-spec:v1:labs-workstation-cli -->
E1-1 `lab.bash` must accept exactly one verb: `up`, `run`, `shell`, `status`, `down` or `reset`. `shell` must use interactive Compose execution; ordinary `down` must preserve lab volumes. `up` and `run` must default to 30 readiness attempts, reject invalid `LAB_READY_ATTEMPTS` before Docker, and wait one second between unsuccessful probes.
<!-- /akb-spec:v1:labs-workstation-cli -->

<!-- akb-spec:v1:labs-workstation-sequence -->
E1-1 `run` must run shell and permissions, nested Docker, custom image, storage, Git, and browser evidence steps in that order after readiness. It must stop at the first failed step and print overall success only after every step passes.
<!-- /akb-spec:v1:labs-workstation-sequence -->

<!-- akb-spec:v1:labs-workstation-compose -->
The privileged E1-1 workstation must run its nested Docker daemon with a project-owned named volume for `/var/lib/docker`, without mounting the host socket. Its two published HTTP ports, 8080 and 8081, must be bound to host loopback. Workstation source and the exercise bind-mount directory are distinct mounts.
<!-- /akb-spec:v1:labs-workstation-compose -->

<!-- akb-spec:v1:labs-workstation-browser-baseline -->
The E1-1 browser evidence command must require byte-for-byte equality with its committed screenshot in ordinary mode. A missing baseline must fail, and a mismatch must retain actual and expected images for inspection. Only `--update-golden` may replace the baseline.
<!-- /akb-spec:v1:labs-workstation-browser-baseline -->

## E1-2 Quiz

<!-- akb-spec:v1:labs-quiz-entry -->
E1-2 must run through the root Python wrapper and the package module entry point, with Python 3.10-compatible application source and no third-party runtime imports. Both entry points must reach the same console game.
<!-- /akb-spec:v1:labs-quiz-entry -->

<!-- akb-spec:v1:labs-quiz-state-shape -->
E1-2 saved state must be a JSON object containing a `quizzes` array and an optional or null `best_score`. Each quiz must provide a nonblank question, exactly four nonblank string choices and a non-Boolean integer answer from 1 to 4. A score must contain integer `correct` and `total` with `0 <= correct <= total`.
<!-- /akb-spec:v1:labs-quiz-state-shape -->

<!-- akb-spec:v1:labs-quiz-save-path -->
The E1-2 game must read and save `state.json` relative to its invocation directory, not relative to the package. The default initial quiz data must be resolved from the installed package when the working-directory save is missing.
<!-- /akb-spec:v1:labs-quiz-save-path -->

<!-- akb-spec:v1:labs-quiz-session-order -->
An E1-2 play session must take a snapshot of the existing ordered quiz list. It must accept an answer only for the current question, reject a result before completion, and reject additional answers after completion. An empty list must not create a session.
<!-- /akb-spec:v1:labs-quiz-session-order -->

<!-- akb-spec:v1:labs-quiz-backup-order -->
E1-2 must preserve an invalid save under `state.json.broken`, then the first unused numbered `.broken.N` path if needed. If it cannot preserve the invalid file, it must report the failure and stop rather than start a session that could overwrite it.
<!-- /akb-spec:v1:labs-quiz-backup-order -->

<!-- akb-spec:v1:labs-quiz-evidence-capture -->
E1-2 evidence capture must drive the selected revision's quiz in a temporary directory so it does not modify the user's state. It must wait for the expected prompt before sending the corresponding response, reject an incomplete scripted play, and record terminal output in an asciicast v2 at 100 by 30 columns and rows.
<!-- /akb-spec:v1:labs-quiz-evidence-capture -->

<!-- akb-spec:v1:labs-quiz-evidence-raster -->
E1-2 screenshot rasterization must consume the SVG manifest and render its listed SVGs using pinned resvg and font versions. Its manifest must retain the originating tag and revision and record each PNG's hash and associated SVG hash.
<!-- /akb-spec:v1:labs-quiz-evidence-raster -->

<!-- akb-spec:v1:labs-quiz-evidence-pipeline -->
The E1-2 screenshot pipeline must require a revision and run terminal capture, SVG rendering and PNG rasterization in that order. A stage failure must stop later stages and suppress the pipeline success message. The SVG manifest must preserve the capture revision and link each rendered SVG to the hash of its transcript.
<!-- /akb-spec:v1:labs-quiz-evidence-pipeline -->

<!-- akb-spec:v1:labs-quiz-evidence-verify -->
E1-2 submission verification must require an annotated tag, exact matching tag/commit/origin metadata and matching revisions and hashes for the listed evidence. It must run tests from a disposable extraction of the tag and complete the public-origin probe before reporting success. The VS Code screenshot check can only be waived through the explicit switch.
<!-- /akb-spec:v1:labs-quiz-evidence-verify -->

<!-- akb-spec:v1:labs-quiz-evidence-metadata -->
The E1-2 metadata refresh must accept an annotated tag only and resolve its commit and the current origin. It must complete the public-origin verification before replacing the stored public-origin snapshot and tag/revision/origin metadata.
<!-- /akb-spec:v1:labs-quiz-evidence-metadata -->

<!-- akb-spec:v1:labs-quiz-evidence-write-guard -->
E1-2's collaboration and annotated-tag publication utilities must stop before any remote write without explicit `--execute`, a clean local `main`, and equality between local `HEAD` and fetched `origin/main`. Presence of local verification artifacts alone must never authorize either command to publish.
<!-- /akb-spec:v1:labs-quiz-evidence-write-guard -->

<!-- akb-spec:v1:labs-quiz-evidence-venv -->
E1-2's environment setup must create or reset the local `.venv` using `PYTHON` when set, otherwise `python3`, without pip. The environment must add the local quiz source directory to its import path so that both gameplay and tests need no package download.
<!-- /akb-spec:v1:labs-quiz-evidence-venv -->

## E1-3 Mini NPU

<!-- akb-spec:v1:labs-npu-mac -->
E1-3 MAC must compute the sum of corresponding products, including signed values, with explicit nested loops. Incompatible matrix shapes must fail instead of truncating to a common prefix. This is a standard-library simulator, not a hardware inference interface.
<!-- /akb-spec:v1:labs-npu-mac -->

<!-- akb-spec:v1:labs-npu-json-groups -->
E1-3 JSON mode must load the working-directory `data.json` by default, requiring top-level object-valued `filters` and `patterns`. It must independently prepare groups of sizes 5, 13 and 25 with one valid Cross filter and one valid X filter per group; duplicate normalized labels invalidate that group without blocking other groups.
<!-- /akb-spec:v1:labs-npu-json-groups -->

<!-- akb-spec:v1:labs-npu-case-input -->
An E1-3 pattern case must use a `size_{N}_{id}` key, a prepared size, a square numeric `input` and a supported `expected` label. Boolean cells are not numeric. Labels are trimmed and case-insensitive: `+` and `cross` mean Cross, and `x` means X.
<!-- /akb-spec:v1:labs-npu-case-input -->

<!-- akb-spec:v1:labs-npu-timing-sizes -->
E1-3 manual mode must time only size 3. JSON mode must print 3, 5, 13 and 25 in that order, using the loaded Cross matrix for both benchmark operands when present or generated Cross matrices otherwise. The operations column must count `N * N` per call, not sum the ten repetitions.
<!-- /akb-spec:v1:labs-npu-timing-sizes -->

<!-- akb-spec:v1:labs-npu-cli -->
E1-3 must retry menu input until mode 1 or 2 is selected. JSON mode must report filter loading, all case results, performance and the summary in that order. The summary must include total, passed and failed counts and identify unsuccessful cases.
<!-- /akb-spec:v1:labs-npu-cli -->

## Exercise checks and console output details

<!-- akb-spec:v1:labs-workstation-permission-evidence -->
The E1-1 file exercise must verify that copying preserves content and source, moving removes the old path while preserving content, and explicit deletion removes the copy. The permission exercise must verify file mode changes 0600 to 0644 and directory mode changes 0700 to 0755 before reporting its step complete.
<!-- /akb-spec:v1:labs-workstation-permission-evidence -->

<!-- akb-spec:v1:labs-workstation-image-evidence -->
The E1-1 custom image exercise must check its title label and configured health probe, wait for a healthy nested web container, then check the expected custom page on the mapped port. A container that merely starts is not sufficient.
<!-- /akb-spec:v1:labs-workstation-image-evidence -->

<!-- akb-spec:v1:labs-workstation-git-scope -->
The E1-1 Git exercise must set the injected name and email and `main` as the default branch only in the disposable workstation's Git configuration, with `/workspace` as the sole configured `safe.directory` value there. It must report failure if the project has no origin. It must inspect origin metadata without a remote request.
<!-- /akb-spec:v1:labs-workstation-git-scope -->

<!-- akb-spec:v1:labs-quiz-console-choice -->
E1-2 must map menu choices 1-5 to play, add, list, best score and exit, respectively. An answer selection must use one-based choice indices. During play, each submitted valid answer must show correct/incorrect feedback and both the answered count and correct count before the next prompt.
<!-- /akb-spec:v1:labs-quiz-console-choice -->

<!-- akb-spec:v1:labs-quiz-atomic-save -->
An E1-2 save must write the full UTF-8 JSON state to a sibling temporary file before replacing the prior state. A write or replacement failure must leave the game dirty and keep its in-memory updates usable for the final retry. This claim does not promise simultaneous writer support or crash durability.
<!-- /akb-spec:v1:labs-quiz-atomic-save -->

<!-- akb-spec:v1:labs-quiz-evidence-origin-auth -->
E1-2 public-origin checking must reject non-HTTP(S) origins and embedded user information before launching its Git client. The probe must not mount host credentials, consult credential helpers or prompt. When checking an annotated tag, success requires a returned peeled tag entry equal to the locally resolved commit.
<!-- /akb-spec:v1:labs-quiz-evidence-origin-auth -->

<!-- akb-spec:v1:labs-npu-row-retry -->
E1-3 manual mode must accept three whitespace-separated numbers per row and retain already accepted rows when a later row is rejected. It must read filter A, filter B and then the pattern, before running either score comparison or performance measurement.
<!-- /akb-spec:v1:labs-npu-row-retry -->
