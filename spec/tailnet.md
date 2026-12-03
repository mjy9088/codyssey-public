<!-- akb-spec:format:v1 -->

# Tailnet, browser routing, and tunnel management

[Review inventory](review-inventory.md)

Unreviewed draft for the [historical source baseline](coverage-env.md). The former in-tree runtime, browser extension, and GOST dashboard are not current Codyssey interfaces. See [current Tailnet guidance](../environment/codyssey-init/README.md#personal-settings-and-tailnet).

<!-- akb-spec:v1:tailnet-authentication -->
The Tailnet key prompt must disable terminal echo before accepting input and restore the previous terminal state afterward. A failed credential-file write must not publish a partial `.env`; when saved authentication fails, browser authentication or an explicit replacement key must remain available.
<!-- /akb-spec:v1:tailnet-authentication -->

<!-- akb-spec:v1:tailnet-readiness -->
Tailnet startup must distinguish a connected backend from one waiting for browser login. It must not report tunnel readiness until the control UI responds, and must fail with a diagnostic when login is required but no authentication URL becomes available.
<!-- /akb-spec:v1:tailnet-readiness -->

<!-- akb-spec:v1:tailnet-runtime -->
The Tailnet Compose service must run with TUN support and in-memory Tailscale state rather than a durable Tailscale state volume. The guest DNS setup must apply the Tailnet search domain and resolver when the expected DNS configuration is available.
<!-- /akb-spec:v1:tailnet-runtime -->

<!-- akb-spec:v1:tailnet-command-shell -->
The Tailnet shell wrapper must support Bash and Zellij and forward explicit arguments to the guest command without splitting them. Preparing a shell may rebuild and recreate the Tailnet container when necessary.
<!-- /akb-spec:v1:tailnet-command-shell -->

<!-- akb-spec:v1:tailnet-upgrade-guard -->
Startup must refuse to replace legacy GOST control containers automatically and direct the operator to save pending changes and stop the old Compose deployment first.
<!-- /akb-spec:v1:tailnet-upgrade-guard -->

<!-- akb-spec:v1:tailnet-browser-cache -->
The portable browser launcher must select the supported macOS architecture, verify a downloaded archive before installing it, and reuse a complete cache. Failed installation must remove its staging data without destroying an existing incomplete cache.
<!-- /akb-spec:v1:tailnet-browser-cache -->

<!-- akb-spec:v1:tailnet-browser-extensions -->
The portable browser launcher must preserve caller arguments and load its built-in extension along with valid, deduplicated registered extensions. A nonregular extension registry must be ignored rather than block browser startup.
<!-- /akb-spec:v1:tailnet-browser-extensions -->

<!-- akb-spec:v1:tailnet-proxy-routing -->
The Chrome extension must send configured Tailnet destinations through the local proxy without attempting DNS resolution or falling back to a direct connection for those destinations. Disabling the extension's routing must release its proxy setting, and it must not overwrite proxy settings controlled by policy or a competing extension.
<!-- /akb-spec:v1:tailnet-proxy-routing -->

<!-- akb-spec:v1:tailnet-proxy-opt-in -->
A portable Chrome profile may enable Tailnet routing once at startup. Ordinary extension installation and updates must preserve the user's choice rather than enable routing automatically.
<!-- /akb-spec:v1:tailnet-proxy-opt-in -->

<!-- akb-spec:v1:tunnel-owner-api -->
The local tunnel control API must accept listing and creation at `/api/tunnels` only with the installation's owner bearer. It must reject a foreign Host and cross-origin management requests. `/health` must check GOST readiness without requiring the owner bearer; the UI server must not expose a raw `/config` endpoint.
<!-- /akb-spec:v1:tunnel-owner-api -->

<!-- akb-spec:v1:tunnel-forward-policy -->
A new managed tunnel must listen on IPv4 loopback without using a reserved control port. The allowed destinations are the local loopback address or a validated Tailscale IP, according to the selected route. A local forward must not target itself or a reserved control port.
<!-- /akb-spec:v1:tunnel-forward-policy -->

<!-- akb-spec:v1:tunnel-persistence -->
The tunnel UI must let an authenticated owner add local and Tailnet forwards and see them after GOST restarts. Creating a forward must preserve existing unrelated configuration. A listening-port conflict must not add a saved entry, and the file writer must refuse a symbolic link or a config that changed after staging.
<!-- /akb-spec:v1:tunnel-persistence -->
