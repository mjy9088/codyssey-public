<!-- akb-spec:format:v1 -->

# B4 monitoring and B5 simulators: detailed assertions

Unreviewed extensions to [Monitoring](monitoring.md) and [In-memory tools](in-memory-tools.md). Evidence: [labs review inventory](review-inventory-labs.md).

## B4 Monitoring and resource observation

<!-- akb-spec:v1:labs-monitor-defaults -->
The B4-1 monitor must default to process pattern `agent-app`, TCP port 15034, disk path `/`, and `/var/log/agent-app/monitor.log`; the corresponding environment settings must override those inputs when nonempty.
<!-- /akb-spec:v1:labs-monitor-defaults -->

<!-- akb-spec:v1:labs-monitor-thresholds -->
B4-1 must measure system CPU utilization across a one-second window, system memory from available versus total memory, and used space on the filesystem of the configured path. Defaults must warn strictly above 20 percent CPU, 10 percent memory and 80 percent disk, independently of one another.
<!-- /akb-spec:v1:labs-monitor-thresholds -->

<!-- akb-spec:v1:labs-monitor-log-format -->
Each B4-1 sample must record local wall time at second precision, the selected PID and `CPU`, `MEM` and `DISK_USED` percentages on one line, appended to the active log and echoed to standard output. Warnings must be separate from the persisted sample line.
<!-- /akb-spec:v1:labs-monitor-log-format -->

<!-- akb-spec:v1:labs-monitor-report-input -->
B4-1 report input must come from the first positional path, falling back to the monitor log environment setting and then the default path. An unreadable file or a file without a measurement must fail rather than print a zero-sample success. Statistics are printed to one decimal place.
<!-- /akb-spec:v1:labs-monitor-report-input -->

<!-- akb-spec:v1:labs-resources-sample-identity -->
B4-2 process sampling must identify the requested positive PID by its Linux start time before reading measurements. It must stop when a subsequent iteration no longer sees the original start time rather than knowingly switch to a reused PID.
<!-- /akb-spec:v1:labs-resources-sample-identity -->

<!-- akb-spec:v1:labs-resources-sample-format -->
B4-2 `monitor.sh PID LOG [COUNT [INTERVAL]]` must default to 10 samples and 0.25 seconds between iterations. It must reject nonpositive PIDs or counts and malformed or negative intervals. Each emitted sample must carry UTC time, system uptime, PID, CPU percentage, RSS in KiB, process state and thread count.
<!-- /akb-spec:v1:labs-resources-sample-format -->

<!-- akb-spec:v1:labs-resources-marker -->
The B4-2 supervisor must refuse to launch a child if its deadline marker already exists. Ordinary child exit, including a child returning 124 on its own, must not be mistaken for a watchdog deadline. The wrapper must return the result of waiting for the child.
<!-- /akb-spec:v1:labs-resources-marker -->

<!-- akb-spec:v1:labs-observation-paths -->
Each B4 private verifier must reject relative archive/evidence paths and symlink path components before starting Docker. Public-checkout paths must be blocked except for the project-specific ignored input and evidence paths. Each run must use a fresh owner-only evidence directory, not reuse an earlier run's files.
<!-- /akb-spec:v1:labs-observation-paths -->

<!-- akb-spec:v1:labs-observation-input-bound -->
Both B4 supplied-input entry points must reject anything other than a regular archive file of at most 50 MiB before starting Docker or private verification.
<!-- /akb-spec:v1:labs-observation-input-bound -->

<!-- akb-spec:v1:labs-observation-synthetic-result -->
B4-2 synthetic verification must require both a successful exit and memory, CPU, deadlock and overall synthetic success evidence. The VM path must additionally require its guest completion marker. The Docker and VM workload timeout arguments must be 60 and 120 seconds respectively.
<!-- /akb-spec:v1:labs-observation-synthetic-result -->

<!-- akb-spec:v1:labs-resources-case-proof -->
The B4-2 private result checker must require exactly one matching begin marker, one completion marker and exactly one case-end marker for each of the six named cases. Each case-end marker must report at least two samples and zero survivors; a run that ends successfully without that evidence must fail checking.
<!-- /akb-spec:v1:labs-resources-case-proof -->

## B5 Mini Redis and Mini Git

<!-- akb-spec:v1:labs-redis-ttl -->
Mini Redis TTL must return `-2` for a missing or expired key, `-1` for a live key without a deadline, and the whole remaining seconds rounded down otherwise. Expiry is checked against monotonic time on access; a key at its deadline is already expired.
<!-- /akb-spec:v1:labs-redis-ttl -->

<!-- akb-spec:v1:labs-redis-expire-replace -->
Mini Redis `EXPIRE` must return `0` for a missing key and `1` for a live key; a positive duration replaces the live deadline and a nonpositive duration removes the key immediately. An unrepresentable deadline must be rejected before changing the existing expiry.
<!-- /akb-spec:v1:labs-redis-expire-replace -->

<!-- akb-spec:v1:labs-redis-expiry-bound -->
The Mini Redis store must compact stale expiry records when the heap exceeds the larger of 64 and twice the number of live expiries at the cleanup boundary. Compaction must preserve each current date and never revive or delete a key due to an obsolete record.
<!-- /akb-spec:v1:labs-redis-expiry-bound -->

<!-- akb-spec:v1:labs-redis-memory-limit -->
Changing Mini Redis `maxmemory` must reject negative limits without changing the previous limit, purge expired entries, and evict least-recently-used live entries until a positive limit is met. `INFO memory` must report the live byte total, configured limit and cumulative evictions; expiry and explicit deletion do not count as evictions.
<!-- /akb-spec:v1:labs-redis-memory-limit -->

