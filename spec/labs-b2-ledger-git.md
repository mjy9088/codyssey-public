<!-- akb-spec:format:v1 -->

# B2 ledger and Git exercise: detailed assertions

Unreviewed extensions to [Budget and text](budget-and-text.md). Evidence: [labs review inventory](review-inventory-labs.md).

<!-- akb-spec:v1:labs-budget-cli-defaults -->
The B2-1 CLI must default to `data` relative to the invocation directory, 20 records for `list`, and 3 category totals for `summary`. Explicit limits must be positive integers, not silently clamped.
<!-- /akb-spec:v1:labs-budget-cli-defaults -->

<!-- akb-spec:v1:labs-budget-draft-validation -->
The B2-1 ledger must accept real calendar dates in exact `YYYY-MM-DD` form, exact `income` or `expense` types, and whole positive minor units. It must trim memo and category, reject comma or line breaks in the normalized category, and trim and drop empty tag segments while rejecting repeated tags. A write must require a category present in the active category store.
<!-- /akb-spec:v1:labs-budget-draft-validation -->

<!-- akb-spec:v1:labs-budget-record-schema -->
B2-1 record storage must be UTF-8 JSON Lines with exactly `id`, `type`, `date`, `amount`, `category`, `memo` and `tags`. `id` must be `TX-` plus six digits; `amount` must be a JSON integer, not Boolean, and `tags` an array of strings. Nonblank invalid lines must name the source line in the error.
<!-- /akb-spec:v1:labs-budget-record-schema -->

<!-- akb-spec:v1:labs-budget-metadata -->
B2-1 must store categories as a JSON string array with no duplicate normalized categories and budgets as a JSON object keyed by canonical month with positive integer values. An invalid value on disk must cause a data error, not be silently replaced with defaults.
<!-- /akb-spec:v1:labs-budget-metadata -->

<!-- akb-spec:v1:labs-budget-id-space -->
B2-1 must allocate a new `TX-` ID one above the highest current number, starting at `TX-000001` for an empty ledger. If the current maximum is `TX-999999`, a valid new transaction must fail without replacing the original ledger.
<!-- /akb-spec:v1:labs-budget-id-space -->

<!-- akb-spec:v1:labs-budget-search-filters -->
B2-1 search must combine all supplied predicates: inclusive date bounds, exact category, type and tag, and case-folded memo substring. Apply a requested result limit only to matching transactions, not to the number of transactions scanned.
<!-- /akb-spec:v1:labs-budget-search-filters -->

<!-- akb-spec:v1:labs-budget-exit-status -->
B2-1 must print an error and usable hint to standard error for an expected failure. The command boundary must return 2 for ledger/domain errors, 3 for uncategorized I/O, encoding or CSV transport errors, and 130 on EOF or keyboard interruption of a command prompt.
<!-- /akb-spec:v1:labs-budget-exit-status -->

<!-- akb-spec:v1:labs-budget-summary-rank -->
B2-1 monthly summaries must use expenses, not income, for category ranking, with descending total and then ascending category on ties. A budget is exceeded only when associated monthly expenses are strictly above it; absence of a budget is not an overrun.
<!-- /akb-spec:v1:labs-budget-summary-rank -->

<!-- akb-spec:v1:labs-budget-import-boundary -->
B2-1 CSV import must accept UTF-8 with the exact ordered `date,type,category,amount,memo,tags` header; it must allocate fresh ledger IDs instead of consuming an ID from the file. Each valid row is a separate commit. Row validation failures count as skipped, but identifier exhaustion aborts the command and does not undo earlier row commits.
<!-- /akb-spec:v1:labs-budget-import-boundary -->

<!-- akb-spec:v1:labs-budget-export-selection -->
B2-1 CSV export must require a month or at least one date bound, use inclusive endpoints, and emit rows in the same order as ledger search. If `--month` is present it must take precedence over explicit date endpoints. The output header must be present even when no transaction matches.
<!-- /akb-spec:v1:labs-budget-export-selection -->

<!-- akb-spec:v1:labs-budget-delivery -->
The B2-1 Compose ledger must put normal data under `/app/data` on the named ledger volume; the test service must not mount that volume. Both must run with a read-only root filesystem and temporary `/tmp`.
<!-- /akb-spec:v1:labs-budget-delivery -->

<!-- akb-spec:v1:labs-text-git-isolation -->
The B2-2 conflict and recovery check must use temporary repositories, fixed synthetic author and committer identities and timestamps, and no ambient Git system or global config. It must discard its temporary Git state on exit and report that this exercise cannot establish human collaboration on GitHub.
<!-- /akb-spec:v1:labs-text-git-isolation -->

<!-- akb-spec:v1:labs-text-git-container -->
The B2-2 Compose `check` service must run the exercise without networking and without a writable root filesystem. Temporary repositories and their local remote must not require a host repository mount or remote credentials.
<!-- /akb-spec:v1:labs-text-git-container -->

## Ledger failure and output details

<!-- akb-spec:v1:labs-budget-update-fields -->
B2-1 `update` must apply only the fields supplied for the requested transaction ID, preserving the ID and all unspecified fields. Explicit empty memo or tags clears that field. An invalid field must reject the replacement before changing the persisted transaction.
<!-- /akb-spec:v1:labs-budget-update-fields -->

<!-- akb-spec:v1:labs-budget-missing-id -->
In B2-1, `update` and `delete` of a syntactically valid but nonexistent ID must print a not-found error and return the domain-error status, not claim to have changed a record. Existing transaction contents must remain intact.
<!-- /akb-spec:v1:labs-budget-missing-id -->

<!-- akb-spec:v1:labs-budget-summary-output -->
B2-1 `summary` must print `No data` for a month with neither income nor expenses. Otherwise it must print income, expense and balance in integer minor units, and, only when a budget exists, print the budget and expense share to one decimal place. The warning must appear only when the budget is exceeded.
<!-- /akb-spec:v1:labs-budget-summary-output -->

<!-- akb-spec:v1:labs-budget-category-order -->
B2-1 category writes must persist a sorted list of distinct normalized names. An add of an existing normalized name or removal of a missing name must fail at the CLI rather than report success; category comparison is exact after category-input trimming.
<!-- /akb-spec:v1:labs-budget-category-order -->

<!-- akb-spec:v1:labs-budget-csv-export-atomic -->
B2-1 CSV export must finish writing the UTF-8 file, including its header, before replacing the requested destination. If transaction traversal or output writing fails before replacement, it must not leave an incomplete export at the destination. The row count excludes the header.
<!-- /akb-spec:v1:labs-budget-csv-export-atomic -->

<!-- akb-spec:v1:labs-text-git-smoke-boundary -->
B2-2 verification must run the exported text utility assertions before creating the disposable Git history. A failing utility suite or an unresolved index after either expected conflict must not be mistaken for a successful checked exercise.
<!-- /akb-spec:v1:labs-text-git-smoke-boundary -->
