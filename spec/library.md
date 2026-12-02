<!-- akb-spec:format:v1 -->

# B6 SQLite, catalog, and lending library

[Review inventory](review-inventory.md)

## SQLite lab and standalone catalog

<!-- akb-spec:v1:sql-library-schema -->
The B6-1 SQLite lab must model categories, members, books and rentals with primary and foreign keys. It must reject missing required fields, duplicate category names, shelf codes, member emails and book ISBNs, invalid member and rental dates, and a return before borrowing.
<!-- /akb-spec:v1:sql-library-schema -->

<!-- akb-spec:v1:sql-library-fixture -->
The B6-1 SQLite lab must seed 10 categories, 10 members, 12 books, and 15 rentals. The reporting suite must produce labeled outputs for catalog, member, inventory and rental queries, including members with no rentals.
<!-- /akb-spec:v1:sql-library-fixture -->

<!-- akb-spec:v1:sql-library-mutations -->
The B6-1 lab query script must demonstrate closing a selected overdue rental, deleting a selected historical rental, and inserting a new borrowed rental. Its verifier must check both reported results and final rental state in a disposable database.
<!-- /akb-spec:v1:sql-library-mutations -->

<!-- akb-spec:v1:sql-library-indexes -->
The B6-1 SQLite lab must provide rental lookup indexes for member ID and for book ID plus status. Verification must check the index definitions rather than infer their presence from query output alone.
<!-- /akb-spec:v1:sql-library-indexes -->

<!-- akb-spec:v1:catalog-html-routes -->
The B6-2 catalog must serve HTML at `/`, `/showcase`, `/books`, `/books/new`, and the book detail, edit, and delete confirmation routes under `/books/{book_id}`. Missing books must return 404.
<!-- /akb-spec:v1:catalog-html-routes -->

<!-- akb-spec:v1:catalog-search -->
The B6-2 catalog must let visitors narrow the catalog by search, show an empty result when no record matches, and keep search and empty results usable at a narrow viewport.
<!-- /akb-spec:v1:catalog-search -->

<!-- akb-spec:v1:catalog-book-lifecycle -->
The B6-2 catalog must allow creating and editing a valid book, preserve submitted form values when validation fails, and ask for confirmation before deletion through the UI. Successful form submissions to `POST /books`, `POST /books/{book_id}/edit`, and `POST /books/{book_id}/delete` must redirect with HTTP 303 to the corresponding detail or list view with a notice.
<!-- /akb-spec:v1:catalog-book-lifecycle -->

<!-- akb-spec:v1:catalog-durable-data -->
The B6-2 catalog must store books in SQLite. Successfully created records must remain readable after the engine and session restart.
<!-- /akb-spec:v1:catalog-durable-data -->

## Authenticated lending library

<!-- akb-spec:v1:lending-route-access -->
The B6-3 application must require a member session for its home, showcase, catalog, and loan operations. Protected navigation without a valid session must redirect to login. Successful login must honor a safe local destination and reject destinations that a browser could normalize to another origin.
<!-- /akb-spec:v1:lending-route-access -->

<!-- akb-spec:v1:lending-session -->
The B6-3 library must check credentials against salted scrypt password hashes and store a server-side session for an opaque cookie value. Session authentication must survive a storage restart, and logout must invalidate the server-side session and clear the cookie.
<!-- /akb-spec:v1:lending-session -->

<!-- akb-spec:v1:lending-csrf -->
The B6-3 library must sign the public login form token and reject tampering. A protected mutation's CSRF token must be bound to the member's current session rather than accepted across sessions.
<!-- /akb-spec:v1:lending-csrf -->

<!-- akb-spec:v1:lending-book-lifecycle -->
A signed-in B6-3 member must be able to browse and search the catalog, create a book, edit it, and delete a book without lending history. Invalid submissions must retain entered values, and a missing book must retain authenticated navigation on the error page.
<!-- /akb-spec:v1:lending-book-lifecycle -->

<!-- akb-spec:v1:lending-loan-views -->
The B6-3 loan view must show the signed-in member's loan records and their book details. A successful borrow or return must persist the relationship transition and be reflected in the member's loan view.
<!-- /akb-spec:v1:lending-loan-views -->

<!-- akb-spec:v1:lending-loan-capacity -->
The B6-3 library must reject a second active loan for the same member and book or a loan with no available copy. Concurrent borrowing and inventory updates must not increase active loans beyond copy capacity.
<!-- /akb-spec:v1:lending-loan-capacity -->

<!-- akb-spec:v1:lending-loan-return -->
The B6-3 library must permit an active loan to be returned by its borrower only, and reject a repeated return.
<!-- /akb-spec:v1:lending-loan-return -->

<!-- akb-spec:v1:lending-history-constraints -->
The B6-3 library must preserve lending history by blocking deletion of a referenced book and refusing to lower stock below the active-loan count. The database must cascade deletion of a user to that user's loans and sessions.
<!-- /akb-spec:v1:lending-history-constraints -->

<!-- akb-spec:v1:lending-demo-seed -->
B6-3 startup must initialize the database and load the deterministic demo fixture. Running the seeder again must not duplicate the seeded records.
<!-- /akb-spec:v1:lending-demo-seed -->
