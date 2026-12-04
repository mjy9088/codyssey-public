<!-- akb-spec:format:v1 -->

# macOS image preparation and VM verification

[Review inventory](review-inventory.md)

Unreviewed draft for the [historical source baseline](coverage-env.md). For supported guest paths and prerequisites, see the [current macOS verification guide](../environment/codyssey-init/docs/verification.md).

<!-- akb-spec:v1:vm-tart-source -->
The Tart verifier must reject mutable remote image references and invalid guest names before VM creation. It may clone a pinned remote image or a local source without modifying an existing VM of the selected name.
<!-- /akb-spec:v1:vm-tart-source -->

<!-- akb-spec:v1:vm-tart-lifecycle -->
Successful Tart verification must stop the owned guest and retain it unless deletion was requested. A failed check must retain the guest for diagnosis, and a failed stop must not be reported as a stopped or deleted guest.
<!-- /akb-spec:v1:vm-tart-lifecycle -->

<!-- akb-spec:v1:vm-guest-transfer -->
The macOS VM verification transfer must include the environment sources and verifier inputs, not coursework, a local `.env`, a live GOST configuration or an inherited Tailnet key.
<!-- /akb-spec:v1:vm-guest-transfer -->

<!-- akb-spec:v1:vm-preinstalled-image -->
The preinstalled-image workflow must check expected apps and bundled plugins before using them. Building a new preinstalled base must stop and retain the base rather than treating it as a disposable verification guest.
<!-- /akb-spec:v1:vm-preinstalled-image -->

<!-- akb-spec:v1:vm-fusion-installer -->
The Intel Fusion installer must obtain authorization before reporting writes. Console automation must act on the recognized foreground installer step and selected target, not on unrelated background text or an incomplete account form.
<!-- /akb-spec:v1:vm-fusion-installer -->

<!-- akb-spec:v1:vm-fusion-base-identity -->
Intel base preparation must pin only verified guest SSH host keys. A preset guest credential must be limited to the opted-in preset account and must not be sent for a custom account.
<!-- /akb-spec:v1:vm-fusion-base-identity -->

<!-- akb-spec:v1:vm-fusion-cache -->
Intel quick verification must use the base cache keyed by commit and honor explicit invalidation. Failed preparation or a missing snapshot must prevent automatic reuse; a concurrent invocation must not mutate the cache.
<!-- /akb-spec:v1:vm-fusion-cache -->

<!-- akb-spec:v1:vm-fusion-lifecycle -->
Fusion verification must clone rather than modify an existing matching VM bundle, verify the owned clone, and wait for confirmed shutdown before deletion. A verification or stop failure must retain the owned VM for diagnosis.
<!-- /akb-spec:v1:vm-fusion-lifecycle -->

<!-- akb-spec:v1:vm-guest-docker-ownership -->
Guest preparation must not stop a Colima profile it inherited already running. If preparation started the managed profile and readiness fails, it must attempt to stop its own profile without hiding the original readiness failure.
<!-- /akb-spec:v1:vm-guest-docker-ownership -->

<!-- akb-spec:v1:vm-guest-docker-isolation -->
The guest Tailnet verifier must reject a remote Docker context or `DOCKER_HOST` before using Compose or cleaning volumes. It must not claim success if its local lab check, service readiness, or cleanup fails.
<!-- /akb-spec:v1:vm-guest-docker-isolation -->

<!-- akb-spec:v1:vm-desktop-input-check -->
The Tart input-check workflow must transfer the input verifier and its required shell helpers to the guest. Aqua task execution must preserve arguments and result and unregister its owned job on interruption.
<!-- /akb-spec:v1:vm-desktop-input-check -->