<!-- akb-spec:v1:labs-redis-structures -->
Mini Redis must use its lab hash map, doubly linked list and min-heap for indexed storage, recency and deadlines. Resizing or deleting a colliding map entry must preserve the others, recency promotion must not require a scan of the list, and the heap must pop the earliest deadline first, with key as tie-breaker.
<!-- /akb-spec:v1:labs-redis-structures -->

<!-- akb-spec:v1:labs-minigit-init -->
Mini Git `init` must reject a blank author and otherwise reset branch, commit and search state to an empty `main`. IDs must be monotonically allocated hexadecimal sequence values padded to at least ten digits, not reused when the same session is reinitialized.
<!-- /akb-spec:v1:labs-minigit-init -->

<!-- akb-spec:v1:labs-minigit-merge -->
Mini Git merge must reject an unknown branch or a merge where either tip is absent or the tips are identical. On success the current tip is first parent and the target tip second; only the current branch advances.
<!-- /akb-spec:v1:labs-minigit-merge -->

<!-- akb-spec:v1:labs-minigit-sort -->
Mini Git `log --sort-by=date` must order ascending by ISO timestamp then commit ID. `log --sort-by=author` must use case-folded author first, then the same timestamp and ID tie-breakers. These modes cover all stored commits, not only the selected branch.
<!-- /akb-spec:v1:labs-minigit-sort -->

<!-- akb-spec:v1:labs-minigit-index -->
Mini Git search must use an index of case-folded whitespace-delimited message tokens or case-folded complete authors, not a history scan or a substring match. A commit must appear at most once for a token even if the token repeats; matching commits are returned in recording order.
<!-- /akb-spec:v1:labs-minigit-index -->

<!-- akb-spec:v1:labs-minigit-path-identity -->
Mini Git paths must traverse parent links in either direction. An identical known start and end must produce the one-element path; an unknown endpoint must still be an error even when both inputs name the same unknown ID.
<!-- /akb-spec:v1:labs-minigit-path-identity -->

<!-- akb-spec:v1:labs-simulator-delivery -->
B5-1 and B5-2 must start each REPL with fresh process-local state. Neither Compose REPL may need a mounted repository, an external datastore, or a network service for ordinary commands.
<!-- /akb-spec:v1:labs-simulator-delivery -->

## Observation containment and simulator edge cases

<!-- akb-spec:v1:labs-observation-runtime-isolation -->
B4 supplied input must enter the stopped, network-disabled runner only after image build and runner creation, not as image build input or a host mount. The private launchers must deliver it through an ephemeral guest initramfs without a guest network device. Teardown must attempt to remove the runner, leaving private evidence in the per-run directory.
<!-- /akb-spec:v1:labs-observation-runtime-isolation -->

<!-- akb-spec:v1:labs-observation-wrapper-deadline -->
The B4-1 and B4-2 supplied-input wrappers must bound attached execution to 180 and 300 seconds respectively, with a 15-second kill grace. They must preserve owner-only raw and CR-normalized serial logs. Nonzero execution or missing positive guest evidence must fail instead of printing the corresponding private success marker.
<!-- /akb-spec:v1:labs-observation-wrapper-deadline -->

<!-- akb-spec:v1:labs-monitor-private-ready -->
The B4-1 private guest must require the supplied process's readiness log and local TCP listener, at least five successful setup steps, and a non-root process identity before declaring success. An absent file or more than one extracted matching guest executable must not be treated as a successful run.
<!-- /akb-spec:v1:labs-monitor-private-ready -->

<!-- akb-spec:v1:labs-resources-input-identity -->
B4-2 must refuse to boot the private observation guest if the archive is missing or its SHA-256 does not match the expected run input. The guest must check the input digest again before emitting its begin marker and preserve the same run ID and input digest in completion evidence.
<!-- /akb-spec:v1:labs-resources-input-identity -->

<!-- akb-spec:v1:labs-redis-cli-presentation -->
Mini Redis must accept its command names without case sensitivity and `KEYS` with no arguments. Empty key enumeration must print `(empty array)` and nonempty enumeration must number escaped keys from one without promising a stable order. Blank lines produce no output; `exit`, `quit` or EOF ends the REPL without another command result.
<!-- /akb-spec:v1:labs-redis-cli-presentation -->

<!-- akb-spec:v1:labs-redis-read-recency -->
Mini Redis `EXISTS`, `DBSIZE`, `KEYS`, `INFO memory` and `TTL` may purge expired keys but must not promote surviving keys in eviction order. In contrast, `GET` of a live key, including a stored empty string, must promote it. Reading a missing key must not change survivor recency.
<!-- /akb-spec:v1:labs-redis-read-recency -->

<!-- akb-spec:v1:labs-minigit-topological-ready -->
Mini Git default log must choose among currently parent-ready commits by ISO timestamp then ID and must include commits across all branches. A cyclic or incomplete parent graph passed to the topological routine must fail rather than silently print a partial log.
<!-- /akb-spec:v1:labs-minigit-topological-ready -->

<!-- akb-spec:v1:labs-minigit-ancestor-order -->
Mini Git `ancestors` must exclude the starting commit and enumerate its parent graph depth first in stored parent order, suppressing duplicates when branches converge. A root commit has no ancestors; an unknown ID is an error, not an empty result.
<!-- /akb-spec:v1:labs-minigit-ancestor-order -->

<!-- akb-spec:v1:labs-minigit-stable-sort -->
The Mini Git manual merge sort must return a new ordered list without altering the input sequence, preserve input order among equal keys, and avoid delegation to library sorting or graph algorithms for the exercise.
<!-- /akb-spec:v1:labs-minigit-stable-sort -->
