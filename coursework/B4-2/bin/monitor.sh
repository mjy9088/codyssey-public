#!/bin/sh
set -eu
test "$#" -ge 2 && test "$#" -le 4 || {
  echo "Usage: $0 PID LOG [COUNT [INTERVAL]]" >&2
  exit 2
}
pid=$1
log=$2
count=${3:-10}
interval=${4-0.25}
case "$pid:$count" in *[!0-9:]*|:*|*:) echo 'PID and COUNT must be positive integers' >&2; exit 2 ;; esac
test "$pid" -gt 0 && test "$count" -gt 0 || exit 2
case "$interval" in
  ''|*[!0-9.]*|*.*.*|.) echo 'INTERVAL must be a non-negative decimal number of seconds' >&2; exit 2 ;;
esac
export LC_ALL=C
mkdir -p "$(dirname "$log")"
ticks_per_second=$(getconf CLK_TCK)
page_size=$(getconf PAGESIZE)
start=
previous_elapsed=0
previous_ticks=0
i=0
while test "$i" -lt "$count"; do
  # Read the process fields together; spawning ps for each sample competes with
  # the short-lived process on the guest's single vCPU.
  sample=$(awk -v hz="$ticks_per_second" -v page="$page_size" -v start="$start" \
    -v before="$previous_elapsed" -v previous_ticks="$previous_ticks" '
    FILENAME == ARGV[1] { elapsed = $1; next }
    {
      if (!sub(/^.*\) /, "") || NF < 22 || $20 !~ /^[0-9]+$/) next
      if (start != "" && $20 != start) exit 1
      ticks = $12 + $13
      cpu = start != "" && elapsed > before ? 100 * (ticks - previous_ticks) / hz / (elapsed - before) : 0
      printf "%s %.0f %s %.1f %.0f %s %s\n", $20, ticks, elapsed, cpu, $22 * page / 1024, $1, $18
    }
  ' /proc/uptime "/proc/$pid/stat" 2>/dev/null) || sample=
  if test -z "$sample"; then
    test "$i" -ne 0 || { echo "process not found: $pid" >&2; exit 1; }
    break
  fi
  read -r start previous_ticks elapsed cpu rss state threads <<EOF
$sample
EOF
  previous_elapsed=$elapsed
  timestamp=$(date -u '+%Y-%m-%dT%H:%M:%SZ')
  printf 'timestamp=%s elapsed=%s pid=%s cpu_pct=%s rss_kb=%s state=%s threads=%s\n' \
    "$timestamp" "$elapsed" "$pid" "$cpu" "$rss" "$state" "$threads" | tee -a "$log"
  i=$((i + 1))
  sleep "$interval"
done
