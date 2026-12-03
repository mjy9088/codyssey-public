<!-- akb-spec:format:v1 -->

# Environment bootstrap and workstation setup

[Review inventory](review-inventory.md)

Unreviewed draft for the [historical source baseline](coverage-env.md). For the supported setup-c entry point, see the [current classroom setup guide](../environment/codyssey-init/README.md).

<!-- akb-spec:v1:setup-optional-choices -->
Environment bootstrap must evaluate Tailnet setup, managed `j`, and macOS preference changes independently. An explicit `0` or `1` sets the corresponding choice; without an override, Enter or a noninteractive run declines it.
<!-- /akb-spec:v1:setup-optional-choices -->

<!-- akb-spec:v1:setup-remote-install -->
The downloadable environment installer must stage release files before replacing installer-owned content, preserve existing user `.env` and GOST configuration, and refuse non-owned replacements. An interrupted release update must not be allowed to start the installed services as a complete release.
<!-- /akb-spec:v1:setup-remote-install -->

<!-- akb-spec:v1:setup-reused-tools -->
Workstation preparation must reuse a working Docker engine without starting OrbStack. If the Docker CLI is missing but the supported OrbStack tools are already installed, preparation must be able to use the bundled CLI and register missing plugins without replacing existing plugin entries.
<!-- /akb-spec:v1:setup-reused-tools -->

<!-- akb-spec:v1:setup-preparation-lifecycle -->
The optional Tailnet preparation worker may run while prompts are open, but it must not read terminal input or inherit the auth key. A failed preparation must stop service startup. Interruption must restore terminal settings and clean up owned preparation processes and temporary state.
<!-- /akb-spec:v1:setup-preparation-lifecycle -->

<!-- akb-spec:v1:setup-diagnostic-log -->
Bootstrap diagnostic logs must contain lifecycle metadata, not raw command output, authentication input, or login URLs. Failure reporting may offer to send the log through a controlling terminal; Enter accepts, while decline, EOF, or absence of that terminal must not send it.
<!-- /akb-spec:v1:setup-diagnostic-log -->

<!-- akb-spec:v1:setup-shell-configuration -->
Shell setup must preserve a symlinked startup file as a symlink and avoid adding duplicate managed configuration on repeat. A failed write must preserve the existing configuration.
<!-- /akb-spec:v1:setup-shell-configuration -->

<!-- akb-spec:v1:setup-managed-launcher -->
The opt-in managed `j` launcher must preserve an existing unowned command with that name. The installed launcher must forward quoted arguments unchanged and use the installed environment directory rather than the caller's directory.
<!-- /akb-spec:v1:setup-managed-launcher -->

<!-- akb-spec:v1:setup-terminal-preferences -->
The iTerm2 setup must preserve an existing application rather than replacing it. Its preference operation must change only the default profile and restore prior preferences if importing the replacement fails.
<!-- /akb-spec:v1:setup-terminal-preferences -->

<!-- akb-spec:v1:setup-macos-preferences -->
macOS setup must permit scoped preference changes without changing unrelated settings. It must preserve existing Dock items when clean-Dock setup is declined and add the requested launcher without duplicating it on repeat.
<!-- /akb-spec:v1:setup-macos-preferences -->

<!-- akb-spec:v1:setup-hangul-activation -->
The Gureum setup must confirm that Hangul is the current input source before reporting activation. Pending approval or a rejected selection must allow bounded retry and a desktop recovery prompt rather than treating the enable request as success.
<!-- /akb-spec:v1:setup-hangul-activation -->

<!-- akb-spec:v1:setup-macos-recovery -->
A macOS preference group that cannot be backed up must not be modified. A failed write must restore that group's previous state without preventing independent preference groups from being attempted.
<!-- /akb-spec:v1:setup-macos-recovery -->

<!-- akb-spec:v1:setup-sdk-operations -->
The setup SDK must expose independently invocable workstation and Tailnet operations, with operation-specific options. Concurrent calls must not require changing global setup choices to apply different preferences or authentication modes.
<!-- /akb-spec:v1:setup-sdk-operations -->
