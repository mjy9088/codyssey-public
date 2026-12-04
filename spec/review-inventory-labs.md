<!-- akb-spec:format:v1 -->

# Coursework review inventory

All rows are unreviewed. The files and assertions below are source evidence, not results from this run. `code-only` means no identified assertion for the full behavior; where a check demonstrates only part, that boundary is named. Browser emulators, mocked providers, synthetic processes and fake Docker do not establish live behavior.

The draft covers the source baseline listed in [coursework coverage](coverage-labs.md). Evidence also cites regression tests added to `main` after that baseline; those references do not change the draft's scope or approval status.

## Inherited anchors

The 93 inherited coursework blocks and their per-ID titles, evidence and decisions remain in the [shared draft inventory](review-inventory.md). Use its priorities except for the coursework-only overrides below. The new rows add narrower review units without rewriting shared blocks. Where a new claim qualifies an inherited one, consult the question table before deciding either.

| Area filter in shared inventory | Inherited blocks | Managed file |
| --- | ---: | --- |
| B1-1 | 8 | [Portfolio](portfolio.md) |
| B1-2 | 13 | [Workshops](workshops.md) |
| B2-1, B2-2 | 13 | [Budget and text](budget-and-text.md) |
| B3-1, B3-2 | 8 | [Infrastructure and drafts](infrastructure-and-drafts.md) |
| B4-1, B4-2 | 10 | [Monitoring](monitoring.md) |
| B5-1, B5-2 | 10 | [In-memory tools](in-memory-tools.md) |
| B6-1, B6-2, B6-3 | 17 | [Library](library.md) |
| E1-1, E1-2, E1-3 | 14 | [Introductory labs](introductory-labs.md) |

## Priority rubric and inherited overrides

- **P0**: credential or access boundary, private input containment, remote publication, destructive or irrecoverable state change, or storage integrity at a durable write boundary.
- **P1**: core exercise or user contract, including validation and recoverable errors whose failure breaks an ordinary workflow without crossing a P0 boundary.
- **P2**: opt-in delivery, evidence, diagnostic or presentation support. Private provenance and verification of containment remain P0.
- **P3**: internal teaching or design constraints without a separate user-visible promise.

These priorities are review order only. The following inherited rows change from P0 to P1 under the rubric; all are still unreviewed. The shared draft and its evidence remain unchanged.

| Block ID | Coursework priority | Reason |
| --- | --- | --- |
| `workshops-navigation` | P1 | Route availability is a core flow, separate from authorization. |
| `budget-command-surface` | P1 | Command discovery is separate from the durable write and file boundary. |
| `budget-money-summary` | P1 | Exact validation and calculation are core ledger policy; atomic storage has separate anchors. |
| `text-utils-slug` | P1 | Pure exported transformation, no access or storage side effect. |
| `text-utils-whitespace` | P1 | Pure exported transformation, no access or storage side effect. |
| `text-utils-initials` | P1 | Pure exported transformation, no access or storage side effect. |
| `redis-cli` | P1 | Exercises the in-memory command surface, not a remote service boundary. |
| `redis-memory` | P1 | Simulator accounting is core behavior, not a deployment memory limit. |
| `mini-git-cli` | P1 | Core simulator interaction, with separate external-I/O prohibition. |
| `catalog-html-routes` | P1 | Page and not-found routing, separate from mutation CSRF and storage. |

## Review bundles

Each subsection is a bundle. Review each assertion on its own, starting with P0. Within a single project, evidence file paths are relative to `coursework/<area>/`; bracketed project names qualify cross-project evidence. Check descriptions identify the relevant assertion or command boundary. Review bundle sizes do not imply dependencies.

### 1. Portfolio browser and delivery (9)

