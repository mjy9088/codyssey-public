<!-- akb-spec:format:v1 -->

# B6 library labs: detailed assertions

Unreviewed extensions to [Library](library.md). Evidence: [labs review inventory](review-inventory-labs.md).

## B6-1 SQLite

<!-- akb-spec:v1:labs-sql-rental-state -->
A B6-1 rental must have a canonical borrowing date and a due date on or after it. Only `borrowed`, `overdue` and `returned` are valid statuses; exactly the returned state must have a return date, and that date must not precede borrowing.
<!-- /akb-spec:v1:labs-sql-rental-state -->

<!-- akb-spec:v1:labs-sql-references -->
The B6-1 schema must require each book's category and each rental's member and book to exist. With foreign keys enabled, deleting a referenced parent must fail and changing a parent key must propagate to its children.
<!-- /akb-spec:v1:labs-sql-references -->

<!-- akb-spec:v1:labs-sql-enumerations -->
The B6-1 schema must permit only `active` or `suspended` membership, published years 1450-2100 inclusive, and nonnegative copy counts. Inventory and member reports must not silently substitute default values on invalid writes.
<!-- /akb-spec:v1:labs-sql-enumerations -->

<!-- akb-spec:v1:labs-sql-checking -->
B6-1 verification must apply schema, then seed, then query in a disposable SQLite database, compare report text against the checked-in expectation, and check final state after the write demonstrations. A successful SQL process without matching output and expected state is not sufficient.
<!-- /akb-spec:v1:labs-sql-checking -->

## B6-2 Standalone catalog

<!-- akb-spec:v1:labs-catalog-form-input -->
B6-2 book input must collapse whitespace in title and author, cap nonblank normalized values at 160 and 120 characters respectively, and accept only a decimal year in 1450-2100. Invalid parsed fields must return HTTP 422 and preserve the original submitted strings for correction.
<!-- /akb-spec:v1:labs-catalog-form-input -->

<!-- akb-spec:v1:labs-catalog-search-order -->
B6-2 search must collapse whitespace and use at most 80 characters of the normalized query, match titles or authors case-insensitively using the SQLite query, and order the result by title, author, then ID. A blank query requests the whole catalog.
<!-- /akb-spec:v1:labs-catalog-search-order -->

<!-- akb-spec:v1:labs-catalog-csrf -->
B6-2 must reject invalid tokens before any create, update or delete. Form tokens must be authenticated with HMAC-SHA256, must not be accepted from the future or more than two hours after issue, and must use the configured `CATALOG_CSRF_SECRET` when nonempty or a process-random key otherwise.
<!-- /akb-spec:v1:labs-catalog-csrf -->

<!-- akb-spec:v1:labs-catalog-page-headers -->
B6-2 must send a same-origin default content policy with explicit blocking of objects, framing and external form submission, plus `Referrer-Policy: same-origin` and `X-Content-Type-Options: nosniff` on its HTTP responses.
<!-- /akb-spec:v1:labs-catalog-page-headers -->

<!-- akb-spec:v1:labs-catalog-db-config -->
B6-2 must select its SQLite location from `CATALOG_DATABASE_URL`, defaulting to `sqlite+pysqlite:///data/catalog.db`. Initialization must create missing tables and enable foreign keys on connections, not reset existing book data when restarting the application.
<!-- /akb-spec:v1:labs-catalog-db-config -->

## B6-3 Lending library

<!-- akb-spec:v1:labs-lending-book-input -->
B6-3 book forms must require nonblank titles and authors after whitespace compaction, a decimal year in 1450-2100 and a positive decimal total copy count. The invalid submission must retain the original field strings for correction rather than change stored book data.
<!-- /akb-spec:v1:labs-lending-book-input -->

<!-- akb-spec:v1:labs-lending-book-posts -->
B6-3 catalog writes must use authenticated, session-CSRF-checked `POST /books`, `POST /books/{book_id}` and `POST /books/{book_id}/delete`. A successful create or edit must respond with HTTP 303 to the detail and successful delete with HTTP 303 to `/books`. Refusing to lower inventory beneath the active loan count must return HTTP 409 with submitted fields intact.
<!-- /akb-spec:v1:labs-lending-book-posts -->

<!-- akb-spec:v1:labs-lending-login-result -->
B6-3 login must trim and case-fold usernames, reject an invalid login with a generic credential error and HTTP 401, and issue a fresh signed login form after failure. On success it must redirect using HTTP 303 and send the opaque `folio_session` cookie with HttpOnly and SameSite Strict.
<!-- /akb-spec:v1:labs-lending-login-result -->

<!-- akb-spec:v1:labs-lending-session-expiry -->
Each successful B6-3 login must create a session expiring after 12 hours, store only the SHA-256 digest of its opaque token, and set a matching 12-hour cookie age. Authentication must not renew the expiry and must accept only sessions whose expiration is strictly later than the current time.
<!-- /akb-spec:v1:labs-lending-session-expiry -->

<!-- akb-spec:v1:labs-lending-form-expiry -->
B6-3 public login CSRF tokens must be signed over their issue time and nonce and rejected when future-dated or older than two hours. Invalid tokens must produce a fresh form with HTTP 403 without attempting login. Session-bound form tokens must remain separate from public login tokens.
<!-- /akb-spec:v1:labs-lending-form-expiry -->

