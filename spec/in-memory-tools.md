<!-- akb-spec:format:v1 -->

# B5 in-memory Redis and Git simulators

[Review inventory](review-inventory.md)

<!-- akb-spec:v1:redis-cli -->
The Mini Redis REPL must provide `SET`, `GET`, `DEL`, `EXISTS`, `DBSIZE`, `KEYS`, `CONFIG SET maxmemory`, `INFO memory`, `EXPIRE`, and `TTL`. It must accept quoted values, escape nonprintable output, and return command errors without terminating the session.
<!-- /akb-spec:v1:redis-cli -->

<!-- akb-spec:v1:redis-key-value -->
Mini Redis must store string values in memory, return a nil result for a missing key, and keep existence, enumeration, and size consistent with writes and deletes.
<!-- /akb-spec:v1:redis-key-value -->

<!-- akb-spec:v1:redis-expiration -->
Mini Redis must remove expired keys from use and clear a key's expiry when its value is overwritten. Deleting a key or expiring it immediately must clear its old expiry; a superseded deadline must never remove the replacement value.
<!-- /akb-spec:v1:redis-expiration -->

<!-- akb-spec:v1:redis-memory -->
Mini Redis must account for memory using UTF-8 byte lengths and use least-recently-used eviction when a positive limit requires it. Reading an existing live key must refresh its recency. A write too large for the limit must preserve the existing value; a limit of zero must permit unlimited writes.
<!-- /akb-spec:v1:redis-memory -->

<!-- akb-spec:v1:mini-git-cli -->
Mini Git must accept case-insensitive `init`, `branch`, `switch`, `commit`, `merge`, `log`, `path`, `ancestors`, and `search` commands with quoted arguments where applicable. Bad arguments and unknown commands must report an error without leaving the session.
<!-- /akb-spec:v1:mini-git-cli -->

<!-- akb-spec:v1:mini-git-history -->
Mini Git must simulate branch divergence in memory and record a merge as a commit with the two branch tips as parents. Duplicate branch creation must be rejected rather than replace a branch.
<!-- /akb-spec:v1:mini-git-history -->

<!-- akb-spec:v1:mini-git-log -->
Mini Git must present parents before descendants in the default log and support deterministic date and author ordering through `log --sort-by`.
<!-- /akb-spec:v1:mini-git-log -->

<!-- akb-spec:v1:mini-git-graph -->
Mini Git must return a shortest path between connected commits, resolving equal lengths by lexicographically smallest complete path. It must distinguish disconnected commits from unknown IDs and list merge ancestors without duplicates.
<!-- /akb-spec:v1:mini-git-graph -->

<!-- akb-spec:v1:mini-git-search -->
Mini Git must support search by normalized message keyword and by author through `search --author=...`.
<!-- /akb-spec:v1:mini-git-search -->

<!-- akb-spec:v1:mini-git-no-external-io -->
The Mini Git runtime must simulate history without operating a real Git repository or using filesystem, networking, or subprocess capabilities for its domain operations.
<!-- /akb-spec:v1:mini-git-no-external-io -->