Claims: [B1 web](labs-b1-web.md#b1-1-portfolio).

| Block ID | Title | Importance | Area | Evidence | Decision needed |
| --- | --- | --- | --- | --- | --- |
| `labs-portfolio-startup` | Safe initial document | P1 | B1-1 | `index.html` contact controls, `js/app.js` initialization; `tests/progressive.spec.mjs` (failed import and no JS) | Preserve safe pre-init behavior? |
| `labs-portfolio-feed` | GitHub request lifetime | P1 | B1-1 | `js/data/github.js:loadGitHubRepositories/nativeGitHubJson`; `tests/unit/github.test.mjs` (body timeout and HTTP connection closure; code-only exact default delay) | Keep 8 seconds? L01 |
| `labs-portfolio-feed-records` | Invalid versus empty feed | P1 | B1-1 | `js/data/github.js:decodeGitHubCandidates`; `js/domain/projects.js:selectRepositories`; `tests/unit/github-records.test.mjs` (nonarray, bad records, 100-record cap), `tests/unit/projects.test.mjs` (invalid-only) | Keep invalid-only recovery distinct? |
| `labs-portfolio-feed-order` | Stable cut and language filter | P1 | B1-1 | `js/domain/projects.js:selectRepositories/listLanguages/filterRepositories`; `tests/unit/projects.test.mjs` (ties, cut, language scope), `tests/projects.spec.mjs` (filter) | Retain input ties and `Other`? |
| `labs-portfolio-feed-labels` | Bounded metadata display | P2 | B1-1 | `js/domain/projects.js:normalizeRepository/truncate`; `tests/unit/projects.test.mjs` (normalization); code-only exact code-point boundary set | Keep field budgets? |
| `labs-portfolio-scroll` | Back-to-top focus | P2 | B1-1 | `js/ui/navigation.js:initNavigation`; `tests/interface.spec.mjs` (button visibility, focus, reduced motion) | Keep 300-pixel activation threshold? |
| `labs-portfolio-delivery` | Native public asset mirror | P0 | B1-1 | code-only `scripts/serve-native.py:ignore_local_files` and temporary server bootstrap | Keep staged allowlist and loopback default? |
| `labs-portfolio-delivery-compose` | Explicit preview listener | P0 | B1-1 | code-only `compose.yaml:services.web/networks.lab`, `compose.preview.yaml:services.web.ports` | Keep exposure configurable only with overlay? |
| `labs-portfolio-delivery-pages` | Scoped Pages workflow | P0 | B1-1 | code-only `.github/workflows/pages.yml:jobs.package/jobs.deploy` | Keep manual standalone workflow and job permissions? L01 |

### 2. Workshop user flow (9)

Claims: [B1 web](labs-b1-web.md#b1-2-workshop-planner).

| Block ID | Title | Importance | Area | Evidence | Decision needed |
| --- | --- | --- | --- | --- | --- |
| `labs-workshop-input` | Field validation contract | P1 | B1-2 | `src/lib/workshop.ts:workshopInputSchema/parseWorkshopInput`; `tests/workshop.test.ts` (validation and capacity coercion; code-only complete boundary set) | Keep current bounds and local datetime? L02 |
| `labs-workshop-paging` | Filter before paging | P1 | B1-2 | `src/pages/WorkshopsPage.tsx:WorkshopsPage`; `tests/app.spec.ts` (combined facilitator and status filters, filtered count, page reset; code-only full clamping boundary) | Keep four per page and combined filters? |
| `labs-workshop-list-order` | Ordered complete read | P1 | B1-2 | `src/lib/workshop-store.ts:listWorkshops`; `tests/app.spec.ts` (invalid stored document causes load failure; code-only order) | Keep fail-whole-list and start-time ordering? L02 |
| `labs-workshop-seed-batch` | Batch fixture write | P1 | B1-2 | `src/lib/workshop-seed.ts:seedWorkshops`; `tests/app.spec.ts` (five results after retry; code-only atomic batch boundary) | Keep batch; require concurrent seed deduplication? L02 |
| `labs-workshop-delete-notice` | Consume success notice | P2 | B1-2 | `src/pages/WorkshopsPage.tsx:WorkshopsPage`; `tests/app.spec.ts` (notice shown after delete, absent after reload) | Keep navigation-scoped notice? |
| `labs-workshop-routing-mode` | Prefixed hash deployment | P0 | B1-2 | `src/App.tsx:Router`; `tests/pages-smoke.mjs` (prefixed assets and route navigation) | Keep history default and explicit hash mode? |
| `labs-workshop-emulator-mode` | Emulator endpoint selection | P0 | B1-2 | `src/lib/firebase.ts:useEmulators/isHostBrowser`; `tests/app.spec.ts` (local emulator flow), `tests/deployment-build.sh` (remote flag validation); code-only exact hostname branches | Keep direct host and internal Compose endpoint split? |
| `labs-workshop-delivery` | Native verification isolation | P0 | B1-2 | `scripts/verify-native.mjs:assertPortsAvailable/waitFor/cleanup`, `scripts/native-processes.mjs:closeProcesses`; `tests/native-processes.test.mjs` (descendant cleanup and log failure); code-only integrated port and environment boundaries | Keep port preflight and isolation? L02 |
| `labs-workshop-delivery-preview` | Loopback preview ports | P0 | B1-2 | code-only `compose.preview.yaml:services`, `compose.yaml:networks.lab` | Keep host preview explicit? |

### 3. Firebase operations and Azure infrastructure (7)

Claims: [B1 operations](labs-b1-web.md#b1-2-workshop-planner), [B3 infrastructure](labs-b3-infra-drafts.md).

| Block ID | Title | Importance | Area | Evidence | Decision needed |
| --- | --- | --- | --- | --- | --- |
| `labs-firebase-consent` | Offline plan and exact apply consent | P0 | B1-2 | `ops/firebase/request.mjs:parseRequest`, `ops/firebase/main.mjs` dispatch; `ops/firebase/provision.test.mjs` (consent, no calls or temporary writes) | Keep explicit location even with existing database? L02 |
| `labs-firebase-cancel` | Operator interruption | P0 | B1-2 | `ops/firebase/main.mjs` signal handlers and config cleanup; `ops/firebase/runtime.test.mjs` (SIGINT/SIGTERM stop before rules and clean temp config) | Keep signal exit and no rules step after Auth interruption? |
| `labs-azure-access` | Bootstrap input boundary | P0 | B3-1 | code-only `infrastructure/access-bootstrap/variables.tf` validation blocks; mock `scoped_deployer_access` uses valid values | Keep UUID and region constraints? |
| `labs-azure-deployment-input` | Deployment input boundary | P0 | B3-1 | `infrastructure/deployment/variables.tf:admin_cidr/admin_ssh_public_key/vm_size/ubuntu_image_version`; `infrastructure/deployment/tests/deployment.tftest.hcl` (mock `reject_non_ipv4_32_ssh_source`, `reject_malformed_ssh_key`, `reject_moving_image_alias`; code-only VM size rejection) | Keep current validation or require provider-level preflight? L04 |
| `labs-azure-outputs` | Deployment output schema | P1 | B3-1 | `infrastructure/deployment/outputs.tf`; `infrastructure/deployment/tests/deployment.tftest.hcl:azure_topology_and_bootstrap` (health URL and resource wiring) | Keep URL distinct from readiness? |
| `labs-azure-local` | Native mock-only Terraform checks | P0 | B3-1 | code-only `scripts/terraform-local.sh:tf` and configuration loop | Keep clean environment and backend disabled? |
| `labs-azure-local-diagram` | Container diagram rendering | P2 | B3-1 | code-only `scripts/render-diagram.sh` build/create/copy/trap, `verify/Dockerfile.diagram` | Keep generated PNG and image separate from deployment? |

### 4. Durable ledger (11)

Claims: [B2 ledger and Git](labs-b2-ledger-git.md).

| Block ID | Title | Importance | Area | Evidence | Decision needed |
| --- | --- | --- | --- | --- | --- |
| `labs-budget-cli-defaults` | CLI defaults and positive limits | P1 | B2-1 | code-only `budget_app/cli.py:parser/positive_int` | Keep default path and limits? |
| `labs-budget-draft-validation` | Normalize ledger drafts | P1 | B2-1 | `budget_app/models.py:Transaction.create`, `budget_app/service.py:LedgerService._require_category`; `tests/test_ledger.py:test_amount_when_fractional_minor_unit_rejected`, `tests/test_cli_contract.py:test_category_cli_lifecycle_blocks_removal_while_in_use`; code-only complete date/tag validation matrix | Keep exact types and normalization? L03 |
| `labs-budget-record-schema` | JSON Lines schema | P0 | B2-1 | `budget_app/models.py:Transaction.from_json_line`, `budget_app/storage.py:LedgerStore.iter_transactions`; `tests/test_regressions.py` (invalid IDs, wrong text types and corrupt newest line) | Keep strict stored shape? |
| `labs-budget-metadata` | Categories and budgets schema | P0 | B2-1 | `budget_app/storage.py:LedgerStore.list_categories/list_budgets`; `tests/test_regressions.py:test_persisted_metadata_when_domain_values_are_invalid_is_rejected` | Keep rejection without repair? |
| `labs-budget-id-space` | Next ID and exhaustion | P0 | B2-1 | `budget_app/service.py:LedgerService.add`; `tests/test_regressions.py:test_add_when_id_space_is_exhausted_preserves_readable_ledger` | Allow highest deleted ID to be reused? L03 |
| `labs-budget-search-filters` | Case and bounds in compound search | P1 | B2-1 | `budget_app/models.py:SearchCriteria.matches`, `budget_app/service.py:LedgerService.search`; `tests/test_ledger.py:test_search_when_filtered_streams_matching_transactions_latest_first`; code-only full predicate boundary set | Keep memo-only text search and exact tag match? |
| `labs-budget-exit-status` | CLI failure status | P0 | B2-1 | `budget_app/cli.py:command_boundary`; `tests/test_regressions.py:test_cli_when_input_ends_or_is_interrupted_returns_concise_error`; code-only full mapping including generic I/O code 3 | Keep status split? |
| `labs-budget-summary-rank` | Monthly expense ranking | P1 | B2-1 | `budget_app/service.py:LedgerService.summary`; `tests/test_ledger.py:test_summary_when_budget_exceeded_reports_exact_integer_totals`; code-only tie, equal budget and missing budget branches | Keep expense and tie policy? |
| `labs-budget-import-boundary` | CSV row commit boundary | P0 | B2-1 | `budget_app/csv_adapter.py:LedgerCsvAdapter.import_file`, `budget_app/service.py:LedgerService.add`; `tests/test_regressions.py` (header rejection, skipped cells, exhaustion before any write, and CLI failure with a committed prefix) | Keep partial import instead of whole-file rollback? L03 |
| `labs-budget-export-selection` | CSV selector precedence | P1 | B2-1 | `budget_app/service.py:LedgerService._criteria/export_csv`, `budget_app/csv_adapter.py:LedgerCsvAdapter.export_file`; `tests/test_ledger.py:test_csv_when_exported_and_imported_preserves_public_schema`; code-only precedence, empty selection and final calendar boundary | Keep month priority? L03 |
| `labs-budget-delivery` | Data mount and test isolation | P0 | B2-1 | code-only `compose.yaml:services.ledger/services.verify` | Keep separate verifier storage? |

### 5. Local Git practice and read-only drafting (8)

Claims: [B2 Git](labs-b2-ledger-git.md), [B3 drafts](labs-b3-infra-drafts.md).

| Block ID | Title | Importance | Area | Evidence | Decision needed |
| --- | --- | --- | --- | --- | --- |
| `labs-text-git-isolation` | Disposable Git identities and workspace | P0 | B2-2 | `verify/check.sh:git_lab` and setup/EXIT trap; embedded unmerged-index, merge ancestry and stash checks | Keep synthetic-only evidence? |
| `labs-text-git-container` | Offline Git exercise service | P0 | B2-2 | code-only `compose.yaml:services.check`, `Dockerfile` default command | Keep network disabled? |
| `labs-draft-cli` | Draft option defaults and failure | P1 | B3-2 | `src/ai_git_review/cli.py` argument builder and `run`, `src/ai_git_review/application.py:_validate`; `tests/test_git_cli.py` (fixture default and error status); code-only numerical default set | Keep option defaults and validation? |
| `labs-draft-git-patches` | Staged before unstaged context | P1 | B3-2 | `src/ai_git_review/git_data.py:collect_changes/_git`; `tests/test_git_cli.py:test_collect_changes_reads_status_and_worktree_diff`; code-only patch ordering and timeout | Need a consistent snapshot under concurrent changes? L05 |
| `labs-draft-context-budget` | Bound sanitized context | P0 | B3-2 | `src/ai_git_review/safety.py:sanitize_context`; `tests/test_review.py:test_safe_mode_masks_secrets_and_bounds_diff`; code-only exact ten-status-line cap | Permit status paths and override for remote requests? L05 |
| `labs-draft-api-request` | One bounded API request | P0 | B3-2 | `src/ai_git_review/openai.py:OpenAIBackend.generate/_find_output_text`; `tests/test_api_transport.py:test_api_success_uses_fixed_endpoint_and_expected_request_shape/test_api_missing_output_text_is_key_safe`; code-only no-retry boundary | Keep no automatic retries? L05 |
| `labs-draft-output` | Structured result rejection | P1 | B3-2 | `src/ai_git_review/policy.py:parse_result/validate_result`; `tests/test_review.py:test_validator_rejects_overlong_commit_title`; code-only malformed TITLE/BODY and missing-bullet rejection | Keep textual TITLE/BODY validation? |
| `labs-draft-delivery` | Isolated local CLI/test runtime | P2 | B3-2 | `compose.yaml:services.reviewer/services.test`, `tests/run.py` suite selection; `tests/test_api_transport.py` fake opener; code-only mount policy | Keep live API out of ordinary verification? |

### 6. Monitoring and resource evidence (11)

Claims: [B4 systems](labs-b4-b5-systems.md#b4-monitoring-and-resource-observation).

| Block ID | Title | Importance | Area | Evidence | Decision needed |
| --- | --- | --- | --- | --- | --- |
| `labs-monitor-defaults` | Default monitor inputs | P1 | B4-1 | code-only `bin/monitor.sh` environment initialization; `tests/run.sh` overrides filesystem output | Keep environment precedence? |
| `labs-monitor-thresholds` | Host-wide resource thresholds | P1 | B4-1 | `bin/monitor.sh` `/proc` and `df` sampling and warning branches; `tests/run.sh` synthetic warning checks; code-only the exact default thresholds and equality | Keep host, not process, sampling? L06 |
| `labs-monitor-log-format` | Stable appended measurement | P1 | B4-1 | `bin/monitor.sh` sample `printf` and `tee`; `tests/run.sh` (PID record and two-sample report; code-only full line schema) | Keep local timestamp and separate warnings? |
| `labs-monitor-report-input` | Report input precedence | P1 | B4-1 | `bin/report.sh` path selection and awk `END`; `tests/run.sh` (aggregate count and malformed data; code-only default precedence) | Keep loose record recognition? L06 |
| `labs-resources-sample-identity` | Stop on PID replacement | P1 | B4-2 | `bin/monitor.sh:read_starttime` and sample loop; `tests/run.sh` (parenthesized process identity and missing PID; code-only simulated reuse) | Need an atomic process identity handle? L06 |
| `labs-resources-sample-format` | Sampling inputs and log format | P1 | B4-2 | `bin/monitor.sh` argument guard and output format; `tests/run.sh` (bad intervals and logged fields; code-only default counts) | Keep explicit zero interval valid? |
| `labs-resources-marker` | Separate natural exit from deadline | P1 | B4-2 | `bin/supervise.sh` marker guard and child wait; `tests/run.sh` (native 124 and deadline marker, code-only existing-marker rejection) | Keep distinct marker as deadline authority? L06 |
| `labs-observation-paths` | Private path and run isolation | P0 | B4-1, B4-2 | `scripts/private-paths.sh:prepare_private_paths`; both `tests/private-wrapper-guards.sh` (blocked paths and owner-only run evidence) | Keep only canonical ignored exceptions? L06 |
| `labs-observation-input-bound` | Archive preflight size | P0 | B4-1, B4-2 | `scripts/private-paths.sh:prepare_private_paths`; both `tests/private-wrapper-guards.sh` (oversize rejection) | Keep 50 MiB compressed input limit? L06 |
| `labs-observation-synthetic-result` | Bound and prove synthetic results | P1 | B4-2 | `scripts/verify.sh` bounded run and marker gates; `tests/verify-lifecycle.sh` (fake Docker orchestration) | Keep mode-specific workload timeouts? |
| `labs-resources-case-proof` | Complete private observation proof | P0 | B4-2 | `bin/check-private-result.sh` marker count/suffix guards; `tests/private-result.sh:PRIVATE-RESULT-REGRESSION-CHECK` (stale and missing cases; code-only min sample and survivor negative cases) | Keep exact case count and cleanup criteria? L06 |

### 7. In-memory simulators (11)

Claims: [B5 systems](labs-b4-b5-systems.md#b5-mini-redis-and-mini-git).

| Block ID | Title | Importance | Area | Evidence | Decision needed |
| --- | --- | --- | --- | --- | --- |
| `labs-redis-ttl` | TTL sentinels and deadline | P1 | B5-1 | `src/mini_redis/store.py:MiniRedis.ttl/_purge_expired`; `tests/test_store.py` (`ManualClock`, missing/expired and cleared deadline) | Keep floor instead of round? |
| `labs-redis-expire-replace` | Replace or immediately expire | P1 | B5-1 | `src/mini_redis/store.py:MiniRedis.expire`; `tests/test_store.py:test_expire_missing_and_nonpositive_deadlines_clean_state/test_store_rejects_invalid_limits_and_preserves_state` | Keep overflow rejection before mutation? |
| `labs-redis-expiry-bound` | Bound stale deadlines | P2 | B5-1 | `src/mini_redis/store.py:MiniRedis._compact_expiry_heap`; `tests/test_store.py:test_superseded_deadlines_are_compacted` | Keep compaction threshold at purge boundaries? |
| `labs-redis-memory-limit` | Runtime byte budget | P1 | B5-1 | `src/mini_redis/store.py:MiniRedis.configure_maxmemory/info_memory`; `tests/test_store.py` (negative and zero limits, exact accounting, LRU), `tests/test_cli.py` (memory output) | Keep lifetime eviction count and non-eviction deletes? |
| `labs-redis-structures` | Lab collection guarantees | P3 | B5-1 | `src/mini_redis/hash_map.py:HashMap`, `linked_list.py:DoublyLinkedList`, `min_heap.py:MinHeap` in same directory; `tests/test_structures.py` (collisions, node reorder and heap order), `tests/test_policy.py` (no prohibited collections) | Keep hand-built structures as learning constraints? |
| `labs-minigit-init` | Reset without ID reuse | P1 | B5-2 | `mini_git/repository.py:Repository.initialize/_new_commit`; `tests/test_repository.py:test_commit_identifiers_do_not_repeat_after_reinitialization` | Keep sequence for one REPL lifetime? |
| `labs-minigit-merge` | Merge eligibility and parent order | P1 | B5-2 | `mini_git/repository.py:Repository.merge`; `tests/test_repository.py:test_branches_diverge_and_merge_commit_has_two_parents`; code-only equal/missing tip guard combinations | Keep no-op merges as rejections? |
| `labs-minigit-sort` | Explicit log ordering | P1 | B5-2 | `mini_git/repository.py:Repository.log`; `tests/test_repository.py:test_log_date_and_author_modes_apply_deterministic_ordering` | Keep ascending order across all branches? |
| `labs-minigit-index` | Indexed exact search | P2 | B5-2 | `mini_git/repository.py:Repository._record/search_keyword/search_author`; `tests/test_repository.py` (token matching and index-only lookups) | Keep exact case-folded matching and record order? |
| `labs-minigit-path-identity` | Known identity path | P1 | B5-2 | `mini_git/repository.py:Repository.path`, `mini_git/algorithms.py:shortest_path`; `tests/test_repository.py:test_path_handles_identity_and_unknown_endpoint_boundaries` | Keep traversal undirected and endpoint validation first? |
| `labs-simulator-delivery` | Process-local lab REPLs | P2 | B5-1, B5-2 | `[B5-1] src/mini_redis/cli.py:repl`; `[B5-2] main.py` REPL; both `compose.yaml` and `tests/test_cli.py` (process/session scenarios; code-only Compose isolation) | Keep state disposable and no mounted store? |

### 8. SQLite and standalone HTTP catalog (10)

Claims: [B6 library](labs-b6-library.md).

| Block ID | Title | Importance | Area | Evidence | Decision needed |
| --- | --- | --- | --- | --- | --- |
| `labs-sql-rental-state` | Date and status consistency | P0 | B6-1 | `sql/01_schema.sql:rentals`; `scripts/check.sh:expect_rejected` (invalid and reversed dates; code-only complete state/date cross-product) | Keep derived date constraints? L07 |
| `labs-sql-references` | Parent integrity and change policy | P0 | B6-1 | `sql/01_schema.sql:books/rentals`; `scripts/check.sh` (foreign key metadata and orphan write rejection) | Keep restrict and update cascade? |
| `labs-sql-enumerations` | Member and inventory domain | P1 | B6-1 | code-only `sql/01_schema.sql:members/books` check constraints | Require strict SQLite integer typing? L07 |
| `labs-sql-checking` | Disposable report and state comparison | P2 | B6-1 | `scripts/check.sh` schema/seed/query pipeline, expected snapshot diff and final rental checks | Keep snapshot and final-state corroboration? |
| `labs-catalog-form-input` | Catalog input normalization | P1 | B6-2 | `src/book_catalog/schemas/books.py:BookInput.parse`, `routers/books.py:create_book/update_book` under same package; `tests/test_book_input.py` (normalized and invalid), `tests-browser/catalog.spec.js` (error view) | Keep range, lengths and 422 response? |
| `labs-catalog-search-order` | Standalone search contract | P1 | B6-2 | `src/book_catalog/services/books.py:BookService.list`, `repositories/books.py:BookRepository.list` under same package; `tests-browser/catalog.spec.js` (visible matching/empty; code-only ties and cap) | Treat SQL wildcard characters literally? L07 |
| `labs-catalog-csrf` | Expiring form signature | P0 | B6-2 | `src/book_catalog/security.py:issue_token/verify_token`, `src/book_catalog/routers/books.py:create_book/update_book/delete_book`; `tests-browser/catalog.spec.js` (rejected changes leave records unchanged; fresh forms succeed; code-only expiry boundary) | Keep per-process fallback and stateless replay? L07 |
| `labs-catalog-page-headers` | Response header policy | P0 | B6-2 | code-only `src/book_catalog/main.py:create_app.security_headers` | Keep CSP and no framing? |
| `labs-catalog-db-config` | SQLite initialization settings | P0 | B6-2 | `src/book_catalog/database.py:initialize_database/_enable_sqlite_foreign_keys`; `tests/test_book_service.py:test_created_book_survives_engine_and_session_restart`; code-only application default path and startup | Require schema evolution support? L07 |
| `labs-library-delivery` | Named data volume boundary | P0 | B6-2, B6-3 | code-only both `compose.yaml:services.app/volumes.catalog-data`, B6-2 `services.data-init` | Keep no default host listener and persistent volume? |

### 9. Authenticated lending library (10)

Claims: [B6 library](labs-b6-library.md#b6-3-lending-library).

| Block ID | Title | Importance | Area | Evidence | Decision needed |
| --- | --- | --- | --- | --- | --- |
| `labs-lending-book-input` | Lending catalog form validation | P1 | B6-3 | `src/book_catalog/schemas/domain.py:BookInput.parse`; `tests/test_page_contracts.py:test_invalid_submission_retains_fields`, `tests-browser/catalog.spec.ts` (valid and invalid forms; code-only complete numeric boundaries) | Add explicit upper limits? L08 |
| `labs-lending-book-posts` | Lending catalog mutation responses | P0 | B6-3 | `src/book_catalog/routers/books.py:create_book/update_book/delete_book`; `tests/test_page_contracts.py:test_edit_retains_values_and_inventory_when_active_loans_exceed_request`, `tests-browser/catalog.spec.ts` | Keep POST route and conflict response shape? |
| `labs-lending-login-result` | Login result and cookie | P0 | B6-3 | `src/book_catalog/services/auth.py:AuthService.login`, `src/book_catalog/routers/auth.py:login`; `tests/test_auth_service.py:test_login_rejects_wrong_password`, `tests-browser/auth.spec.ts` (successful redirects; code-only complete cookie flags and 401 form) | Keep generic failure and strict cookie? L08 |
| `labs-lending-session-expiry` | Fixed digest session lifetime | P0 | B6-3 | `src/book_catalog/services/auth.py:AuthService.login/authenticate`, `src/book_catalog/repositories/sessions.py:SessionRepository.active/token_digest`; `tests/test_auth_service.py` (restart and logout), `tests-browser/auth.spec.ts` (session binding and old cookie invalidation; code-only expiry boundary and stored digest shape) | Clean expired rows? L08 |
| `labs-lending-form-expiry` | Public token expiry | P0 | B6-3 | `src/book_catalog/auth/csrf.py:issue_public_token/verify_public_token`, `src/book_catalog/routers/auth.py:login`; `tests/test_csrf.py:test_public_token_is_signed_and_tampering_is_rejected`, `tests-browser/auth.spec.ts` (HTTP rejection and fresh form recovery; code-only exact time boundary) | Keep separate 2-hour public token? L08 |
| `labs-lending-loan-list` | Member list filter and order | P1 | B6-3 | `src/book_catalog/services/loan_views.py:LoanReadService.list`, `src/book_catalog/repositories/loans.py:LoanRepository.list_for_user`; `tests/test_loan_service.py:test_loan_read_service_assembles_member_views`, `tests-browser/loans.spec.ts` (borrowed and returned; code-only unknown filter and tie order) | Keep borrowed fallback for invalid filters? |
| `labs-lending-borrow-http` | Borrow redirect and conflict | P1 | B6-3 | `src/book_catalog/routers/loans.py:borrow_book`; `tests-browser/loans.spec.ts` (borrow redirect and duplicate 409), `tests/test_loan_service.py` (no capacity; code-only missing-book HTTP mapping) | Keep missing book as conflict in this route? |
| `labs-lending-return-http` | Return HTTP contract | P1 | B6-3 | `src/book_catalog/routers/loans.py:return_book`; `tests-browser/loans.spec.ts` (redirect), `tests/test_loan_service.py:test_return_rejects_other_user_and_second_transition` (service errors; code-only mapped 409 branches) | Keep foreign-owned and missing indistinguishable? L08 |
| `labs-lending-available-count` | Availability excludes history | P1 | B6-3 | `src/book_catalog/repositories/books.py:BookRepository.active_count`, `src/book_catalog/services/loan_views.py:LoanViewAssembler.build`; `tests/test_loan_service.py` (borrow/return transitions), `tests/test_lending_concurrency.py` (capacity) | Keep availability as a derived projection? |
| `labs-lending-db-config` | SQLite and foreign-key configuration | P0 | B6-3 | `src/book_catalog/database.py:DATABASE_URL/_foreign_keys`; `tests/test_constraints.py` (cascade/restrict effects; code-only app-path default and connection hook) | Keep SQLite-only runtime boundary? |

### 10. Workstation and quiz runtime (11)

Claims: [E1 workstation and console](labs-e1-workstation-console.md), [verification](labs-verification.md).

| Block ID | Title | Importance | Area | Evidence | Decision needed |
| --- | --- | --- | --- | --- | --- |
| `labs-workstation-cli` | Workstation verb and readiness contract | P1 | E1-1 | `lab.bash:wait_until_ready` and command dispatch; `tests/lab-cli-test.sh` (bounded attempts, status, extra args and invalid limit; code-only exact default and `shell`/`down`) | Keep readiness variable and non-destructive `down`? |
| `labs-workstation-sequence` | Ordered workstation exercise flow | P1 | E1-1 | `lab.bash:STEPS` and `run`; executable assertions in `scripts/10-cli-and-permissions.bash` through `scripts/60-browser-evidence.bash`; code-only orchestrator fail-fast and exact step order | Keep full sequence required? |
| `labs-workstation-compose` | Privileged nested daemon scope | P0 | E1-1 | code-only `docker-compose.yml:services.workstation/volumes.dind-data` | Is privileged mode acceptable only for this disposable workstation? |
| `labs-workstation-verifier` | Staged non-publishing verification | P0 | E1-1 | code-only `scripts/verify.sh` staging, port reset overlay and `cleanup` | Keep cleanup failure visible? |
| `labs-workstation-browser-baseline` | Explicit screenshot baseline replacement | P2 | E1-1 | `scripts/60-browser-evidence.bash` binary regression branch (embedded equality and failure checks; code-only update guard and missing-baseline behavior) | Keep byte equality and explicit update flag? |
| `labs-quiz-entry` | Equivalent stdlib entry points | P1 | E1-2 | `main.py`, `quiz_game/src/quiz_game/__main__.py:main`; `quiz_game/tests/test_project_contract.py` (3.10, imports and both entry points) | Keep both entry points? |
| `labs-quiz-state-shape` | Persistent quiz model | P0 | E1-2 | `quiz_game/src/quiz_game/models.py:GameState/Quiz/ScoreRecord`; `quiz_game/tests/test_models.py` (types and quiz/score conversion), `quiz_game/tests/test_storage.py` (invalid fields) | Keep missing score equivalent to null? |
| `labs-quiz-save-path` | Local save and packaged initial state | P1 | E1-2 | `quiz_game/src/quiz_game/__main__.py:main`; `quiz_game/tests/test_project_contract.py` (both entry points), `quiz_game/tests/test_application.py` (bundled fixture; code-only explicit cwd vs package precedence) | Keep invocation-directory scope? |
| `labs-quiz-session-order` | Frozen ordered quiz session | P1 | E1-2 | `quiz_game/src/quiz_game/models.py:QuizSession`, `quiz_game/src/quiz_game/game.py:QuizGame.start_quiz`; `quiz_game/tests/test_game.py` (empty, premature result, extra answer; code-only snapshot under later edits) | Keep insertion order and no partial score? |
| `labs-quiz-backup-order` | Preserve corrupt save | P0 | E1-2 | `quiz_game/src/quiz_game/storage.py:preserve_invalid_file`, `quiz_game/src/quiz_game/__main__.py:main`; `quiz_game/tests/test_storage.py` (numbered backup); `quiz_game/tests/test_application.py` (save retry after backup, and backup rename failure stops startup without changing either file) | Keep numbered backup policy? L09 |
| `labs-quiz-evidence-venv` | Local quiz environment | P2 | E1-2 | code-only `scripts/setup_venv.sh` (`PYTHON`, `.venv`, package `.pth`) | Retain reset-on-invocation behavior? |

### 11. Quiz artifact chain (6)

Claims: [E1 evidence](labs-e1-workstation-console.md#e1-2-quiz).

| Block ID | Title | Importance | Area | Evidence | Decision needed |
| --- | --- | --- | --- | --- | --- |
| `labs-quiz-evidence-capture` | Revision-bound PTY capture | P2 | E1-2 | code-only `scripts/capture_terminal_evidence.py:extract_revision/capture_quiz_session`; transform checks in `quiz_game/tests/test_evidence_capture.py` do not run the PTY | Keep raw cast and disposable state? L10 |
| `labs-quiz-evidence-raster` | Revision and hash propagation | P2 | E1-2 | code-only `scripts/rasterize_submission_svgs.py:main`, `scripts/Dockerfile.svg-rasterizer` | Keep renderer and font fixed? |
| `labs-quiz-evidence-verify` | Submission provenance checks | P0 | E1-2 | code-only `scripts/verify_submission.py:main/extract_revision`; `scripts/tests/verify_public_origin_test.sh` tests only the downstream fake-origin adapter | Required manifest keys and file set? L10 |
| `labs-quiz-evidence-metadata` | Refresh from tag and origin | P2 | E1-2 | code-only `scripts/refresh_submission_metadata.py:main` | Require transactional output replacement? L10 |
| `labs-quiz-evidence-pipeline` | Ordered screenshot pipeline | P2 | E1-2 | code-only `scripts/capture_submission_screenshots.py:main/run`, `scripts/render_terminal_svgs.py:main`; `quiz_game/tests/test_svg_rendering.py` covers the transform, not the pipeline | Keep fail-fast order and linked source hashes? L10 |
| `labs-quiz-evidence-write-guard` | Explicit consent for remote-writing utilities | P0 | E1-2 | code-only `scripts/create_submission_tag.sh` and `scripts/github_clone_pull_practice.sh` CLI guards and clean/synchronized branch preflight | Keep operator-only writes; add preflight or recovery? L10 |

### 12. Matrix inference and shared verification (8)

Claims: [E1 Mini NPU](labs-e1-workstation-console.md#e1-3-mini-npu), [verification](labs-verification.md).

| Block ID | Title | Importance | Area | Evidence | Decision needed |
| --- | --- | --- | --- | --- | --- |
| `labs-npu-mac` | Explicit MAC calculation | P1 | E1-3 | `main.py:mac`; `tests/test_main.py:test_mac_and_decision`, `tests/test_contract.py:test_mac_accumulates_products_with_nested_explicit_loops`; code-only mismatch edge coverage | Keep explicit loops as exercise constraint? |
| `labs-npu-json-groups` | Size-local filter preparation | P1 | E1-3 | `main.py:load_json/analyze_data`; `tests/test_contract.py:test_required_keys_and_matrix_sizes_are_complete`; code-only bad group recovery and cwd JSON default | Keep independently usable sizes? L11 |
| `labs-npu-case-input` | Pattern case shape and aliases | P1 | E1-3 | `main.py:validate_matrix/normalize_label/analyze_data`; `tests/test_main.py` (validation, aliases and isolated failed case), `tests/test_flows.py` (out-of-range integer fails only its case) | Keep labels; reject non-finite cells? L11 |
| `labs-npu-timing-sizes` | Benchmark inputs and size order | P2 | E1-3 | `main.py:print_performance/benchmark/run_json_mode`; `tests/test_flows.py:test_performance_table_measures_ten_calls_for_every_required_size`; code-only filter fallback choice | Keep fallback matrix when a filter group fails? |
| `labs-npu-cli` | Menu and ordered case report | P1 | E1-3 | `main.py:main/run_json_mode`; `tests/test_flows.py:test_main_retries_mode_and_runs_complete_json_stage_order` | Should analysis failures also alter exit status? L11 |
| `labs-npu-verifier` | Offline disposable matrix tests | P2 | E1-3 | code-only `scripts/verify.sh` mode guard/build/run/cleanup, `verify/Dockerfile` | Keep verification network-disabled? |
| `labs-workflow-entries` | Project-local demo and check | P2 | All labs | code-only each `workflow.just:demo/check` | Keep these public recipe names? |
| `labs-guest-verification` | Guest boot rather than host fallback | P2 | B-series | `verify/vm/launch-vm.sh` and `guest-init` across B-series (code-only common boot boundary); B2-1 `scripts/verify.sh` checks `VM-TEST-PASS` and kernel boot, B4 wrappers check `VM-LAB-SUCCESS` | Which per-project boot bounds and guest evidence are contractual? L12 |

### 13. Portfolio interaction ownership (7)

Claims: [B1 portfolio details](labs-b1-web.md#portfolio-recovery-and-interaction-details).

| Block ID | Title | Importance | Area | Evidence | Decision needed |
| --- | --- | --- | --- | --- | --- |
| `labs-portfolio-loading-gate` | Loading versus empty controls | P1 | B1-1 | `js/ui/projects.js:initProjects.load`; `tests/projects.spec.mjs` (loading, populated and empty response; code-only exact combined control states) | Keep empty distinct from recoverable failure? |
| `labs-portfolio-retry-focus-destination` | Retry focus ownership | P1 | B1-1 | `js/ui/projects.js:initProjects.load`; `tests/retry-focus.spec.mjs` (successful and failed keyboard retry, moved focus) | Where should focus go after an empty retry? L13 |
| `labs-portfolio-project-dates` | Timezone-stable project metadata | P2 | B1-1 | `js/ui/projects.js:cardFor/dateFormatter`; `tests/state-boundaries.spec.mjs` (UTC month across zones; code-only description fallback) | Keep UTC months rather than visitor-local? |
| `labs-portfolio-reveal-cleanup` | One-shot and disposed reveals | P2 | B1-1 | `js/ui/reveals.js:initReveals`, `js/ui/projects.js:initProjects.render`; `tests/state-boundaries.spec.mjs` (disconnected observers), `tests/motion.spec.mjs` (reduced motion; code-only exact intersection cutoff) | Keep 20 percent threshold and fallback? |
| `labs-portfolio-theme-storage` | Theme persistence boundary | P1 | B1-1 | `js/data/theme-preferences.js:readChoice/saveChoice/isStorageFailure`; `tests/theme-boundaries.spec.mjs` (invalid values and quota failure), `tests/interface.spec.mjs` (denied storage) | Keep exact choice values and named key? |
| `labs-portfolio-theme-disposal` | Release theme listeners | P3 | B1-1 | `js/ui/theme.js:initTheme`, `js/data/theme-preferences.js:createThemePreferences`; `tests/theme-boundaries.spec.mjs` (remove media and click handlers) | Keep explicit disposal contract? |
| `labs-portfolio-contact-feedback` | Touched field feedback | P1 | B1-1 | `js/ui/contact.js:initContactForm/validateEntry`, `js/domain/contact.js:contactFieldError`; `tests/state-boundaries.spec.mjs` (edits after validation), `tests/contact-rules.spec.mjs` (email shape; code-only banner reset specifics) | Keep contact as local validation? |

### 14. Workshop request and operator boundaries (8)

Claims: [B1 workshop ownership](labs-b1-web.md#workshop-request-ownership-and-operations).

| Block ID | Title | Importance | Area | Evidence | Decision needed |
| --- | --- | --- | --- | --- | --- |
| `labs-workshop-auth-owner` | Auth attempt and subscription ownership | P1 | B1-2 | `src/context/AuthContext.tsx:AuthProvider`; `tests/auth-lifecycle.test.ts` (older rejection, newest retry, StrictMode cleanup) | Keep observed-user precedence? |
| `labs-workshop-auth-web-settings` | Owner-facing client settings failure | P1 | B1-2 | code-only `src/lib/auth-failure.ts:classifyAuthFailure`, `src/context/AuthContext.tsx:FAILURE_MESSAGES`; `tests/auth-configuration.spec.ts` targets different provider error codes | Keep a separate actionable settings category? |
| `labs-workshop-query-owner` | Route and user read ownership | P1 | B1-2 | `src/hooks/useWorkshop.ts:useWorkshop`, `src/hooks/useWorkshops.ts:useWorkshops`; `tests/workshop-hooks-lifecycle.test.ts` (user/route change, stale failure and unmount); code-only complete missing/error distinction | Keep request scoping without remote cancellation? |
| `labs-workshop-form-defaults` | Unsaved workshop preview | P1 | B1-2 | code-only `src/components/WorkshopForm.tsx:emptyValues/WorkshopForm`, `src/pages/EditWorkshopPage.tsx:EditWorkshopPage` | Keep default capacity 12 and status open? |
| `labs-workshop-save-ownership` | Pending save and stale completion | P1 | B1-2 | `src/components/WorkshopForm.tsx:WorkshopForm.submit`; `tests/workshop-save-lifecycle.test.ts` (all controls disabled, late create/edit, failed creation preserves draft) | Need durable idempotency beyond local controls? L02 |
| `labs-workshop-delete-confirmation` | Delete confirmation lifecycle | P0 | B1-2 | `src/pages/WorkshopDetailPage.tsx:ReadyWorkshopDetail.remove`; `tests/workshop-delete-lifecycle.test.ts` (pending controls and late success), `tests/app.spec.ts` (confirmation and recovery) | Keep staged confirmation? |
| `labs-firebase-webapp-preflight` | Preflight before Firebase deployment | P0 | B1-2 | `ops/firebase/provision.mjs:provision`; `ops/firebase/provision.test.mjs` (missing Web App and invalid preflight, no mutation) | Keep existing Web App mandatory? L02 |
| `labs-firebase-login-store` | Explicit usable credential store | P0 | B1-2 | `ops/firebase/credentials.mjs:requireCredentialDirectory/requireOperatorLogin/readLogin`; `ops/firebase/runtime.test.mjs` (missing, malformed and access-only login; code-only exact user/mode edge matrix) | Keep strict profile ownership and redaction? |

### 15. Ledger, Git practice, and cloud input edges (11)

Claims: [B2 failure details](labs-b2-ledger-git.md#ledger-failure-and-output-details), [B3 edges](labs-b3-infra-drafts.md#cloud-check-and-drafting-edge-cases).

| Block ID | Title | Importance | Area | Evidence | Decision needed |
| --- | --- | --- | --- | --- | --- |
| `labs-budget-update-fields` | Partial transaction update | P0 | B2-1 | `budget_app/models.py:Transaction.changed`, `budget_app/service.py:LedgerService.update`; `tests/test_regressions.py` (date-only and invalid replacement; code-only field clearing) | Keep omitted distinct from blank? |
| `labs-budget-missing-id` | Missing transaction mutation error | P1 | B2-1 | code-only `budget_app/cli.py:run`, `budget_app/service.py:LedgerService.update/delete` for valid absent IDs | Should missing delete avoid rewriting unchanged rows? L03 |
| `labs-budget-summary-output` | Empty and budgeted summary output | P1 | B2-1 | `budget_app/cli.py:run` summary branch, `budget_app/models.py:Summary`; `tests/test_ledger.py` (exact summary data; code-only command presentation and empty output) | Keep no-data behavior even with a budget? |
| `labs-budget-category-order` | Sorted normalized category writes | P1 | B2-1 | `budget_app/service.py:LedgerService.add_category/remove_category`, `budget_app/storage.py:LedgerStore.save_categories`; `tests/test_cli_contract.py` (category lifecycle; code-only duplicate, missing and sort cases) | Keep case-sensitive comparison? |
| `labs-budget-csv-export-atomic` | Complete export replacement | P0 | B2-1 | `budget_app/csv_adapter.py:LedgerCsvAdapter.export_file`; `tests/test_ledger.py` (successful schema); `tests/test_regressions.py` (injected replacement failure preserves prior CSV bytes and retry replaces them with a complete export) | Define failure reporting after replacement and alias protection. L14 |
| `labs-text-git-smoke-boundary` | Utility assertions precede Git scenario | P2 | B2-2 | `verify/check.sh` `node --test`, unmerged-index tests and resolution commits; executable `tests/text-utils.test.mjs` | Keep utility and Git evidence in one check? |
| `labs-azure-region-match` | Resource group region and network | P1 | B3-1 | `infrastructure/deployment/network.tf` VNet precondition, subnet and default route; `infrastructure/deployment/tests/deployment.tftest.hcl:azure_topology_and_bootstrap` (network attachment; code-only mismatch branch) | Keep region match and fixed demo CIDRs? |
| `labs-azure-instance-contract` | Exact VM shape and dependencies | P1 | B3-1 | `infrastructure/deployment/compute.tf:azurerm_linux_virtual_machine.web`; `infrastructure/deployment/tests/deployment.tftest.hcl:azure_topology_and_bootstrap` (image and VM; code-only disk size and graph details) | Which parameters are release commitments? L04 |
| `labs-azure-http-verifier` | Live local bytes and 404 | P2 | B3-1 | `verify/check.sh` comparison and HTTP/guest-proof branches; `verify/nginx.conf` static and health locations; embedded executable assertions | Keep exact bytes distinct from remote readiness? |
| `labs-draft-clean-network` | Clean repo skips backend | P0 | B3-2 | `src/ai_git_review/application.py:generate_draft`, `src/ai_git_review/cli.py:run`; `tests/test_git_cli.py` (clean repository and fixture accounting; code-only clean API flags) | Keep client validation before clean short-circuit? |
| `labs-draft-fixture-preview` | Deterministic path preview | P1 | B3-2 | `src/ai_git_review/backends.py:FixtureBackend.generate`; `tests/test_review.py:test_fixture_commit_is_valid_and_uses_changed_files`; code-only exact three-path cut and option independence | Keep first-three and status-derived counts? L05 |

### 16. Private observation and simulator semantics (9)

Claims: [B4 and B5 boundaries](labs-b4-b5-systems.md#observation-containment-and-simulator-edge-cases).

| Block ID | Title | Importance | Area | Evidence | Decision needed |
| --- | --- | --- | --- | --- | --- |
| `labs-observation-runtime-isolation` | Runtime copy and network containment | P0 | B4-1, B4-2 | `scripts/verify-private.sh` or `scripts/observe-private.sh`, both `verify/private/launch-vm.sh`; `tests/private-wrapper-guards.sh` (fake Docker build/create/copy order and isolation argv; code-only real isolation) | What live private evidence is required? L15 |
| `labs-observation-wrapper-deadline` | Bounded private execution and logs | P0 | B4-1, B4-2 | Both private wrappers; `tests/private-wrapper-guards.sh` (private log modes and missing evidence), `[B4-2] tests/private-result.sh` (timeout status; code-only real deadline timing) | Keep 180/300 seconds and explicit positive proof? |
| `labs-monitor-private-ready` | Private guest readiness gates | P0 | B4-1 | code-only `verify/private/guest-init` extraction, readiness/UID and success-marker checks; `tests/private-contract.sh` is static | What real guest evidence suffices? L15 |
| `labs-resources-input-identity` | Recheck archive at guest boundary | P0 | B4-2 | `verify/private/launch-vm.sh` and `verify/private/guest-init` digest comparisons; `tests/private-result.sh` (checker rejects wrong digest; code-only launch/guest digest branches) | Need a copied immutable input before hashing? L15 |
| `labs-redis-cli-presentation` | REPL enumeration and termination | P1 | B5-1 | `src/mini_redis/cli.py:execute/_keys/repl`; `tests/test_cli.py` (allowlist, escaping and scripted exit; code-only full EOF/blank/empty cases) | Keep key order unspecified? |
| `labs-redis-read-recency` | Read-side eviction bookkeeping | P1 | B5-1 | `src/mini_redis/store.py:MiniRedis.get/exists/dbsize/keys/info_memory/ttl`; `tests/test_store.py` (GET promotion and expired GET; code-only no-promotion matrix) | Which reads promote live keys? |
| `labs-minigit-topological-ready` | Deterministic parent-ready log | P1 | B5-2 | `mini_git/repository.py:Repository.log`, `mini_git/algorithms.py:topological_commits`; `tests/test_algorithms.py:test_topological_log_places_every_parent_before_its_children`; code-only parent-ready tie and invalid-graph paths | Keep independent graph tie order? |
| `labs-minigit-ancestor-order` | Deterministic ancestor traversal | P1 | B5-2 | `mini_git/algorithms.py:ancestor_ids`, `mini_git/repository.py:Repository.ancestors`; `tests/test_algorithms.py:test_ancestors_cover_merge_graph_without_duplicates`; code-only full order and root behavior | Keep parent-depth order or require only set semantics? |
| `labs-minigit-stable-sort` | Manual stable sorting | P3 | B5-2 | `mini_git/algorithms.py:merge_sort`; `tests/test_algorithms.py:test_merge_sort_is_stable_and_does_not_mutate_input`, `tests/test_policy.py:test_runtime_uses_no_sorting_api_or_graph_library` | Retain explicit merge-sort learning constraint? |

### 17. SQL, catalog and lending edge cases (9)

Claims: [B6 database and report details](labs-b6-library.md#database-errors-and-reproducible-reports).

| Block ID | Title | Importance | Area | Evidence | Decision needed |
| --- | --- | --- | --- | --- | --- |
| `labs-sql-no-hidden-schema` | Four tables, no views or triggers | P3 | B6-1 | `sql/01_schema.sql` and `scripts/check.sh` actual `sqlite_schema` object inventory and source gate | Keep this training limitation? |
| `labs-sql-script-output` | Reproducible seeded result stream | P2 | B6-1 | `scripts/render-results.sh`, `sql/03_queries.sql:Q01-Q17`; `scripts/check.sh` fixture comparison; code-only standalone render path | Keep render command disposable-only? L07 |
| `labs-catalog-csrf-response` | HTTP 403 before mutation | P0 | B6-2 | `src/book_catalog/routers/books.py` POST token guards; `tests-browser/catalog.spec.js` (403 and unchanged catalog after rejected create/edit/delete; success with fresh create/delete forms); code-only denial form rendering in `src/book_catalog/presentation/books.py` | Keep HTML denial and stable retry path? |
| `labs-lending-active-index` | Durable duplicate guard | P0 | B6-3 | `src/book_catalog/models/loan.py:ACTIVE_LOAN_INDEX`; `tests/test_lending_concurrency.py:test_concurrent_sessions_cannot_create_duplicate_active_loan`; code-only direct partial-index and reborrow boundary | Keep partial index restricted to borrowed loans? |
| `labs-lending-capacity-write` | Conditional durable capacity writes | P0 | B6-3 | `src/book_catalog/repositories/loans.py:LoanRepository.create_available`, `src/book_catalog/repositories/books.py:BookRepository.update_with_capacity`; `tests/test_lending_concurrency.py` (capacity and mixed updates) | Keep capacity guard inside both writes? |
| `labs-lending-return-state` | Persistent loan state coupling | P0 | B6-3 | `src/book_catalog/models/loan.py:Loan`, `src/book_catalog/repositories/loans.py:LoanRepository.mark_returned`; `tests/test_loan_service.py` (persisted transition); code-only direct malformed row rejection | Require concurrent single-return conditional write? L08 |
| `labs-lending-delete-history-http` | Missing versus restricted delete | P1 | B6-3 | `src/book_catalog/routers/books.py:delete_book`, `src/book_catalog/services/books.py:BookService.delete`; `tests/test_book_service.py` (history rejected; code-only HTTP response branches) | Keep 409 detail and 404 recovery? |
| `labs-lending-seed-nonempty` | Preserve edited nonempty demo tables | P0 | B6-3 | `src/book_catalog/seed.py:seed_database`; `tests/test_seed_data.py` (repeat seed); code-only preexisting partial user/book contents | Keep automatic seeding only for empty tables? L16 |
| `labs-lending-search-order` | Member catalog filter order | P1 | B6-3 | `src/book_catalog/services/books.py:BookService.list`, `src/book_catalog/repositories/books.py:BookRepository.list`; `tests-browser/catalog.spec.ts` (search and empty result; code-only query cap and tie order) | Keep title then ID order? L07 |

### 18. Workstation and console details (7)

Claims: [E1 exercise details](labs-e1-workstation-console.md#exercise-checks-and-console-output-details).

| Block ID | Title | Importance | Area | Evidence | Decision needed |
| --- | --- | --- | --- | --- | --- |
| `labs-workstation-permission-evidence` | Checked file mode lifecycle | P1 | E1-1 | `scripts/10-cli-and-permissions.bash` embedded path, content and mode assertions, `scripts/lib.bash:assert_eq` | Keep visible checks for each action? |
| `labs-workstation-image-evidence` | Healthy custom nested web image | P1 | E1-1 | `app/Dockerfile` title/health definition; `scripts/30-custom-image.bash` embedded image and HTTP assertions, `scripts/lib.bash:wait_for_container_health` | Leave the successful nested image running for browser evidence? |
| `labs-workstation-git-scope` | Disposable Git settings only | P0 | E1-1 | `scripts/50-git.bash` Git config and embedded identity/default branch checks; code-only exact config scope and absence of a network command | Keep local inspection without publication? |
| `labs-quiz-console-choice` | Numbered console dialogue | P1 | E1-2 | `quiz_game/src/quiz_game/console.py:ConsoleUI`, `quiz_game/src/quiz_game/__main__.py:run_menu/play_quiz`; `quiz_game/tests/test_console.py` (progress and range; code-only all menu branch outputs) | Keep menu numbers and immediate response? |
| `labs-quiz-atomic-save` | Save before replacement | P0 | E1-2 | `quiz_game/src/quiz_game/storage.py:save_state`, `quiz_game/src/quiz_game/__main__.py:persist_game`; `quiz_game/tests/test_storage.py` (existing bytes survive a blocked staging path and retry persists the update), `quiz_game/tests/test_application.py` (dirty retry) | Require cleanup of failed temp file or locking? L09 |
| `labs-quiz-evidence-origin-auth` | Unauthenticated tag probe | P0 | E1-2 | `scripts/verify_public_origin.sh` URL guard and Git client environment; `scripts/tests/verify_public_origin_test.sh` (fake Docker arguments; code-only remote matching and actual environment isolation) | Require each advertised ref, not just tag proof? L17 |
| `labs-npu-row-retry` | Keep valid rows on input retry | P1 | E1-3 | `main.py:read_matrix/run_manual_mode`; `tests/test_flows.py:test_manual_mode_retries_rows_and_reports_scores_decision_and_performance` | Keep strict row boundaries? L11 |

### 19. Project-specific verifier gates (13)

Claims: [verification gates](labs-verification.md#project-specific-verification-gates).

| Block ID | Title | Importance | Area | Evidence | Decision needed |
| --- | --- | --- | --- | --- | --- |
| `labs-portfolio-verify-snapshot` | Explicit Docker snapshot refresh | P2 | B1-1 | code-only `scripts/verify.sh` update validation and successful runner copy, `tests/reference-screenshots.spec.mjs` (comparison, not wrapper control) | Keep update separate from ordinary verification? |
| `labs-browser-verify-artifacts` | Preserve browser run evidence | P2 | B1-1, B1-2 | Both `scripts/verify.sh` output/cleanup paths; `[B1-2] tests/verify-lifecycle.sh` (fake cleanup and failure preservation; code-only B1-1 and artifact rollover) | Need separate reporting when copy or cleanup fails? L18 |
| `labs-workshop-verify-topology` | Emulator and selected service readiness | P2 | B1-2 | `scripts/verify.sh` Compose readiness/run/proof stages; `tests/verify-lifecycle.sh` (fake Docker lifecycle; code-only actual readiness and guest proof) | Keep proof required in VM mode? L12 |
| `labs-budget-verify-failure` | Ledger guest exit and markers | P2 | B2-1 | code-only `scripts/verify.sh` run-status and marker gates, `verify/vm/guest-init` boot/test markers | Keep both status and markers mandatory? |
| `labs-text-git-verify-guest` | Git guest exit and exact proof line | P2 | B2-2 | code-only `scripts/verify.sh` VM status and result gate, `verify/vm/guest-init` completion marker | Keep both status and marker required? |
| `labs-draft-verify-offline` | Fixture request and opt-in check | P2 | B3-2 | `scripts/verify.sh` embedded post-suite fixture/request and API rejection assertions; `tests/test_git_cli.py` (network opt-in fixture) | Keep fixture PR as explicit smoke boundary? |
| `labs-redis-verify-lifecycle` | Signal and mode cleanup | P2 | B5-1 | `scripts/verify.sh:run_compose/cleanup_project/stop`; `tests/verify-lifecycle.sh` (fake Docker TERM, one owned project; code-only real daemon cleanup and INT branch) | Require positive Docker teardown evidence? L18 |
| `labs-redis-verify-guest` | Redis guest completion proof | P2 | B5-1 | `scripts/verify.sh:verify_vm` embedded status and marker gates, `verify/vm/guest-init` | Keep all positive and negative gates? |
| `labs-redis-verify-transcript` | Redis Docker REPL proof | P2 | B5-1 | `scripts/verify.sh:verify_docker` embedded exact transcript assertions; `tests/test_cli.py` (scripted REPL) | Keep byte-count and returned value as independent proof? |
| `labs-minigit-verify-guest` | Mini Git guest exercises | P2 | B5-2 | `scripts/verify.sh` embedded guest and REPL output checks; `verify/guest_check.py` uses the executable | Require exact marker boundaries? L12 |
| `labs-sql-verify-guest` | SQL and guest completion evidence | P2 | B6-1 | `scripts/verify.sh` embedded dual marker assertions; `verify/vm/guest-init`, `scripts/check.sh` marker producers | Keep separate SQL and boot proof? |
| `labs-library-verify-order` | Catalog checks and per-mode browser stages | P2 | B6-2, B6-3 | Both `scripts/verify.sh:run_browser` and `scripts/check.sh`; `tests/test_verify_orchestration.sh` (fake Docker order, check/browser failure, proof fetch) | Treat cleanup failure as verification failure? L18 |
| `labs-quiz-verify-container` | Read-only offline quiz verifier | P2 | E1-2 | code-only `scripts/verify.sh` Docker argv and cleanup; `scripts/Dockerfile.verify` runs unittest, which reports its own test count | Which wrapper failure causes need separate reporting? L18 |

## Open owner questions

These observations are outside approval blocks. Inherited shared questions Q07-Q19 remain relevant; the L-series narrows decisions for the additional coursework review. None blocks review of unrelated assertions.

| ID | Area | Source observation and decision needed |
| --- | --- | --- |
| L01 | B1-1 network and delivery | `js/data/github.js:loadGitHubRepositories` aborts via signal; a custom requester that resolves after the deadline instead of honoring cancellation can still deliver data. Is strict deadline enforcement needed for adapters? Standalone Pages config and root Pages packaging differ in scope; which workflow is supported live? |
| L02 | B1-2 Firebase and schedule | `firestore.rules` permits shared signed-in reads/writes but the owner-isolation probe and normal native verifier treat cross-user access as failure. Choose shared editing or ownership with database enforcement. `seedWorkshops` uses generated IDs; two visitors can seed independently, and realtime merge/versioning is not established. Does `startsAt` require a timezone or stable tie order, and should missing ordered fields be detected? What real cloud/IAM evidence is required before apply? |
| L03 | B2-1 ledger | `tests/test_regressions.py` covers a separate CLI reader during and after a staged replacement, not concurrent writers. `LedgerStore.replace_transactions` and metadata use fixed temp names and no cross-process lock. `LedgerService.add` derives its ID from the surviving maximum, and `_criteria` computes the following month even for `9999-12`. Specify single-writer limits, ID reuse, partial-import recovery and end-of-calendar handling before promising durable multi-process behavior. |
| L04 | B3-1 Azure | The SSH description says trusted public address, but CIDR validation is syntactic IPv4 `/32` plus a nonzero check, not an address-class/trust check. Terraform tests are mock, so provider errors, quota, IAM, real guest readiness and teardown are open. Require public-address validation or an operator precondition? |
| L05 | B3-2 drafts | `collect_changes` makes three independent Git calls, and `sanitize_context` bounds lines, not bytes, with masking focused on diff text. `--unsafe-include-sensitive` bypasses clipping and masking. What may leave the workstation, and should provider-bound content use a byte cap, stricter masking and a consistency check? |
| L06 | B4 monitoring | `report.sh` recognizes the metrics substring without validating a whole timestamped record; `supervise.sh` does not validate deadline/grace strings before launching. `monitor.sh` start-time check precedes its separate `ps` read. Should log schema, single-writer rotation, time parsing and PID reuse between reads be strengthened? Public tests do not attest to supplied-input isolation or real findings. |
| L07 | B6-1 and B6-2 | B6-1 schema starts by dropping existing lab tables and is not a migration. B6-2 query uses SQL LIKE semantics and a process-random CSRF key if unconfigured. Confirm disposable-only SQL reset, literal versus wildcard search, framework docs/OpenAPI exposure and whether hosted or multi-worker mode must require a shared key. |
| L08 | B6-3 | `LoanService.return_loan` checks state before a separate write: sequential repeats are tested, but simultaneous returns are not proven single-winner. `create_app` exposes framework docs and a conditional VM proof route; startup seeds a demo account, uses demo CSRF fallback without config, and issues a non-Secure cookie. Choose hosted versus demo boundary, expiry cleanup, role policy and race behavior before accepting deployment. |
| L09 | E1-2 state recovery | `tests/test_application.py` records that invalid UTF-8 exits startup without moving or replacing the original. `save_state` has a fixed temporary path. Should damaged encoding join backup recovery, and are multiple simultaneous console writers supported? |
| L10 | E1-2 evidence and publication | `capture_quiz_session` has no whole-dialogue deadline. `verify_submission` validates listed hashes but does not require a complete artifact key set. `create_submission_tag.sh` and `github_clone_pull_practice.sh` perform real remote writes after explicit `--execute`; the latter pulls the result into the original checkout. Decide whether these remain operator-only commands, what consent/recovery and artifact completeness are needed, and whether refresh must be all-or-nothing. Neither command was executed for this review. |
| L11 | E1-3 numeric and status contract | `validate_matrix` accepts non-finite floats, but integers beyond the float range fail their individual pattern case. `tests/test_flows.py` characterizes the strict `abs(delta) < 1e-9` rule at equality in manual mode. The console catches `DataError` without making it a nonzero process exit; invalid UTF-8 is not covered by that handler. Decide finite range, equality boundary and exit status. |
| L12 | B-series guest verification | The launchers and wrappers differ: e.g. B2-1 disables guest networking and requires serial markers, while B1-2 and B6-2 use guest port forwards for browser access. Select supported topology, boot limits, artifacts and required real guest coverage per project rather than inferring it from one launcher. |
| L13 | B1 interaction recovery | `initProjects.load` shows empty state and returns before moving focus from the busy status after a user retry, and rethrows unexpected exceptions instead of enabling Retry. Should empty and unexpected failures have explicit focus and recovery outcomes? |
| L14 | Ledger export path | `LedgerStore.is_active_path` compares resolved paths, not same-file identity, and `LedgerCsvAdapter.export_file` derives a fixed temporary sibling. Does the active-store protection also cover aliases and temp-target collisions? What should the CLI report when directory sync fails after replacement? |
| L15 | Private run boundary | Public tests assert both wrappers' path and Docker argument boundaries using doubles, not supplied binaries. B4-1 checks an extracted executable's size after extraction; B4-2 hashes input across multiple reads. Require a before-extraction resource bound, immutable staged input, or separate private containment evidence? |
| L16 | Lending startup and validation | `seed_database` checks empty tables before inserting, without serializing simultaneous startups. B6-3 invalid form data re-renders using HTTP 200, unlike the standalone catalog's 422. Specify multi-worker seeding and whether the error code difference is intentional. |
| L17 | Public Git probe output | `verify_public_origin.sh` passes both HEAD and main to `ls-remote --exit-code`, but does not separately require each returned reference; the explicit equality check covers only the peeled tag when requested. Should both remote refs be mandatory independently? |
| L18 | Verifier false positives and reporting | `B3-2/scripts/verify.sh` normalizes VM output through a pipeline without capturing the original producer status; `B1-2/scripts/verify.sh` may return an artifact/proof failure before printing the earlier runner status. `E1-2/scripts/verify.sh` leaves the test count to the test runner. Should all wrappers preserve original failure causes and report observed, not fixed, test totals? |
