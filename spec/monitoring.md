<!-- akb-spec:format:v1 -->

# B4 monitoring and resource labs

[Review inventory](review-inventory.md)

<!-- akb-spec:v1:monitor-service-check -->
The B4-1 monitor must fail when the configured process is absent or the configured TCP port is not listening. An inactive firewall must produce a warning rather than stop health sampling.
<!-- /akb-spec:v1:monitor-service-check -->

<!-- akb-spec:v1:monitor-samples -->
The B4-1 monitor must append timestamped PID, CPU, memory, and disk usage samples to its log and warn when the corresponding resource thresholds are exceeded.
<!-- /akb-spec:v1:monitor-samples -->

<!-- akb-spec:v1:monitor-log-rotation -->
The B4-1 monitor must rotate a log at its configured size threshold before adding the next sample, retaining at most ten numbered generations in the rotation.
<!-- /akb-spec:v1:monitor-log-rotation -->

<!-- akb-spec:v1:monitor-statistics -->
The B4-1 report command must produce sample count and average, minimum, and maximum resource usage from the supplied log. A malformed nonblank record must fail the report rather than produce statistics from a partial dataset.
<!-- /akb-spec:v1:monitor-statistics -->

<!-- akb-spec:v1:monitor-private-verifier -->
The B4-1 verification wrapper must route a supplied private archive to the private verifier and propagate its failure. Explicit synthetic verification must remain synthetic. Unsafe private input and evidence paths must be rejected before Docker work.
<!-- /akb-spec:v1:monitor-private-verifier -->

<!-- akb-spec:v1:resources-process-sampling -->
The B4-2 process monitor must sample CPU percentage, resident memory, state, and thread count for a PID and append the measurements to the requested log. It must accept a process name containing parentheses, reject malformed sampling intervals, and stop sampling when the original process is gone.
<!-- /akb-spec:v1:resources-process-sampling -->

<!-- akb-spec:v1:resources-deadline -->
The B4-2 supervisor must record a deadline when its child runs past the requested bound and terminate it, escalating from TERM to KILL after the grace period as needed. It must return the child's wait status.
<!-- /akb-spec:v1:resources-deadline -->

<!-- akb-spec:v1:resources-comparison-lab -->
The B4-2 synthetic verification lab must run and distinguish before and after cases for memory growth, CPU saturation, and deadlock. It must distinguish application memory-policy termination from kernel OOM, watchdog termination from normal CPU completion, and blocked peer locks from the completing single-thread control.
<!-- /akb-spec:v1:resources-comparison-lab -->

<!-- akb-spec:v1:resources-private-routing -->
The B4-2 verification wrapper must route a supplied private archive to the private observation path and preserve explicit synthetic mode. It must reject unsafe private input and evidence paths before invoking Docker and propagate a failed observation.
<!-- /akb-spec:v1:resources-private-routing -->

<!-- akb-spec:v1:resources-private-evidence -->
The B4-2 private result checker must require a successful run with matching run and input identity and all six case completions. It must reject blocked observations, timeouts, stale case identities, and missing case markers.
<!-- /akb-spec:v1:resources-private-evidence -->
