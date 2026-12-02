<!-- akb-spec:format:v1 -->

# B2 budget ledger and text utilities

[Review inventory](review-inventory.md)

<!-- akb-spec:v1:budget-command-surface -->
The budget CLI must provide `add`, `list`, `search`, `summary`, `budget set`, `category list`, `category add`, `category remove`, `update`, `delete`, `import`, and `export` against the selected `--data-dir`. Root and category subcommand help must be available without a data operation.
<!-- /akb-spec:v1:budget-command-surface -->

<!-- akb-spec:v1:budget-ledger-storage -->
The budget app must initialize persistent transaction, category and budget files in an empty data directory. A fresh process using the same directory must see the stored transactions.
<!-- /akb-spec:v1:budget-ledger-storage -->

<!-- akb-spec:v1:budget-list-search -->
The budget ledger must list transactions newest date first and then newest ID for the same date. Search must restrict results to the requested filters while preserving that order. A date edit must reposition the record in subsequent listings.
<!-- /akb-spec:v1:budget-list-search -->

<!-- akb-spec:v1:budget-money-summary -->
The budget ledger must reject fractional minor units and compute monthly totals and budget comparisons in exact integer minor units.
<!-- /akb-spec:v1:budget-money-summary -->

<!-- akb-spec:v1:budget-category-lifecycle -->
The budget CLI must allow a category to be added, listed and removed, but refuse removal while the category is referenced by a transaction.
<!-- /akb-spec:v1:budget-category-lifecycle -->

<!-- akb-spec:v1:budget-ledger-mutation -->
Budget updates and deletions must replace the transaction file atomically. An invalid replacement or exhaustion of transaction IDs must not destroy the readable ledger.
<!-- /akb-spec:v1:budget-ledger-mutation -->

<!-- akb-spec:v1:budget-csv -->
Budget CSV import and export must use the fixed header schema. Import must reject a reordered or duplicate header and skip malformed data rows. Export must refuse to overwrite a file belonging to the active store.
<!-- /akb-spec:v1:budget-csv -->

<!-- akb-spec:v1:budget-errors -->
The budget CLI must report corrupt transaction data, invalid UTF-8, and interrupted input as command failures rather than tracebacks. A corrupt transaction line must be identified by line number.
<!-- /akb-spec:v1:budget-errors -->

<!-- akb-spec:v1:text-utils-slug -->
The B2-2 `slug` export must strip combining marks from decomposed text, lowercase it, and produce hyphen-separated ASCII alphanumeric segments without leading or trailing hyphens.
<!-- /akb-spec:v1:text-utils-slug -->

<!-- akb-spec:v1:text-utils-whitespace -->
The B2-2 `compactWhitespace` export must trim text and collapse whitespace runs to single spaces.
<!-- /akb-spec:v1:text-utils-whitespace -->

<!-- akb-spec:v1:text-utils-initials -->
The B2-2 `initials` export must return uppercase initials from the first Unicode code point of each whitespace-separated word, or an empty string for a blank name.
<!-- /akb-spec:v1:text-utils-initials -->

<!-- akb-spec:v1:text-git-conflicts -->
The B2-2 Git exercise must create and detect same-hunk and modify/delete conflicts, resolve them in a disposable repository, and leave the commit tree unchanged when amending only the message.
<!-- /akb-spec:v1:text-git-conflicts -->

<!-- akb-spec:v1:text-git-recovery -->
The B2-2 Git exercise must check that soft reset preserves staged changes, revert preserves published ancestry while undoing the change, and stash pop restores suspended work. Its publication exercise must use a disposable local remote.
<!-- /akb-spec:v1:text-git-recovery -->
