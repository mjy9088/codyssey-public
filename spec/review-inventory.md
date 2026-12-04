<!-- akb-spec:format:v1 -->

# Codyssey spec review inventory

Status: unreviewed throughout. This provisional inventory does not record an AKB decision.

Baseline: `2099fdfbcba81ef53a2e04f8098efa62f0dd3c70`. The scope is the public tracked tree: repository tooling, workstation and Tailnet tooling, and all 16 coursework projects. One row is one reviewable feature and one managed block. Evidence names implementation files and existing test assertions or executable lab checks. Tests are cited as source evidence, not as a claim that the suites ran for this candidate. Mock, emulator, and synthetic results do not prove live behavior.

The environment entries describe the historical source baseline, not the current installer; see [environment coverage](coverage-env.md) for the current setup boundary. The retired SDK cleanup and GOST checks cited below are source evidence from `0ee7dd9e138c557f081f394a38a942f6b11b2d85`, not active checks on `main`. The coursework entries also cite regressions carried forward to `main` after the baseline.

See [remaining work](#remaining-work) for branch integration prerequisites and unresolved priorities for the restored drafts and tests.

In the evidence column, `code; checks` separates implementation from tests. Paths are relative to repository root for Repo, `environment/codyssey-init/` for Setup, Tailnet and VM, and `coursework/<area>/` for course IDs. Review the [bundles](#suggested-review-bundles) for block locations. Approve, revise, or reject each assertion on its own; rows with a question reference exclude the open part of the expectation from their blocks.

## P0: Security, data loss, and public contracts

| Block ID | Title | Importance | Area | Evidence (files and tests) | Decision needed |
| --- | --- | --- | --- | --- | --- |
| `repo-bootstrap-entry` | Local and downloaded bootstrap entry | P0 | Repo | `init.sh`; `tests/init-test.sh` | Keep remote fallback? Q01 |
| `repo-coursework-context` | Generated context allowlist | P0 | Repo | `scripts/coursework.sh`; `tests/coursework-workflow-test.sh` | Keep tracked-only input? |
| `repo-docker-privacy` | Active Docker context exclusions | P0 | Repo | `coursework/B1-2/.dockerignore`, `environment/codyssey-init/.dockerignore` and peer policies; `tests/docker-context-policy-test.sh` | Keep exclusions as release boundary? |
| `repo-pages-package` | Publish only runtime site assets | P0 | Repo | `scripts/package-pages.sh`; `tests/pages-package-test.sh` | Keep artifact allowlist? |
| `repo-pages-prefix` | Repository-prefix Pages routing | P0 | Repo | `.github/workflows/b1-1-pages.yml`, `coursework/B1-2/src/App.tsx`; `coursework/B1-2/tests/pages-smoke.mjs` (offline Chromium) | Keep prefixed, hash-routed deployment? Q02 |
| `repo-skills-recovery` | Installer rollback and lock retention | P0 | Repo | `scripts/lib/pstack.mjs`; `tests/pstack-installer.test.mjs` (replacement, rollback, concurrency) | Retain failed rollback state? |
| `repo-submission-consent` | Explicit consent before ref replacement | P0 | Repo | `scripts/publish-coursework.sh`; `tests/publish-coursework-test.sh` (fake destination and terminal) | Keep confirmed force-push? |
| `repo-submission-prepare` | Exact-revision standalone submission | P0 | Repo | `scripts/publish-coursework.sh`, `scripts/coursework.sh`; `tests/publish-coursework-test.sh`, `tests/coursework-workflow-test.sh` | Keep committed snapshot as source? |
| `setup-diagnostic-log` | Diagnostic privacy and upload prompt | P0 | Setup | `lib/logging.sh`, `init.sh`, `next-script.zsh`; `tests/diagnostic-upload-test.py` (fake upload) | Keep metadata boundary? Q03 |
| `setup-macos-recovery` | Preference backup and group rollback | P0 | Setup | `macos-setup.sh`; `tests/macos-setup-test.py` (export and write failure) | Keep independent group recovery? |
| `setup-remote-install` | Preserve user state during remote updates | P0 | Setup | `init.sh`, `next-script.zsh`; `tests/bootstrap-remote.sh` (staging, pending install and user files) | Keep pending-install guard? Q01 |
| `setup-sdk-operations` | Independent setup SDK operations | P0 | Setup | `sdk/setup.mts`; `tests/setup-sdk-test.mts` (historical: independent operation choices, subprocess and temporary storage cleanup after output delivery failure) | Commit to this SDK boundary? Q04 |
| `setup-shell-configuration` | Preserve shell files across writes | P0 | Setup | `scripts/configure-shell.sh`; `tests/installer-recovery-test.py` | Keep symlink and repeat-run behavior? |
| `tailnet-authentication` | Private prompt and auth recovery | P0 | Tailnet | `lib/auth.sh`, `next-script.zsh`; `tests/auth-prompt-test.sh`, `tests/installer-recovery-test.py` | Keep saved and browser retry choices? |
| `tailnet-proxy-routing` | Proxy routing and control ownership | P0 | Tailnet | `chrome-extension/proxy.mjs`; `tests/chrome-extension-test.mjs` | Keep proxy-only Tailnet routing? Q05 |
| `tailnet-upgrade-guard` | Block unsafe legacy GOST takeover | P0 | Tailnet | `lib/readiness.zsh`; `tests/bootstrap-runtime.sh`, `tests/bootstrap-remote.sh` | Keep manual migration prerequisite? |
| `tunnel-forward-policy` | Loopback bind and private destination constraints | P0 | Tailnet | `tunnel-ui/server/policy.mjs`; `tunnel-ui/test/policy.test.mjs` | Keep restricted address and port policy? |
| `tunnel-owner-api` | Local owner API and health endpoint | P0 | Tailnet | `tunnel-ui/server/http.mjs`, `tunnel-ui/server/main.mjs`, `docker-compose.yml`; `tunnel-ui/test/browser.test.mjs` (historical: owner boundary and health while GOST is stopped) | Keep authenticated list and add only? |
| `tunnel-persistence` | Preserve existing tunnel configuration | P0 | Tailnet | `tunnel-ui/server/config-file.mjs`, `tunnel-ui/server/tunnels.mjs`; `tunnel-ui/test/policy.test.mjs`, `tunnel-ui/test/browser.test.mjs` (historical: live GOST, overlapping saves, external edit, rollback, retry and restart) | Keep append-only editor? Q06 |
| `vm-fusion-base-identity` | Verified guest identity and preset scope | P0 | VM | `scripts/verify-intel-macos.sh`, `scripts/vm-fusion.sh`; `tests/vm-orchestration-test.py` | Keep trust-on-verified-key boundary? |
| `vm-fusion-installer` | Installer authorization and foreground checks | P0 | VM | `scripts/create-fusion-installer.sh`, `scripts/intel-macos-vm/fusion_console.py`; `tests/installer-recovery-test.py`, `tests/fusion-install-console-test.py` | Keep gated installer automation? |
| `vm-fusion-lifecycle` | Protect existing bundles and failed clones | P0 | VM | `scripts/create-macos-vm.sh`, `scripts/vm-fusion.sh`; `tests/vm-orchestration-test.py` (collision, failure and shutdown) | Keep failed guests for inspection? |
| `vm-guest-docker-isolation` | Local Docker context and honest verification result | P0 | VM | `scripts/verify-macos-vm.sh`; `tests/vm-guest-test.py` | Keep remote Docker disallowed? |
| `vm-guest-docker-ownership` | Only stop the owned Colima profile | P0 | VM | `scripts/prepare-macos-vm.sh`; `tests/vm-guest-test.py` | Keep profile ownership rule? |
| `vm-guest-transfer` | Source-only guest payload | P0 | VM | `scripts/create-macos-vm.sh`, `scripts/vm-files.sh`; `tests/vm-orchestration-test.py` (payload and auth exclusions) | Keep local runtime state out of guest payloads? |
| `vm-tart-lifecycle` | Stop or retain only the owned guest | P0 | VM | `scripts/create-macos-vm.sh`, `scripts/vm-tart.sh`; `tests/vm-orchestration-test.py` | Keep retention after a failed check? |
| `vm-tart-source` | Pinned image and collision checks | P0 | VM | `scripts/create-macos-vm.sh`, `scripts/vm-tart.sh`; `tests/vm-orchestration-test.py` | Keep pinning and collision policy? |
| `portfolio-contact` | Contact validation without submission | P0 | B1-1 | `index.html`, `js/domain/contact.js`, `js/ui/contact.js`; `tests/interface.spec.mjs`, `tests/contact-rules.spec.mjs`, `tests/state-boundaries.spec.mjs` | Keep contact strictly a demo? |
| `portfolio-project-safety` | External metadata and destination safety | P0 | B1-1 | `js/domain/projects.js`, `js/ui/projects.js`; `tests/projects.spec.mjs`, `tests/unit/projects.test.mjs` | Keep text-only metadata and GitHub-only destinations? |
| `workshops-deployment-config` | Remote Firebase build settings | P0 | B1-2 | `vite.config.ts`, `src/lib/firebase.ts`; `tests/deployment-build.sh` | Keep required settings and prefix support? |
| `workshops-document-identity` | Firestore document is identity authority | P0 | B1-2 | `src/lib/workshop-store.ts`, `src/lib/workshop.ts`, `src/pages/WorkshopDetailPage.tsx`; `tests/workshop-integrity.spec.ts` | Keep stored `id` fields nonauthoritative? |
| `workshops-navigation` | Browser route contract | P0 | B1-2 | `src/App.tsx`, `src/components/AppLayout.tsx`; `tests/app.spec.ts`, `tests/navigation.spec.ts` | Preserve the route family? |
| `workshops-operator-credentials` | Explicit Firebase credential boundary | P0 | B1-2 | `scripts/firebase-live.sh`, `ops/firebase/credentials.mjs`, `ops/firebase/main.mjs`; `ops/firebase/launcher.test.mjs`, `ops/firebase/runtime.test.mjs` | Keep explicit store and local-only logout? |
| `workshops-provisioning` | Scoped plan and apply | P0 | B1-2 | `ops/firebase/request.mjs`, `ops/firebase/provision.mjs`; `ops/firebase/provision.test.mjs`, `ops/firebase/runtime.test.mjs` | Keep two-step mutations and rerun recovery? Q07 |
| `workshops-unauthenticated-access` | Deny signed-out database access | P0 | B1-2 | `firestore.rules`, `src/context/AuthContext.tsx`; `tests/emulator-auth.spec.ts` | Retain signed-out denial? Q08 |
| `workshops-verifier-endpoints` | Reject non-emulator administration targets | P0 | B1-2 | `tests/emulator-endpoints.ts`; `tests/emulator-endpoints.test.ts` | Keep the local-project and local-host restriction? |
| `budget-command-surface` | Budget CLI commands and selected data directory | P0 | B2-1 | `budget_app/cli.py`; `tests/test_cli_contract.py`, `tests/test_ledger.py` | Keep command names and store selection? |
| `budget-csv` | CSV compatibility and overwrite guard | P0 | B2-1 | `budget_app/csv_adapter.py`, `budget_app/service.py`; `tests/test_ledger.py`, `tests/test_regressions.py` | Keep exact header and skip-row behavior? |
| `budget-ledger-mutation` | Non-destructive transaction changes | P0 | B2-1 | `budget_app/service.py`, `budget_app/storage.py`; `tests/test_ledger.py`, `tests/test_regressions.py` (separate CLI readers before and after commit) | Keep single-write atomicity? Q10 |
| `budget-ledger-storage` | Persistent ledger, categories and budgets | P0 | B2-1 | `budget_app/storage.py`; `tests/test_ledger.py` | Keep the three-file store? |
| `budget-money-summary` | Exact money and budget comparison | P0 | B2-1 | `budget_app/models.py`, `budget_app/service.py`; `tests/test_ledger.py` | Keep exact minor units? |
| `text-utils-initials` | Unicode initials export | P0 | B2-2 | `src/text-utils.mjs`; `tests/text-utils.test.mjs` | Keep the exported helper contract? |
| `text-utils-slug` | ASCII slug export | P0 | B2-2 | `src/text-utils.mjs`; `tests/text-utils.test.mjs` | Keep the exported helper contract? |
| `text-utils-whitespace` | Whitespace compaction export | P0 | B2-2 | `src/text-utils.mjs`; `tests/text-utils.test.mjs` | Keep the exported helper contract? |
| `azure-deployer-scope` | Resource-group-only deployer role | P0 | B3-1 | `infrastructure/access-bootstrap/main.tf`; `infrastructure/access-bootstrap/tests/access-bootstrap.tftest.hcl` (mock provider) | Keep role scope and action limits? Q11 |
| `azure-inbound-policy` | Limited public web and key-only SSH | P0 | B3-1 | `infrastructure/deployment/security.tf`, `infrastructure/deployment/compute.tf`, `infrastructure/deployment/variables.tf`; `infrastructure/deployment/tests/deployment.tftest.hcl` (mock provider) | Keep public HTTP and single-host SSH policy? Q11 |
| `azure-network-topology` | Azure topology and public outputs | P0 | B3-1 | `infrastructure/deployment/network.tf`, `infrastructure/deployment/compute.tf`, `infrastructure/deployment/outputs.tf`; `infrastructure/deployment/tests/deployment.tftest.hcl` (mock provider) | Keep the outputs and address model? |
| `git-draft-api` | Opt-in remote draft transport | P0 | B3-2 | `src/ai_git_review/application.py`, `src/ai_git_review/openai.py`; `tests/test_git_cli.py`, `tests/test_api_transport.py` (fake transport) | Keep explicit opt-in and key-safe failures? Q12 |
| `git-draft-read-only` | Read Git changes without applying drafts | P0 | B3-2 | `src/ai_git_review/git_data.py`, `src/ai_git_review/cli.py`; `tests/test_git_cli.py` | Keep the tool read-only? |
| `git-draft-safe-context` | Mask and bound default draft context | P0 | B3-2 | `src/ai_git_review/safety.py`, `src/ai_git_review/policy.py`; `tests/test_review.py` | Keep best-effort masking? Q12 |
| `monitor-private-verifier` | Separate B4-1 private and synthetic runs | P0 | B4-1 | `scripts/verify.sh`, `scripts/verify-private.sh`, `scripts/private-paths.sh`; `tests/verify-routing.sh`, `tests/private-wrapper-guards.sh` | Keep routing and input boundaries? Q13 |
| `resources-private-evidence` | Bind result to input, run and case identity | P0 | B4-2 | `bin/check-private-result.sh`; `tests/private-result.sh` (synthetic logs) | Keep all case evidence gates? Q13 |
| `resources-private-routing` | Separate B4-2 private and synthetic runs | P0 | B4-2 | `scripts/verify.sh`, `scripts/observe-private.sh`, `scripts/private-paths.sh`; `tests/verify-routing.sh`, `tests/private-wrapper-guards.sh` | Keep private input routing? Q13 |
| `mini-git-cli` | Mini Git command interface | P0 | B5-2 | `main.py`, `mini_git/cli.py`; `tests/test_cli.py` | Keep the simulator interface distinct from Git? |
| `redis-cli` | Mini Redis command interface | P0 | B5-1 | `src/mini_redis/cli.py`; `tests/test_cli.py` | Keep the REPL allowlist? |
| `redis-memory` | Byte limit, safe OOM and LRU eviction | P0 | B5-1 | `src/mini_redis/store.py`; `tests/test_store.py` | Keep limit and eviction semantics? |
| `sql-library-schema` | SQLite table and constraint contract | P0 | B6-1 | `sql/01_schema.sql`; `scripts/check.sh` (schema and rejected writes) | Keep table, key and date constraints? Q14 |
| `catalog-book-lifecycle` | Book forms and mutation responses | P0 | B6-2 | `src/book_catalog/routers/books.py`, `src/book_catalog/templates/book_form.html`; `tests-browser/catalog.spec.js` (invalid form tokens leave records unchanged, valid retries) | Preserve the POST routes and redirects? Q15 |
| `catalog-durable-data` | SQLite record durability | P0 | B6-2 | `src/book_catalog/database.py`, `src/book_catalog/repositories/books.py`; `tests/test_book_service.py` (restart) | Keep durable local storage? |
| `catalog-html-routes` | Standalone HTML routes and missing book response | P0 | B6-2 | `src/book_catalog/routers/home.py`, `src/book_catalog/routers/books.py`; `tests/test_app.py`, `tests-browser/catalog.spec.js` | Preserve the HTML route family? Q15 |
| `lending-csrf` | Signed login token and session-bound CSRF | P0 | B6-3 | `src/book_catalog/auth/csrf.py`, `src/book_catalog/security.py`, `src/book_catalog/routers/auth.py`; `tests/test_csrf.py`, `tests-browser/auth.spec.ts` (invalid login token and token from another session) | Keep token split? Q16 |
| `lending-history-constraints` | Preserve lending history and ownership | P0 | B6-3 | `src/book_catalog/services/books.py`, `src/book_catalog/models/loan.py`, `src/book_catalog/models/session.py`; `tests/test_book_service.py`, `tests/test_constraints.py` | Retain book restriction and user cascade? |
| `lending-loan-capacity` | Concurrent copy and duplicate protection | P0 | B6-3 | `src/book_catalog/repositories/loans.py`, `src/book_catalog/repositories/books.py`; `tests/test_lending_concurrency.py`, `tests/test_loan_service.py` | Keep current lending limits? |
| `lending-loan-return` | Only the borrower can return once | P0 | B6-3 | `src/book_catalog/services/loans.py`, `src/book_catalog/routers/loans.py`; `tests/test_loan_service.py` | Keep borrower-only return? |
| `lending-route-access` | Protected routes and safe login redirects | P0 | B6-3 | `src/book_catalog/security.py`, `src/book_catalog/routers/auth.py`; `tests/test_app.py`, `tests-browser/auth.spec.ts` | Keep member-only route boundary? Q16 |
| `lending-session` | Opaque durable session and invalidation | P0 | B6-3 | `src/book_catalog/services/auth.py`, `src/book_catalog/repositories/sessions.py`, `src/book_catalog/auth/passwords.py`, `src/book_catalog/routers/auth.py`; `tests/test_auth_service.py`, `tests/test_passwords.py`, `tests-browser/auth.spec.ts` (cookie clearing and rejection of a revoked session) | Keep server-side sessions? Q16 |
| `lab-dind-reset` | Confirm destructive workstation reset | P0 | E1-1 | `lab.bash`, `docker-compose.yml`; `tests/lab-cli-test.sh` (fake Docker) | Keep typed confirmation and retained images? |
| `quiz-save-recovery` | Retry unsaved game state on exit | P0 | E1-2 | `quiz_game/src/quiz_game/__main__.py`, `quiz_game/src/quiz_game/storage.py`; `quiz_game/tests/test_application.py` (filesystem failure, interruption and retry), `quiz_game/tests/test_storage.py` | Keep retry and explicit failure? Q17 |
| `quiz-state` | JSON state and non-overwriting backup | P0 | E1-2 | `quiz_game/src/quiz_game/storage.py`, `quiz_game/src/quiz_game/__main__.py`; `quiz_game/tests/test_storage.py`, `quiz_game/tests/test_application.py` (malformed JSON and older backup preserved during recovery) | Keep JSON and numbered backups? Q17 |

## P1: Core user features

| Block ID | Title | Importance | Area | Evidence (files and tests) | Decision needed |
| --- | --- | --- | --- | --- | --- |
| `repo-coursework-materialize` | Safe per-course workflow generation | P1 | Repo | `scripts/coursework.sh`, `coursework-tools/justfile`; `tests/coursework-workflow-test.sh` | Keep generated file ownership rule? |
| `setup-hangul-activation` | Confirm or recover Hangul activation | P1 | Setup | `enable-korean.swift`; `tests/gureum-activation-test.swift` (simulated input-source state) | Keep bounded retry and desktop recovery? Q04 |
| `setup-macos-preferences` | Scoped macOS and Dock choices | P1 | Setup | `macos-setup.sh`; `tests/macos-setup-test.py`, `tests/options-test.py` | Keep scoped preferences and opt-in Dock launcher? |
| `setup-optional-choices` | Independent setup opt-ins | P1 | Setup | `init.sh`, `lib/options.sh`; `tests/options-test.py` | Keep default-decline optional setup? |
| `setup-preparation-lifecycle` | Background preparation and cancellation | P1 | Setup | `lib/preparation.sh`, `scripts/prepare-startup.sh`, `init.sh`; `tests/startup-overlap-test.sh`, `tests/preparation-safety-test.sh` | Keep concurrent setup with terminal ownership? |
| `setup-reused-tools` | Reuse local Docker or OrbStack tools | P1 | Setup | `lib/bootstrap-tools.sh`, `scripts/install-orbstack.sh`; `tests/preinstalled-tools-test.py` | Keep preservation of existing tool setup? |
| `tailnet-browser-cache` | Verified portable browser cache | P1 | Tailnet | `scripts/tailnet-browser.sh`; `tests/portable-browser-test.py` | Keep preserve-on-failure cache behavior? |
| `tailnet-readiness` | Connected, login pending, and failed outcomes | P1 | Tailnet | `next-script.zsh`, `lib/readiness.zsh`; `tests/bootstrap-runtime.sh`, `tests/installer-recovery-test.py` | Keep readiness distinct from login? |
| `tailnet-runtime` | Ephemeral Tailnet state and DNS | P1 | Tailnet | `docker-compose.yml`, `tailscale-entrypoint.sh`, `scripts/tailnet-dns.sh`; `tests/bootstrap-static.sh`, `tests/tailnet-dns-test.sh` | Keep Tailscale state ephemeral? Q05 |
| `vm-fusion-cache` | Cached Intel base reuse and invalidation | P1 | VM | `scripts/intel-macos-vm/run-unattended.sh`; `tests/vm-orchestration-test.py` (cache and concurrency) | Keep commit-keyed reuse? |
| `vm-preinstalled-image` | Validate and retain a prepared base | P1 | VM | `scripts/create-preinstalled-macos-image.sh`, `scripts/create-macos-vm.sh`, `scripts/check-preinstalled-apps.py`; `tests/preinstalled-tools-test.py`, `tests/vm-orchestration-test.py` | Keep the prepared image path? |
| `portfolio-project-retry` | Recover from an unavailable project feed | P1 | B1-1 | `js/data/github.js`, `js/ui/projects.js`; `tests/projects.spec.mjs`, `tests/retry-focus.spec.mjs` | Keep separate empty/error and explicit retry? |
| `portfolio-project-selection` | Select and filter recent non-fork projects | P1 | B1-1 | `js/data/github.js`, `js/domain/projects.js`, `js/ui/projects.js`; `tests/projects.spec.mjs`, `tests/unit/projects.test.mjs` | Keep the record and display budgets? |
| `portfolio-static-content` | Responsive page without working JavaScript | P1 | B1-1 | `index.html`, `css/style.css`, `js/app.js`; `tests/interface.spec.mjs`, `tests/progressive.spec.mjs` | Keep progressive content availability? |
| `workshops-auth-recovery` | Anonymous authentication and retry | P1 | B1-2 | `src/context/AuthContext.tsx`, `src/lib/auth-failure.ts`, `src/pages/NewWorkshopPage.tsx`; `tests/auth-configuration.spec.ts`, `tests/navigation.spec.ts`, `tests/auth-lifecycle.test.ts` | Keep the recoverable authentication gate? |
| `workshops-crud` | Validated durable workshop management | P1 | B1-2 | `src/components/WorkshopForm.tsx`, `src/lib/workshop.ts`, `src/lib/workshop-store.ts`; `tests/app.spec.ts`, `tests/submission-integrity.spec.ts`, `tests/workshop.test.ts` | Keep the validated CRUD flow? |
| `workshops-mutation-retry` | Retain drafts and recover rejected writes | P1 | B1-2 | `src/pages/NewWorkshopPage.tsx`, `src/pages/EditWorkshopPage.tsx`, `src/pages/WorkshopDetailPage.tsx`; `tests/mutation-recovery.spec.ts`, `tests/app.spec.ts` | Keep drafts and a retry after failure? |
| `workshops-read-recovery` | Recover safely from invalid and stale reads | P1 | B1-2 | `src/hooks/useWorkshop.ts`, `src/hooks/useWorkshops.ts`; `tests/detail-recovery.spec.ts`, `tests/app.spec.ts`, `tests/workshop-hooks-lifecycle.test.ts` | Keep safe error copy and request ownership? |
| `workshops-search` | Schedule text search and result count | P1 | B1-2 | `src/pages/WorkshopsPage.tsx`; `tests/app.spec.ts` (title search, facilitator case folding, combined status filter, result count and page reset) | Keep text search? Q09 |
| `budget-category-lifecycle` | Manage only unused category removal | P1 | B2-1 | `budget_app/cli.py`, `budget_app/service.py`; `tests/test_cli_contract.py` | Keep referential removal guard? |
| `budget-errors` | Concise corrupt-data and interruption failures | P1 | B2-1 | `budget_app/cli.py`, `budget_app/storage.py`; `tests/test_ledger.py`, `tests/test_regressions.py` | Keep line context on corrupt input? |
| `budget-list-search` | Filter ledger in date and ID order | P1 | B2-1 | `budget_app/service.py`, `budget_app/storage.py`; `tests/test_ledger.py`, `tests/test_regressions.py` | Keep reverse chronological order and tie-break? |
| `text-git-conflicts` | Repeatable Git conflict resolution | P1 | B2-2 | `verify/check.sh` (unmerged index, resolution, unchanged tree after amend) | Keep both conflict exercises? Q18 |
| `text-git-recovery` | Reset, revert and stash practice | P1 | B2-2 | `verify/check.sh` (staged state, ancestry, restored data in a disposable repo) | Keep local-only recovery practice? Q18 |
| `azure-web-bootstrap` | Pinned Ubuntu and static NGINX service | P1 | B3-1 | `infrastructure/deployment/compute.tf`, `infrastructure/deployment/cloud-init.yaml`, `web/health`, `web/index.html`; `infrastructure/deployment/tests/deployment.tftest.hcl`, `verify/check.sh` (local rendering and HTTP) | Keep the image and static health contract? Q11 |
| `git-draft-fixture` | Offline commit and PR drafts | P1 | B3-2 | `src/ai_git_review/backends.py`, `src/ai_git_review/policy.py`; `tests/test_git_cli.py`, `tests/test_review.py` | Keep offline backend and draft format? |
| `monitor-samples` | Log resource samples and threshold warnings | P1 | B4-1 | `bin/monitor.sh`; `tests/run.sh` (synthetic app) | Keep resource and threshold set? |
| `monitor-service-check` | Process, listening socket and firewall check | P1 | B4-1 | `bin/monitor.sh`; `tests/run.sh` (synthetic app) | Keep firewall absence advisory? |
| `monitor-statistics` | Summarize whole monitor logs | P1 | B4-1 | `bin/report.sh`; `tests/run.sh` (sample count and malformed input) | Keep fail-on-malformed report? |
| `resources-comparison-lab` | Compare memory, CPU and deadlock cases | P1 | B4-2 | `fixture/resource-fixture.c`; `tests/run.sh` (paired synthetic cases) | Keep the three paired demonstrations? |
| `resources-deadline` | Bound supervisor child lifetime | P1 | B4-2 | `bin/supervise.sh`; `tests/run.sh` (deadline marker and termination) | Keep deadline escalation? |
| `resources-process-sampling` | PID-bound resource samples | P1 | B4-2 | `bin/monitor.sh`; `tests/run.sh` (interval and stat parsing, samples) | Keep this sample contract? |
| `redis-expiration` | Expiry and overwrite behavior | P1 | B5-1 | `src/mini_redis/store.py`; `tests/test_store.py` | Keep expiry reset on overwrite? |
| `redis-key-value` | In-memory create, read, list and delete | P1 | B5-1 | `src/mini_redis/store.py`; `tests/test_cli.py`, `tests/test_store.py` | Keep nil and enumeration semantics? |
| `mini-git-graph` | Shortest path and merge ancestors | P1 | B5-2 | `mini_git/algorithms.py`, `mini_git/repository.py`; `tests/test_algorithms.py`, `tests/test_repository.py` | Keep path tie-break and ancestor deduplication? |
| `mini-git-history` | Branch divergence and two-parent merges | P1 | B5-2 | `mini_git/repository.py`, `mini_git/model.py`; `tests/test_repository.py`, `tests/test_cli.py` | Keep simulator merge behavior? |
| `mini-git-log` | Topological, date and author logs | P1 | B5-2 | `mini_git/repository.py`, `mini_git/algorithms.py`, `mini_git/cli.py`; `tests/test_algorithms.py`, `tests/test_repository.py` | Keep parents-first default? |
| `mini-git-search` | Find commits by keyword and author | P1 | B5-2 | `mini_git/repository.py`, `mini_git/cli.py`; `tests/test_repository.py`, `tests/test_cli.py` | Keep keyword and author search modes? |
| `sql-library-fixture` | Seeded data and inspection reports | P1 | B6-1 | `sql/02_seed.sql`, `sql/03_queries.sql`; `scripts/check.sh`, `results/expected.txt` | Keep fixture and report scope? |
| `sql-library-mutations` | Demonstrate rental writes on a fixture | P1 | B6-1 | `sql/03_queries.sql`; `scripts/check.sh` (snapshot and final state) | Keep query demonstration semantics? Q14 |
| `catalog-search` | Search and empty catalog views | P1 | B6-2 | `src/book_catalog/routers/books.py`, `src/book_catalog/repositories/books.py`, `src/book_catalog/templates/book_list.html`; `tests-browser/catalog.spec.js` | Keep searchable catalog at narrow widths? |
| `lending-book-lifecycle` | Member catalog management | P1 | B6-3 | `src/book_catalog/routers/books.py`, `src/book_catalog/services/books.py`; `tests-browser/catalog.spec.ts`, `tests/test_page_contracts.py` | Keep member catalog edits? Q16 |
| `lending-loan-views` | Member loan views reflect stored transitions | P1 | B6-3 | `src/book_catalog/routers/loans.py`, `src/book_catalog/services/loans.py`, `src/book_catalog/services/loan_views.py`; `tests/test_loan_service.py`, `tests-browser/loans.spec.ts` | Keep loan viewing and transition flow? |
| `lab-container-storage` | Observe bind and named volume persistence | P1 | E1-1 | `docker-compose.yml`; `scripts/40-storage.bash` (live bind edit and recreated container reads) | Keep both storage checks? |
| `lab-dind-lifecycle` | Workstation startup and bounded readiness | P1 | E1-1 | `lab.bash`, `docker-compose.yml`; `tests/lab-cli-test.sh` | Keep bounded polling and status output? |
| `lab-workstation-exercises` | Shell, nested Docker and disposable Git setup | P1 | E1-1 | `lab.bash`, `scripts/lib.bash`; `scripts/10-cli-and-permissions.bash`, `scripts/20-environment-and-docker.bash`, `scripts/50-git.bash` (embedded assertions) | Keep the checked exercise sequence? |
| `quiz-console` | Play, add, list and inspect quiz scores | P1 | E1-2 | `quiz_game/src/quiz_game/console.py`, `quiz_game/src/quiz_game/__main__.py`; `quiz_game/tests/test_console.py`, `quiz_game/tests/test_project_contract.py` | Keep the console menu and retry flow? |
| `quiz-scoring` | Completed quiz and best-score comparison | P1 | E1-2 | `quiz_game/src/quiz_game/game.py`, `quiz_game/src/quiz_game/models.py`; `quiz_game/tests/test_game.py`, `quiz_game/tests/test_models.py` | Keep accuracy-first scoring? |
| `npu-json-cases` | Batch scoring and case-local validation | P1 | E1-3 | `main.py`, `data.json`; `tests/test_main.py`, `tests/test_flows.py` (out-of-range numeric conversion does not abort the batch), `tests/test_contract.py` | Keep case isolation and labels? Q19 |
| `npu-manual` | Interactive matrix scoring and tie behavior | P1 | E1-3 | `main.py`; `tests/test_main.py`, `tests/test_flows.py` (row retry and characterization at the exact tolerance) | Keep the tie result and row retry? Q19 |
| `npu-performance` | Ten-call MAC timing table | P1 | E1-3 | `main.py`; `tests/test_flows.py` (measured call count and reported sizes) | Keep the timing unit and repetition count? |

## P2: Supporting features

| Block ID | Title | Importance | Area | Evidence (files and tests) | Decision needed |
| --- | --- | --- | --- | --- | --- |
| `repo-integrity` | Tracked repository integrity scanner | P2 | Repo | `scripts/check-repository.sh`; `tests/repository-integrity-test.sh` | Keep the layout and local link checks? |
| `repo-skills-install` | Install only selected skills | P2 | Repo | `scripts/setup-pstack.mjs`, `scripts/lib/pstack.mjs`; `tests/pstack-installer.test.mjs` | Keep the installer-owned selection? |
| `repo-verifier-lifecycle` | Consistent Docker verifier cleanup | P2 | Repo | `coursework/B1-2/scripts/verify.sh`, `coursework/B4-1/scripts/verify.sh`, `coursework/B4-2/scripts/verify.sh`, `coursework/B5-1/scripts/verify.sh`, `coursework/B6-2/scripts/verify.sh`, `coursework/B6-3/scripts/verify.sh`; `coursework/B1-2/tests/verify-lifecycle.sh`, `coursework/B4-1/tests/verify-lifecycle.sh`, `coursework/B4-2/tests/verify-lifecycle.sh`, `coursework/B5-1/tests/verify-lifecycle.sh`, `coursework/B6-2/tests/test_verify_orchestration.sh`, `coursework/B6-3/tests/test_verify_orchestration.sh` | Keep the shared lifecycle expectations? Q02 |
| `setup-managed-launcher` | Optional argument-preserving launcher | P2 | Setup | `scripts/install-managed-j.sh`; `tests/managed-j-runtime.sh` | Keep launcher non-overwrite behavior? |
| `setup-terminal-preferences` | Preserve iTerm2 and restore failed preferences | P2 | Setup | `scripts/install-iterm2.sh`, `scripts/configure-iterm2.sh`; `tests/iterm2-test.py`, `tests/installer-recovery-test.py` | Keep changes limited to default profile? |
| `tailnet-browser-extensions` | Load valid registered extensions | P2 | Tailnet | `scripts/tailnet-browser.sh`; `tests/portable-browser-test.py` | Keep portable profile extension registry? |
| `tailnet-command-shell` | Guest Bash and Zellij entry points | P2 | Tailnet | `tailnet.sh`, `justfile`; `tests/bootstrap-runtime.sh` | Keep shell and command delegation? |
| `tailnet-proxy-opt-in` | Portable startup and ordinary opt-in | P2 | Tailnet | `chrome-extension/background.mjs`, `chrome-extension/startup.json`; `tests/chrome-extension-test.mjs` | Keep the startup exception? |
| `vm-desktop-input-check` | Guest desktop input verification | P2 | VM | `scripts/run-tart-input-check.sh`, `scripts/vm-aqua-exec.py`; `tests/vm-orchestration-test.py` | Keep isolated Aqua task execution? |
| `portfolio-motion` | Accessible motion and stable card feedback | P2 | B1-1 | `css/motion.css`, `js/ui/reveals.js`; `tests/motion.spec.mjs`, `tests/progressive.spec.mjs` | Keep reduced-motion and normal feedback variants? |
| `portfolio-navigation` | Keyboard menu and scroll controls | P2 | B1-1 | `js/ui/navigation.js`, `index.html`; `tests/interface.spec.mjs` | Keep Escape and selection semantics? |
| `portfolio-theme` | System theme and persisted explicit choice | P2 | B1-1 | `js/domain/theme.js`, `js/data/theme-preferences.js`, `js/ui/theme.js`; `tests/theme-boundaries.spec.mjs`, `tests/interface.spec.mjs`, `tests/unit/theme.test.mjs` | Keep local preference precedence? |
| `workshops-sample-data` | Deterministic sample schedule and retry | P2 | B1-2 | `src/lib/workshop-seed.ts`, `src/pages/WorkshopsPage.tsx`; `tests/app.spec.ts` | Keep optional samples when empty? |
| `monitor-log-rotation` | Bound rotated monitor generations | P2 | B4-1 | `bin/monitor.sh`; `tests/run.sh` (threshold and rotation) | Keep ten rotated files? |
| `lending-demo-seed` | Idempotent demo seed | P2 | B6-3 | `src/book_catalog/main.py`, `src/book_catalog/seed.py`; `tests/test_seed_data.py` | Keep demo seeding on startup? Q16 |
| `lab-browser-evidence` | Address-bar screenshot comparison | P2 | E1-1 | `app/Dockerfile`, `scripts/30-custom-image.bash`; `scripts/60-browser-evidence.bash`, `tests/expected/browser-with-address-bar.png` | Keep pinned renderer and image comparison? |
| `quiz-origin-check` | Public Git origin and tag probe | P2 | E1-2 | `scripts/verify_public_origin.sh`; `scripts/tests/verify_public_origin_test.sh` (fake Docker boundary) | Keep origin and annotated tag checks? Q18 |
| `quiz-terminal-evidence` | Normalize, split and render console evidence | P2 | E1-2 | `scripts/capture_terminal_evidence.py`, `scripts/render_terminal_svgs.py`; `quiz_game/tests/test_evidence_capture.py`, `quiz_game/tests/test_svg_rendering.py` | Keep the evidence transformation contract? Q18 |

## P3: Internal constraints worth reviewing

| Block ID | Title | Importance | Area | Evidence (files and tests) | Decision needed |
| --- | --- | --- | --- | --- | --- |
| `mini-git-no-external-io` | Simulator capability boundary | P3 | B5-2 | `mini_git/repository.py`, `mini_git/algorithms.py`; `tests/test_policy.py` | Keep external I/O out of the simulator? |
| `sql-library-indexes` | Rental lookup indexes | P3 | B6-1 | `sql/01_schema.sql`, `sql/03_queries.sql`; `scripts/check.sh` (index metadata and query results) | Keep both indexes as a schema requirement? |

## Open owner questions

These are outside the managed blocks. Source observations identify where to start; they are neither desired policy nor approval claims.

| Question | Area | Evidence or limit | Decision needed |
| --- | --- | --- | --- |
| Q01 | Bootstrap authenticity | Root `init.sh` falls back to a moving public branch. Installer staging protects file replacement, not the authenticity of the revision selected. | Should the remote path stay on latest `main`, or require a versioned, integrity-checked artifact? |
| Q02 | Repository tooling and deployment | `.github/workflows/b1-1-pages.yml` tests a prefixed artifact; the publishing jobs and settings are not tested locally. `coursework-tools/shell.sh` defines an optional loopback web shell, but the materialization test checks the generated context and recipe rather than the shell runtime. | Which CI triggers, deploy permissions, live Pages checks, and developer-shell network guarantees should become contracts? |
| Q03 | Diagnostics consent | `lib/logging.sh` and `tests/diagnostic-upload-test.py` show that Enter at the interactive failure prompt sends the log; the runtime does not prove recipient retention policy. | Require explicit affirmative consent? What endpoint and retention are allowed? |
| Q04 | SDK and macOS support | The historical `tests/setup-sdk-test.mts` checks independent operations and termination of a synthetic descendant when the output callback throws. It does not cover all cancellation paths. Real Gureum approval, macOS app installs, and installer GUI flows require native or guest checks. | Which SDK result and cancellation shapes and supported macOS versions are commitments? |
| Q05 | Tailnet browser/runtime | `docker-compose.yml`, `chrome-extension/proxy.mjs`, `scripts/configure-tailnet-browser.py`, and the test doubles show local wiring. Live Tailnet login, DNS reachability, portable browser integration, and full proxy-mode behavior are not established here. | Which modes, destinations, and restart/login behavior should be supported on a live network? |
| Q06 | Tunnel rollback | The historical `tunnel-ui/test/browser.test.mjs` checks successful rollback after a concurrent config edit, a retry using the same name and port, and persistence after restart. It does not cover an unconfirmed GOST stop. | Require reconciliation if GOST cannot confirm the rollback? Should edit or delete remain unsupported? |
| Q07 | Firebase release | `ops/firebase/provision.test.mjs` and `ops/firebase/runtime.test.mjs` cover modeled and fake CLI operations. Live provisioning, IAM permissions, and deployment are not exercised. | What live smoke evidence and operational ownership are required before approving remote apply? |
| Q08 | Workshop authorization | `firestore.rules` permits any authenticated session to read and write any workshop. In contrast, `tests/emulator-isolation-probe.mjs` returns failure if a different signed-in user can read, update, or delete a workshop. This is a source-level conflict, not a probe result from this run. | Should the schedule allow shared anonymous editing, or should owner isolation be enforced? Which field validation belongs in rules? |
| Q09 | Workshop presentation and mutation | `tests/app.spec.ts` characterizes title and facilitator search, status filtering and page reset for the sample schedule. `tests/workshop-delete-lifecycle.test.ts` covers local delete ownership, not competing operators. | Which ordering, pagination, and filter behaviors should be commitments? What happens when operators edit concurrently? |
| Q10 | Budget concurrency | `tests/test_regressions.py` checks what a separate CLI reader sees during a staged replacement and after commit. This does not establish consistency for simultaneous writers or crash durability. | Explicitly limit stores to one writer, or require interprocess consistency and crash recovery? |
| Q11 | Azure release and cleanup | Terraform tests use a mock provider. `verify/check.sh` checks rendered cloud-init and a local HTTP fixture, not Azure RBAC, NSG dataplane, provider image availability or teardown. | Which real Azure checks, operator privileges, and cleanup evidence are required? |
| Q12 | External drafting data | `src/ai_git_review/safety.py` is best-effort masking, and `src/ai_git_review/application.py` includes an explicit override. A fake transport and bounded-context tests do not prove secrets or prompt manipulation can never reach a provider. | Restrict remote context further or remove the override? What data may be sent? |
| Q13 | Private lab evidence | B4-1 and B4-2 public tests cover wrapper guards, routing, and synthetic inputs. Real private archives, operating-system permissions and firewall outcomes, and the supplied resource binary's findings are not established. | What separate, private evidence suffices for each actual target? |
| Q14 | SQLite lab reset | B6-1 `sql/01_schema.sql` drops existing lab tables. `scripts/check.sh` uses a fresh database, not a database the user wants to preserve. | Is reset explicitly limited to disposable databases, or is a non-destructive initialization path required? |
| Q15 | Standalone catalog deployment | `tests-browser/catalog.spec.js` exercises rejected form tokens and verifies that the saved catalog is unchanged. It does not establish network deployment policy or response-header coverage. FastAPI framework endpoints are not specified here. | Is B6-2 local-only? Which remaining negative HTTP and deployment checks should be required? |
| Q16 | Lending deployment security | B6-3 seeds demo users at startup, has a demo fallback for CSRF configuration, and does not request a Secure flag on login cookies. `tests/test_csrf.py` covers token integrity, not hosted configuration. FastAPI framework routes and VM proof routes are not an application API contract here. | Is this demo-only, or should hosted mode require a secret, Secure cookies, explicit demo seeding and a reduced route surface? Should member mutation permissions differ? |
| Q17 | Quiz invalid encoding | `test_current_startup_leaves_invalid_utf8_in_place` records that invalid UTF-8 raises `UnicodeDecodeError` and leaves the file in place, unlike malformed JSON. | Should invalid UTF-8 take the same backup and recovery path as malformed JSON? |
| Q18 | Introductory submission and collaboration | B2-2 `verify/check.sh` uses only synthetic Git identities. E1-1 captures browser evidence; E1-2 has tag, Git practice, metadata and rasterization utilities beyond the checked transcript transforms and fake origin probe. | Which public-origin checks, collaboration evidence, and reproducible submission outputs are required rather than incidental artifacts? |
| Q19 | Matrix numeric boundaries | E1-3 `main.py` checks shape and numeric types but does not reject non-finite numbers. `tests/test_flows.py` exercises case-local rejection of out-of-range integers and shows that equality at the tolerance is not a tie in manual mode. | Reject non-finite inputs? Should the tie tolerance remain strict? L11 |

## Suggested review bundles

Review one bundle per sitting. Within a bundle, start with its P0 rows in the inventory. Bundle boundaries are review aids, not dependencies or approval units.

| Bundle | Blocks | Scope |
| --- | ---: | --- |
| Repository safeguards and publication | 12 | All blocks in [Repository tooling](repository.md) |
| Bootstrap, workstation and SDK | 12 | All blocks in [Environment bootstrap](setup.md) |
| Tailnet and local owner controls | 12 | All blocks in [Tailnet and tunnel management](tailnet.md) |
| VM identity, isolation and lifecycle | 11 | All blocks in [macOS VM workflows](macos-vms.md) |
| Portfolio behavior and browser safety | 8 | All blocks in [B1-1 Portfolio](portfolio.md) |
| Workshop planner and Firebase operations | 13 | All blocks in [B1-2 Workshops](workshops.md) |
| Ledger and its durable interfaces | 8 | `budget-*` in [B2 Budget and text](budget-and-text.md) |
| Text utilities and local Git practice | 5 | `text-*` in [B2 Budget and text](budget-and-text.md) |
| Azure deployment and read-only drafting | 8 | All blocks in [B3 Infrastructure and drafts](infrastructure-and-drafts.md) |
| Monitoring, resource labs and private boundaries | 10 | All blocks in [B4 Monitoring](monitoring.md) |
| In-memory command tools | 10 | All blocks in [B5 Simulators](in-memory-tools.md) |
| SQL lab and public standalone catalog | 8 | `sql-*` and `catalog-*` in [B6 Library](library.md) |
| Authenticated catalog and lending | 9 | `lending-*` in [B6 Library](library.md) |
| Disposable Docker workstation | 5 | `lab-*` in [E1 Labs](introductory-labs.md) |
| Console learning apps and evidence | 9 | `quiz-*` and `npu-*` in [E1 Labs](introductory-labs.md) |

This inventory deliberately does not specify small design details, inactive artifacts, live provider guarantees, or private assignment requirements. The questions above identify meaningful surface left outside blocks. Independent verification and owner decisions remain open.

## Remaining work

The restored drafts and regressions are carried in the `main` line. Integrate them as a group when bringing them to `development`; the incremental tests and evidence updates depend on artifacts already present on `main`. Use the current implementation on the receiving branch to resolve test and document conflicts. Do not revive retired components to satisfy historical assertions.

| Card | Scope to carry forward | Remaining decision or verification |
| --- | --- | --- |
| #316 | Workshop read recovery, ledger CSV boundaries, catalog CSRF, lending login/logout and cookie invalidation, quiz save/recovery, and per-pattern NPU overflow. Carry the runtime fix with its test where the branch still exhibits the overflow failure. | Prioritize Firebase ownership (L02), lending expiry and simultaneous returns (L08), and verifier failure reporting (L18) in the [coursework questions](review-inventory-labs.md#open-owner-questions). Browser and guest checks need the applicable emulator, services or guest; do not mark them covered by source inspection. |
| #271 | Inherited coursework blocks, `labs-*.md`, the [path coverage matrix](coverage-labs.md), and the [coursework review inventory](review-inventory-labs.md). Keep the historical matrix reproducible before adding current-tree coverage. | Rebaseline against the receiving coursework tree, including the standalone workflows and the B3-1 AWS Emulator verifier; review remaining P0 rows and owner choices before changing any draft status. |
| #270 | [Environment automation](environment-automation.md), [coverage](coverage-env.md), and [review inventory](review-inventory-env.md) as historical drafts. | Specify the current Codyssey bootstrap and guest boundary separately. Retire the old setup SDK, GOST dashboard, and browser extension assertions from any current coverage pass. Review delegated setup-c behavior in its owning repository rather than porting retired code or tests. Native macOS, live guest input, and live Tailnet checks remain separate evidence. |