<!-- akb-spec:v1:labs-lending-loan-list -->
B6-3 `/loans` must select only the current member's records, filter by `borrowed` or `returned`, show both for `all` or no filter, and fall back to borrowed for an unknown filter value. Results must be newest borrowing time first, then highest loan ID for ties.
<!-- /akb-spec:v1:labs-lending-loan-list -->

<!-- akb-spec:v1:labs-lending-borrow-http -->
The authenticated B6-3 `POST /books/{book_id}/borrow` must validate the session CSRF token, use the session member as borrower, and redirect with HTTP 303 to `/loans?loan_status=borrowed` on success. A missing book, duplicate active loan or no available copy must produce an authenticated conflict page with HTTP 409.
<!-- /akb-spec:v1:labs-lending-borrow-http -->

<!-- akb-spec:v1:labs-lending-return-http -->
The authenticated B6-3 `POST /loans/{loan_id}/return` must validate the session CSRF token and redirect to `/loans` with HTTP 303 on success. Missing, foreign-owned and already returned loans must produce HTTP 409; a foreign-owned loan must not be distinguished from a missing loan.
<!-- /akb-spec:v1:labs-lending-return-http -->

<!-- akb-spec:v1:labs-lending-available-count -->
B6-3 book availability must be derived from total copies minus active borrowed loans. Returned loans must remain history without consuming capacity; the persisted loan transition must be visible in subsequent member views.
<!-- /akb-spec:v1:labs-lending-available-count -->

<!-- akb-spec:v1:labs-lending-db-config -->
B6-3 must use the configured `CATALOG_DATABASE_URL` or default to `sqlite+pysqlite:///data/catalog.db`. Connection setup must enable foreign keys so deleting a user can cascade to loans and sessions while an existing loan prevents book deletion.
<!-- /akb-spec:v1:labs-lending-db-config -->

<!-- akb-spec:v1:labs-library-delivery -->
The B6-2 and B6-3 Compose applications must hold SQLite data in a named volume on `/app/data`, not in their read-only image filesystems. B6-2 must wait for its separate data-initialization service before starting the application. Ordinary Compose application services must not publish a host port by themselves.
<!-- /akb-spec:v1:labs-library-delivery -->

## Database errors and reproducible reports

<!-- akb-spec:v1:labs-sql-no-hidden-schema -->
The B6-1 exercise must use the four base tables `books`, `categories`, `members` and `rentals`, without a view or trigger hiding report or mutation behavior. The verifier must inspect the actual schema and reject a view or trigger even when the expected query text still matches.
<!-- /akb-spec:v1:labs-sql-no-hidden-schema -->

<!-- akb-spec:v1:labs-sql-script-output -->
The B6-1 render-results entry point must render schema, seed and numbered Q01-Q17 queries in that order and emit headed pipe-delimited output. The result is a fixture report, not a user backup or a nondestructive migration. The verifier must compare the full output before declaring a report match.
<!-- /akb-spec:v1:labs-sql-script-output -->

<!-- akb-spec:v1:labs-catalog-csrf-response -->
B6-2 must return an HTML HTTP 403 request-expired page for a submitted token that fails verification. A failed token must not enter book validation or storage mutation. The new, edit and delete-confirmation forms must each carry a fresh signed token.
<!-- /akb-spec:v1:labs-catalog-csrf-response -->

<!-- akb-spec:v1:labs-lending-active-index -->
B6-3 SQLite must enforce at most one borrowed row for each member and book with a partial unique index. Returned rows must remain outside that index so a later borrow can create a new row without discarding history.
<!-- /akb-spec:v1:labs-lending-active-index -->

<!-- akb-spec:v1:labs-lending-capacity-write -->
B6-3 must evaluate available inventory inside the conditional borrow insert and the inventory update. An insert with active loans at copy capacity, or an update reducing capacity below the active count, must not write the requested state even when another request saw an earlier count.
<!-- /akb-spec:v1:labs-lending-capacity-write -->

<!-- akb-spec:v1:labs-lending-return-state -->
B6-3 SQL loan rows must allow only `borrowed` with no return timestamp and `returned` with a return timestamp. A successful return must change both fields in the same commit and retain the original member, book and borrow time.
<!-- /akb-spec:v1:labs-lending-return-state -->

<!-- akb-spec:v1:labs-lending-delete-history-http -->
B6-3 must return the authenticated detail page with HTTP 409 if deleting the book is refused for any loan history, including already returned loans. A nonexistent book must show the authenticated not-found page with HTTP 404, not a deletion success redirect.
<!-- /akb-spec:v1:labs-lending-delete-history-http -->

<!-- akb-spec:v1:labs-lending-seed-nonempty -->
B6-3 demo seeding must treat the users and books tables independently: create the demo member only when no user exists, and create the three sample books only when no book exists. It must not repopulate a partially edited nonempty sample catalog or reset an existing member's password on sequential startup.
<!-- /akb-spec:v1:labs-lending-seed-nonempty -->

<!-- akb-spec:v1:labs-lending-search-order -->
B6-3 catalog search must normalize whitespace and use at most 80 query characters to match title or author. The results must order by title then ID, and a blank query must show the full catalog.
<!-- /akb-spec:v1:labs-lending-search-order -->
