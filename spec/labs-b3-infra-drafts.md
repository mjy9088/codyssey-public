<!-- akb-spec:format:v1 -->

# B3 infrastructure and drafting: detailed assertions

Unreviewed extensions to [Infrastructure and drafts](infrastructure-and-drafts.md). Evidence: [labs review inventory](review-inventory-labs.md).

<!-- akb-spec:v1:labs-azure-access -->
B3-1 access bootstrap must require explicit subscription and deployer object UUIDs, a nonblank resource group name of at most 90 characters, and a lowercase alphanumeric Azure region name. The deployer input names an Entra object, not an application/client ID.
<!-- /akb-spec:v1:labs-azure-access -->

<!-- akb-spec:v1:labs-azure-deployment-input -->
B3-1 deployment must reject missing, wildcard, malformed, or wider-than-one-host SSH CIDR inputs, and accept only a syntactically matching single-line `ssh-ed25519` or `ssh-rsa` public key. `0.0.0.0/32` is not valid. VM size must be explicitly `Standard_*` and the Ubuntu version must be explicit and not `latest`.
<!-- /akb-spec:v1:labs-azure-deployment-input -->

<!-- akb-spec:v1:labs-azure-outputs -->
B3-1 deployment must output `resource_group_id`, `vm_id`, `public_ip_address` and `health_url`. `health_url` must be `http://` plus the allocated IPv4 address and `/health`; producing it is not a health probe or proof of reachability.
<!-- /akb-spec:v1:labs-azure-outputs -->

<!-- akb-spec:v1:labs-azure-local -->
B3-1 native Terraform verification must initialize the deployment and access-bootstrap directories with the backend disabled and lockfile read-only. `check` must additionally run format, validate and mocked tests for each. The wrapper must discard inherited Terraform flags and cloud environment credentials and remove its temporary home on exit.
<!-- /akb-spec:v1:labs-azure-local -->

<!-- akb-spec:v1:labs-azure-local-diagram -->
The B3-1 diagram command must build the separate diagram image, copy its rendered `architecture.png` into the project's `docs` directory, and remove the created container on exit. It must not provision Azure resources to render the diagram.
<!-- /akb-spec:v1:labs-azure-local-diagram -->

<!-- akb-spec:v1:labs-draft-cli -->
The B3-2 CLI must default to fixture backend, model `gpt-5-mini`, temperature `0.2`, maximum 600 output tokens and maximum 200 diff lines. The command must reject temperature outside 0-2 or nonpositive token or diff limits. Failure must return status 2 rather than print a successful draft.
<!-- /akb-spec:v1:labs-draft-cli -->

<!-- akb-spec:v1:labs-draft-git-patches -->
A dirty B3-2 Git context must contain short status and concatenated staged then unstaged patches, with external diff disabled, no shell, and a 15-second timeout for each Git call. Untracked entries appear in short status, not as newly read file bodies in the patch.
<!-- /akb-spec:v1:labs-draft-git-patches -->

<!-- akb-spec:v1:labs-draft-context-budget -->
Without the B3-2 explicit unsafe-context override, the backend context must contain at most the first ten status lines and the configured number of diff lines after applying best-effort diff masking. This is a line bound, not a promise that every secret or instruction-like text is removed.
<!-- /akb-spec:v1:labs-draft-context-budget -->

<!-- akb-spec:v1:labs-draft-api-request -->
The B3-2 API adapter must make one JSON request per generation attempt with the model, prompt and output-token limit, applying a 30-second transport timeout argument. It must not log the bearer credential or treat a missing model text field as a draft.
<!-- /akb-spec:v1:labs-draft-api-request -->

<!-- akb-spec:v1:labs-draft-output -->
The B3-2 API result must contain `TITLE:` and `BODY:` fields. The title must be a single nonblank line and satisfy its draft-kind cap. A pull request draft must include at least one bullet in each required section; malformed results must be rejected instead of passed through as accepted drafts.
<!-- /akb-spec:v1:labs-draft-output -->

<!-- akb-spec:v1:labs-draft-delivery -->
B3-2 Compose must provide separate interactive review and disposable test entry points, each on a read-only root with temporary `/tmp`. Ordinary tests must use fixture or controlled transports, not require an API key or call the live endpoint.
<!-- /akb-spec:v1:labs-draft-delivery -->

## Cloud check and drafting edge cases

<!-- akb-spec:v1:labs-azure-region-match -->
B3-1 deployment must fail its network precondition if the selected Azure region differs from the looked-up resource group's region. The deployed VNet must use `10.42.0.0/16`, with the `web` subnet in `10.42.1.0/24` and an Internet default route associated with that subnet.
<!-- /akb-spec:v1:labs-azure-region-match -->

<!-- akb-spec:v1:labs-azure-instance-contract -->
The B3-1 VM must use the supplied exact version of Canonical Ubuntu 22.04 Gen2, the `azureuser` account and a 30 GB Standard LRS OS disk. VM provisioning must depend on the NIC security association and the configured route and subnet association.
<!-- /akb-spec:v1:labs-azure-instance-contract -->

<!-- akb-spec:v1:labs-azure-http-verifier -->
The B3-1 verification client must compare `/` and `/health` response bytes to the tracked web fixtures, require HTTP 404 for an absent path, and in VM mode additionally require a kernel identity response. Local package and service stubs must not be reported as proof of an actual Azure Ubuntu boot.
<!-- /akb-spec:v1:labs-azure-http-verifier -->

<!-- akb-spec:v1:labs-draft-clean-network -->
B3-2 must validate generation options before collecting changes. A clean repository must return without choosing or invoking the backend, even if API mode is selected. After a successful draft, the CLI must distinguish zero fixture requests from one API request.
<!-- /akb-spec:v1:labs-draft-clean-network -->

<!-- akb-spec:v1:labs-draft-fixture-preview -->
For a dirty repository, the B3-2 fixture draft must derive its title's change count from the supplied path list and use no more than its first three paths in the body. Backend model, temperature and token options must not make the fixture draft nondeterministic.
<!-- /akb-spec:v1:labs-draft-fixture-preview -->
