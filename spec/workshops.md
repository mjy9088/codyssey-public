<!-- akb-spec:format:v1 -->

# B1-2 workshop planner

[Review inventory](review-inventory.md)

<!-- akb-spec:v1:workshops-navigation -->
The workshop planner must expose `/`, `/workshops`, `/workshops/new`, `/workshops/:id`, `/workshops/:id/edit`, and `/about`, with a recovery page for unknown routes. Primary navigation must mark only the exact current primary page.
<!-- /akb-spec:v1:workshops-navigation -->

<!-- akb-spec:v1:workshops-auth-recovery -->
The workshop planner must obtain an anonymous Firebase session before offering workshop creation. An authentication failure must offer retry and distinguish missing Firebase Authentication configuration and disabled anonymous sign-in from a transient connection failure.
<!-- /akb-spec:v1:workshops-auth-recovery -->

<!-- akb-spec:v1:workshops-unauthenticated-access -->
Firestore rules must deny unauthenticated reads and writes in the workshops collection. An anonymous Firebase session is sufficient to access that collection in the emulator.
<!-- /akb-spec:v1:workshops-unauthenticated-access -->

<!-- akb-spec:v1:workshops-search -->
The workshop schedule must let visitors search the displayed workshops by text and show the resulting count.
<!-- /akb-spec:v1:workshops-search -->

<!-- akb-spec:v1:workshops-crud -->
The workshop planner must validate entered workshop fields and persist successful creation, editing, and deletion in Firestore across browser reloads. Double activation of creation must not save two workshops.
<!-- /akb-spec:v1:workshops-crud -->

<!-- akb-spec:v1:workshops-document-identity -->
Workshop links, edits and deletions must use the Firestore document ID, never an `id` value in the document payload. Route links must preserve IDs containing URL-reserved characters.
<!-- /akb-spec:v1:workshops-document-identity -->

<!-- akb-spec:v1:workshops-mutation-retry -->
A rejected workshop create or edit must preserve the visitor's draft and allow retry. A failed deletion must preserve the detail and allow retry instead of reporting success.
<!-- /akb-spec:v1:workshops-mutation-retry -->

<!-- akb-spec:v1:workshops-read-recovery -->
Malformed stored workshop data must show recovery copy rather than parser internals. Results from obsolete route or authentication requests must not overwrite the current screen's results.
<!-- /akb-spec:v1:workshops-read-recovery -->

<!-- akb-spec:v1:workshops-sample-data -->
An empty workshop schedule must offer deterministic sample workshops. A failed attempt must expose a retryable error instead of claiming that the samples were loaded.
<!-- /akb-spec:v1:workshops-sample-data -->

<!-- akb-spec:v1:workshops-deployment-config -->
A remote Firebase build of the workshop planner must require the API key, Auth domain, and project ID settings, and reject invalid values of the emulator flag. The deployable build must support a non-root asset prefix.
<!-- /akb-spec:v1:workshops-deployment-config -->

<!-- akb-spec:v1:workshops-verifier-endpoints -->
The workshop verification helper must restrict administrative requests to local emulator hosts and local test project IDs. It must reject a cloud host, embedded credentials, or an added URL path before constructing emulator administration URLs.
<!-- /akb-spec:v1:workshops-verifier-endpoints -->

<!-- akb-spec:v1:workshops-provisioning -->
The Firebase operator tool must require an explicit target and distinguish an offline plan from apply. Apply must verify the target has a Web App before changing it and configure anonymous sign-in before publishing the default database rules. Failure in Auth must stop rules publication; rules publication can be retried by rerunning apply.
<!-- /akb-spec:v1:workshops-provisioning -->

<!-- akb-spec:v1:workshops-operator-credentials -->
The Firebase live launcher must reject credentials stored in the checkout, isolate offline commands, and limit credential mounts. The operator process must not fall back to ambient credentials if the expected credential store is missing or invalid. Logout must verify local removal without claiming remote revocation.
<!-- /akb-spec:v1:workshops-operator-credentials -->
