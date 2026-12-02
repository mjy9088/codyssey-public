<!-- akb-spec:format:v1 -->

# E1 workstation lab, quiz, and matrix simulator

[Review inventory](review-inventory.md)

## Docker workstation lab

<!-- akb-spec:v1:lab-dind-lifecycle -->
The E1-1 lab must run Compose from its own directory. `up` and `run` must wait for the nested daemon for a bounded number of attempts, and readiness exhaustion must report the Compose status. `status` must query that same Compose project.
<!-- /akb-spec:v1:lab-dind-lifecycle -->

<!-- akb-spec:v1:lab-dind-reset -->
The E1-1 lab's `reset` must require the exact `RESET` confirmation before removing containers and lab volumes. It must not request removal of images.
<!-- /akb-spec:v1:lab-dind-reset -->

<!-- akb-spec:v1:lab-workstation-exercises -->
The E1-1 lab must exercise file operations and permissions, verify the nested container lifecycle, and configure Git identity in the disposable workstation. Each exercise must check its outcomes rather than treat command execution alone as success.
<!-- /akb-spec:v1:lab-workstation-exercises -->

<!-- akb-spec:v1:lab-container-storage -->
The E1-1 storage exercise must demonstrate that a host-side edit appears through the nested web container's read-only bind mount and that data in a named volume survives container recreation.
<!-- /akb-spec:v1:lab-container-storage -->

<!-- akb-spec:v1:lab-browser-evidence -->
The E1-1 browser exercise must check the custom NGINX page through the mapped port, use the pinned Chromium renderer to capture a screenshot including the address bar, and compare the result against the committed baseline in ordinary verification.
<!-- /akb-spec:v1:lab-browser-evidence -->

## Quiz and matrix exercises

<!-- akb-spec:v1:quiz-console -->
The E1-2 quiz console must offer play, list, add, best score, and exit. It must show progress during play and retry invalid numeric selections, empty quiz fields, and out-of-range answers during quiz creation.
<!-- /akb-spec:v1:quiz-console -->

<!-- akb-spec:v1:quiz-scoring -->
The E1-2 quiz must compute a result after all questions have been answered and preserve the better best score. Accuracy determines the better score first, then the number of correct answers breaks ties.
<!-- /akb-spec:v1:quiz-scoring -->

<!-- akb-spec:v1:quiz-state -->
The E1-2 quiz must persist quizzes and best score in UTF-8 JSON and start from bundled quiz data when saved state is missing. A state file with malformed JSON or an invalid game structure must be preserved under a new backup name rather than overwrite an earlier backup.
<!-- /akb-spec:v1:quiz-state -->

<!-- akb-spec:v1:quiz-save-recovery -->
The E1-2 quiz must report a failed save without marking changes as saved. Interrupted input must attempt to save pending changes before exiting.
<!-- /akb-spec:v1:quiz-save-recovery -->

<!-- akb-spec:v1:quiz-terminal-evidence -->
The E1-2 evidence tools must preserve prompts and echoed input in normalized transcripts, split complete menu sessions, and reject incomplete sessions. The terminal SVG renderer must escape transcript text and size the result for the content.
<!-- /akb-spec:v1:quiz-terminal-evidence -->

<!-- akb-spec:v1:quiz-origin-check -->
The E1-2 public-origin verifier must default to a digest-pinned Git client image and check the selected origin's HEAD and main ref. When a tag is specified, it must query both the tag and its dereferenced target and supply the expected local revision for comparison.
<!-- /akb-spec:v1:quiz-origin-check -->

<!-- akb-spec:v1:npu-manual -->
The E1-3 simulator must let a user enter three matrices in manual mode, retry malformed rows, and report both multiply-accumulate scores and the higher-scoring label. Scores within the tie tolerance must report `UNDECIDED`.
<!-- /akb-spec:v1:npu-manual -->

<!-- akb-spec:v1:npu-json-cases -->
The E1-3 JSON exercise must validate square numeric matrices and normalize the supported Cross and X labels. Each valid case must report both scores, the decision, the expectation, and its pass or fail status; a malformed individual case must not prevent evaluation of the other cases.
<!-- /akb-spec:v1:npu-json-cases -->

<!-- akb-spec:v1:npu-performance -->
The E1-3 performance table must report matrix size, average MAC time in milliseconds across ten calls per size, and the number of multiply-accumulate operations. The measured interval must cover the calls, not interactive input.
<!-- /akb-spec:v1:npu-performance -->
