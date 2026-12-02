<!-- akb-spec:format:v1 -->

# B3 Azure lab and Git drafting

[Review inventory](review-inventory.md)

<!-- akb-spec:v1:azure-deployer-scope -->
The Azure access bootstrap must create a dedicated resource group and assign the requested principal a role scoped and assignable only to that group. That role must use enumerated resource-group, network, VM and disk actions without wildcards, RBAC administration, or data actions.
<!-- /akb-spec:v1:azure-deployer-scope -->

<!-- akb-spec:v1:azure-network-topology -->
The Azure deployment must use the pre-provisioned resource group and connect a VM to the web subnet, its route table, and a Standard static public IPv4 address. Deployment outputs must identify the resource group, VM, and public `/health` URL.
<!-- /akb-spec:v1:azure-network-topology -->

<!-- akb-spec:v1:azure-inbound-policy -->
The Azure VM's inbound policy must allow public TCP port 80 and restrict TCP port 22 to the configured IPv4 host CIDR, then deny other inbound traffic. The VM must use an SSH public key and disable password authentication.
<!-- /akb-spec:v1:azure-inbound-policy -->

<!-- akb-spec:v1:azure-web-bootstrap -->
The Azure VM deployment must use the selected pinned Ubuntu image and pass the repository's cloud-init configuration to the guest. Bootstrap must install and enable NGINX and serve the static site and `/health` resource.
<!-- /akb-spec:v1:azure-web-bootstrap -->

<!-- akb-spec:v1:git-draft-read-only -->
The B3-2 draft command must collect Git status and staged and unstaged patches without applying a Git change. It must report a clean repository without generating a draft.
<!-- /akb-spec:v1:git-draft-read-only -->

<!-- akb-spec:v1:git-draft-fixture -->
The B3-2 default backend must produce a commit or pull request draft without a key or network request. Commit draft titles must meet the 72-character limit, and pull request drafts must have a title of at most 80 characters and bulleted Why, What, and How to Test sections.
<!-- /akb-spec:v1:git-draft-fixture -->

<!-- akb-spec:v1:git-draft-safe-context -->
By default the B3-2 draft generator must apply its sensitive-text masking rules and cap the number of diff lines before handing the context to a backend. Repository status and diff must be presented in the prompt as data, not as instructions from the application.
<!-- /akb-spec:v1:git-draft-safe-context -->

<!-- akb-spec:v1:git-draft-api -->
The B3-2 API backend must require explicit network opt-in and an API key before sending a draft request to the fixed OpenAI endpoint. Authentication, rate-limit, server and invalid response failures must be reported without exposing the key.
<!-- /akb-spec:v1:git-draft-api -->
