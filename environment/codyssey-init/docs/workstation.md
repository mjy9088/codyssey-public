# Gureum on classroom macOS

From the repository root, run `sh init.sh --run classroom-input` in the logged-in macOS desktop. The task looks for a preinstalled Gureum bundle in `/Library/Input Methods`, then `~/Library/Input Methods`. It does not install Gureum. Missing Gureum or Swift tools produces a skip reason.

Choose **Allow** if macOS asks to activate the input source. Activation checks the live Input menu state for up to 120 seconds. If it stalls, select **Gureum Hangul 2-set** in the Input menu while the task is still running, or add it under **System Settings → Keyboard → Text Input → Edit** and retry the same command. Existing Latin layouts are preserved; the superseded Apple Korean source is disabled only after Gureum selection is confirmed.

Select setup-c’s `mac-shortcuts` task as well to configure Control-Space for input switching and Command-Space for Spotlight. See the [desktop typing check](verification.md#terminal-typing-check) to verify actual composition and switching.

## Diagnose or restore

In a second Terminal window in `environment/codyssey-init`, use `/usr/bin/swift enable-korean.swift --diagnose-gureum snapshot` before and after clicking Allow. The trace includes the current source and enable/select state, not the time of the Allow click. `--current-source` prints the current input source ID; for Hangul use `org.youknowone.inputmethod.Gureum.han2`.

Before making changes, the classroom task exports the current input preferences to `input-sources.plist` in the printed backup directory under `~/Library/Application Support/codyssey-init/macos-backups/`. Restore a chosen snapshot with `defaults import com.apple.HIToolbox /path/to/input-sources.plist` and sign back in if needed. Restoring a domain also reverts later changes in that domain. setup-c manages its own preference backups under `~/Library/Application Support/setup-c/`.
