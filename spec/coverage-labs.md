<!-- akb-spec:format:v1 -->

# Coursework specification coverage

Source baseline: `2099fdfbcba81ef53a2e04f8098efa62f0dd3c70`. Draft base: `97c1983b8902b469040b75dc319a405192081e3a`. Scope: every tracked path under `coursework/` at the source baseline, including test and verification code. This matrix is not a census of the current checkout. Root tooling, `coursework-tools/`, the workstation installer, Tailnet and macOS tooling are other areas. All assertions are unreviewed. See [labs review inventory](review-inventory-labs.md) for test evidence and open decisions.

## Tracked path matrix

Patterns are relative to `coursework/`; expand against tracked paths only, using the first matching row. The reproduction command below can print the full per-file ledger, including hidden and extensionless files. An ID or ID prefix links the subsystem to its assertions, not to a finding that every behavior has been specified or tested. Test sources and test doubles are included as evidence; generated outputs are not counted as implementation modules.

| Path pattern | Disposition | Blocks or reason |
| --- | --- | --- |
| `**/*.md` | Excluded | Prose, submitted analysis, and author guidance; not executable source. |
| `**/package-lock.json`, `**/pnpm-lock.yaml`, `**/uv.lock`, `**/.terraform.lock.hcl` | Excluded | Generated dependency-resolution locks; consumed by build/install paths, not independently authored behavior. |
| `**/docs/**/*.png`, `**/docs/**/*.svg`, `E1-1/tests/expected/browser-with-address-bar.png`, `E1-2/docs/evidence/snapshots/**`, `E1-2/docs/submission/metadata.json`, `E1-2/docs/submission/screenshots/*-manifest.json`, `B6-1/results/expected.txt` | Excluded | Diagram, screenshot (including the E1-1 golden), SQL report, generated manifest and transcript outputs; producing and checking scripts remain in scope. |
| `**/.gitignore`, `**/.gitattributes`, `**/.editorconfig`, `**/.vscode/**` | Trivial | VCS, editor and workspace metadata; no lab runtime decision. |
| `**/.dockerignore`, `**/*.dockerignore` | Linked | `repo-docker-privacy` (inherited shared assertion); also review each build entry point below. |
| `B2-1/budget_app/__init__.py`, `B3-2/src/ai_git_review/__init__.py`, `B5-1/src/mini_redis/__init__.py` | Linked | Python package exports (`labs-budget-record-schema`, `git-draft-fixture`, `redis-key-value`). |
| `B6-2/src/book_catalog/models/__init__.py`, `B6-3/src/book_catalog/models/__init__.py` | Linked | ORM metadata registration and model exports (`catalog-durable-data`, `lending-history-constraints`). |
| `B6-3/src/book_catalog/auth/__init__.py`, `B6-3/src/book_catalog/schemas/__init__.py` | Linked | Auth helpers and domain value exports (`lending-session`, `lending-csrf`, `labs-lending-book-input`). |
| `**/__init__.py` | Trivial | Namespace marker or version metadata; application behavior resides in the underlying modules. |
| `**/biome.json`, `**/tsconfig*.json`, `B1-2/src/vite-env.d.ts` | Trivial | Formatter/compiler setup and declaration-only types; configured checks are mapped with the workflow. |
| `**/verify/vm/launch-vm.sh`, `**/verify/vm/guest-init`, `**/verify/vm/Dockerfile`, `**/verify/vm/*.conf` | Linked | Guest launch, built image, proof and guest HTTP configuration (`labs-guest-verification`; per-mode gaps in L12). |
| `**/workflow.just` | Linked | Per-project recipe entry points (`labs-workflow-entries`). |
| `B1-1/index.html`, `B1-1/images/**`, `B1-1/css/**` | Linked | Portfolio document, anchors, controls, theme/motion/responsive presentation (`portfolio-static-content`, `portfolio-motion`, `portfolio-theme`, `portfolio-contact`, `portfolio-navigation`). |
| `B1-1/js/app.js`, `B1-1/js/ui/elements.js` | Linked | Initialization and DOM composition (`portfolio-static-content`, `labs-portfolio-startup`). |
| `B1-1/js/data/github.js`, `B1-1/js/domain/{project-load,projects}.js` | Linked | GitHub request, error classification and project selection (`portfolio-project-selection`, `portfolio-project-safety`, `labs-portfolio-feed*`). |
| `B1-1/js/ui/projects.js` | Linked | Loading, filter/reveal lifecycle, dates and retry focus (`portfolio-project-retry`, `labs-portfolio-loading-gate`, `labs-portfolio-retry-focus-destination`, `labs-portfolio-project-dates`, `labs-portfolio-reveal-cleanup`). |
| `B1-1/js/{data/theme-preferences,domain/theme,ui/theme}.js` | Linked | System preference, persistence and controller disposal (`portfolio-theme`, `labs-portfolio-theme-storage`, `labs-portfolio-theme-disposal`). |
| `B1-1/js/{domain,ui}/contact.js` | Linked | Contact rules and demo form (`portfolio-contact`, `labs-portfolio-contact-feedback`). |
| `B1-1/js/ui/navigation.js`, `B1-1/js/ui/reveals.js` | Linked | Menu, scroll and reveal controls (`portfolio-navigation`, `portfolio-motion`, `labs-portfolio-scroll`, `labs-portfolio-reveal-cleanup`). |
| `B1-1/scripts/serve-native.py`, `B1-1/Dockerfile`, `B1-1/compose*.yaml`, `B1-1/.github/workflows/pages.yml` | Linked | Native preview, Compose deployment and Pages (`labs-portfolio-delivery*`). |
| `B1-1/scripts/verify.sh`, `B1-1/verify/{Dockerfile,nginx.conf}`, `B1-1/package.json`, `B1-1/playwright.config.mjs`, `B1-1/tests/**` | Linked | Unit/browser configuration, evidence and snapshot replacement (`labs-browser-verify-artifacts`, `labs-portfolio-verify-snapshot`, `portfolio-*`). |
| `B1-2/index.html`, `B1-2/src/main.tsx`, `B1-2/src/App.tsx`, `B1-2/src/components/{AppLayout,Button,Notice,PageHeader,StateView}.tsx` | Linked | Browser bootstrap, route family, recovery and navigation (`workshops-navigation`, `labs-workshop-routing-mode`, `workshops-read-recovery`). |
| `B1-2/src/components/{Badge,FilterBar,Pagination,WorkshopCard}.tsx`, `B1-2/src/pages/WorkshopsPage.tsx`, `B1-2/src/styles/*.css` | Linked | Schedule rendering, filters, paging and notice (`labs-workshop-paging`, `labs-workshop-delete-notice`, `workshops-search`, `workshops-sample-data`). |
| `B1-2/src/components/{Field,WorkshopForm}.tsx`, `B1-2/src/pages/{NewWorkshopPage,EditWorkshopPage,WorkshopDetailPage}.tsx` | Linked | Workshop form defaults, read/edit and mutation lifecycle (`labs-workshop-input`, `labs-workshop-form-defaults`, `labs-workshop-save-ownership`, `labs-workshop-delete-confirmation`, `workshops-crud`, `workshops-mutation-retry`, `workshops-document-identity`). |
| `B1-2/src/pages/{AboutPage,HomePage,NotFoundPage}.tsx` | Linked | Static route content and recovery links (`workshops-navigation`). |
| `B1-2/src/context/AuthContext.tsx`, `B1-2/src/lib/auth-failure.ts`, `B1-2/firestore.rules` | Linked | Auth state and rules (`workshops-auth-recovery`, `workshops-unauthenticated-access`, `labs-workshop-auth-owner`, `labs-workshop-auth-web-settings`; L02). |
| `B1-2/src/hooks/{useWorkshop,useWorkshops}.ts`, `B1-2/src/lib/{workshop,workshop-store,workshop-seed}.ts` | Linked | Query ownership, document format and seed (`labs-workshop-query-owner`, `workshops-document-identity`, `workshops-read-recovery`, `labs-workshop-list-order`, `labs-workshop-input`, `labs-workshop-seed-batch`). |
| `B1-2/src/lib/firebase.ts`, `B1-2/firebase.json`, `B1-2/.env.example`, `B1-2/vite.config.ts` | Linked | Emulator/remote configuration (`workshops-deployment-config`, `labs-workshop-emulator-mode`). |
| `B1-2/scripts/firebase-live.sh`, `B1-2/ops/firebase/{credentials,main,provision,request,launcher.test,provision.test,runtime.test}.mjs`, `B1-2/ops/firebase/{Dockerfile,package.json}` | Linked | Operator launcher, plans, apply and credential lifecycle (`workshops-provisioning`, `workshops-operator-credentials`, `labs-firebase-*`). |
| `B1-2/scripts/{verify-native,native-processes}.mjs` | Linked | Native emulator process supervision and restricted environment (`labs-workshop-delivery`). |
| `B1-2/Dockerfile`, `B1-2/compose*.yaml`, `B1-2/scripts/verify.sh`, `B1-2/verify/{Dockerfile,firebase/Dockerfile,nginx.conf}`, `B1-2/package.json`, `B1-2/playwright.config.ts`, `B1-2/tests/**` | Linked | Preview, isolated emulator and browser/VM suites (`workshops-verifier-endpoints`, `labs-workshop-delivery-preview`, `labs-workshop-verify-topology`, `labs-browser-verify-artifacts`, `workshops-*`). |
| `B2-1/budget_app/{__main__,cli,errors}.py` | Linked | Commands, argument defaults and exit mapping (`budget-command-surface`, `budget-errors`, `labs-budget-cli-defaults`, `labs-budget-exit-status`). |
| `B2-1/budget_app/{models,service}.py` | Linked | Transactions, filters, budget and category operations (`budget-*`, `labs-budget-*`). |
| `B2-1/budget_app/{storage,csv_adapter}.py` | Linked | Durable files and interchange (`budget-ledger-storage`, `budget-ledger-mutation`, `budget-csv`, `labs-budget-record-schema`, `labs-budget-metadata`, `labs-budget-import-boundary`, `labs-budget-export-selection`, `labs-budget-csv-export-atomic`). |
| `B2-1/Dockerfile`, `B2-1/compose.yaml`, `B2-1/scripts/verify.sh`, `B2-1/verify/test-source-contract.sh`, `B2-1/tests/**` | Linked | Mounted CLI data and verification (`labs-budget-delivery`, `labs-budget-verify-failure`, `budget-*`). |
| `B2-2/src/text-utils.mjs`, `B2-2/tests/text-utils.test.mjs` | Linked | Slug, whitespace and initials exports (`text-utils-*`). |
| `B2-2/Dockerfile`, `B2-2/compose.yaml`, `B2-2/scripts/verify.sh`, `B2-2/verify/{check.sh,test-source-contract.sh}` | Linked | Disposable Git and guest proof (`text-git-*`, `labs-text-git-*`). |
| `B3-1/infrastructure/access-bootstrap/{main,outputs,variables,versions}.tf`, `B3-1/infrastructure/access-bootstrap/terraform.tfvars.example`, `B3-1/infrastructure/access-bootstrap/tests/access-bootstrap.tftest.hcl` | Linked | Bootstrap input, role, outputs, provider version and mock checks (`azure-deployer-scope`, `labs-azure-access`, `labs-azure-local`). |
| `B3-1/infrastructure/deployment/{main,compute,network,outputs,security,variables,versions}.tf`, `B3-1/infrastructure/deployment/{terraform.tfvars.example,cloud-init.yaml}`, `B3-1/infrastructure/deployment/tests/deployment.tftest.hcl`, `B3-1/web/{health,index.html}` | Linked | VM, group topology and static HTTP (`azure-network-topology`, `azure-inbound-policy`, `azure-web-bootstrap`, `labs-azure-*`). |
| `B3-1/scripts/{terraform-local,render-diagram}.sh`, `B3-1/verify/Dockerfile.diagram` | Linked | Native Terraform checks and diagram generation (`labs-azure-local`, `labs-azure-local-diagram`). |
| `B3-1/Dockerfile`, `B3-1/compose.yaml`, `B3-1/scripts/verify.sh`, `B3-1/verify/{Dockerfile,Dockerfile.context-test,check.sh,nginx.conf,terraform.rc,test-build-context.sh,test-source-contract.sh}`, `B3-1/verify/cloud-init-bin/{apt-get,systemctl}` | Linked | Compose verifier, provider inputs, cloud-init stubs and local exact output checks (`labs-azure-local`, `labs-azure-http-verifier`, `azure-web-bootstrap`). |
| `B3-2/src/ai_git_review/{cli,application,git_data,errors}.py`, `B3-2/pyproject.toml` | Linked | Read-only command and Git input (`git-draft-read-only`, `labs-draft-cli`, `labs-draft-git-patches`). |
| `B3-2/src/ai_git_review/{backends,openai,models,policy,review,safety}.py`, `B3-2/tests/**` | Linked | Backend, clipping, prompt, response validation and exported draft surface (`git-draft-fixture`, `git-draft-api`, `git-draft-safe-context`, `labs-draft-*`). |
| `B3-2/Dockerfile`, `B3-2/compose.yaml`, `B3-2/scripts/verify.sh`, `B3-2/verify/test-source-contract.sh` | Linked | Runtime and verification (`labs-draft-delivery`, `labs-draft-verify-offline`; L18). |
| `B4-1/bin/monitor.sh`, `B4-1/bin/report.sh` | Linked | Service check, log, thresholds, rotation and report (`monitor-service-check`, `monitor-samples`, `monitor-log-rotation`, `monitor-statistics`, `labs-monitor-*`). |
| `B4-1/Dockerfile`, `B4-1/compose.yaml`, `B4-1/scripts/verify.sh`, `B4-1/tests/**` | Linked | Synthetic fixture and private-mode routing tests (`monitor-private-verifier`, `repo-verifier-lifecycle`, `monitor-service-check`). |
| `B4-1/scripts/{private-paths,verify-private}.sh`, `B4-1/verify/private/{Dockerfile,guest-init,launch-vm.sh}` | Linked | Private input, container safety, readiness and output (`monitor-private-verifier`, `labs-monitor-private-ready`, `labs-observation-*`). |
| `B4-2/bin/monitor.sh`, `B4-2/bin/supervise.sh`, `B4-2/bin/check-private-result.sh`, `B4-2/fixture/resource-fixture.c` | Linked | Process sampling, child deadline, observation proof, and paired synthetic cases (`resources-*`, `labs-resources-*`). |
| `B4-2/Dockerfile`, `B4-2/compose.yaml`, `B4-2/scripts/verify.sh`, `B4-2/tests/**` | Linked | Synthetic verifier and private-mode routing checks (`resources-private-routing`, `resources-private-evidence`, `repo-verifier-lifecycle`, `labs-observation-synthetic-result`). |
| `B4-2/scripts/{observe-private,private-paths}.sh`, `B4-2/verify/private/{Dockerfile,guest-init,launch-vm.sh}` | Linked | Private guest isolation, input identity and case evidence (`resources-private-evidence`, `labs-resources-input-identity`, `labs-observation-*`). |
| `B5-1/src/mini_redis/cli.py`, `B5-1/pyproject.toml` | Linked | Command and package entry (`redis-cli`, `labs-redis-cli-presentation`). |
| `B5-1/src/mini_redis/{hash_map,linked_list,min_heap,store}.py`, `B5-1/tests/**` | Linked | Storage and hand-built indexes (`labs-redis-structures`, `redis-expiration`, `redis-memory`, `labs-redis-*`). |
| `B5-1/Dockerfile`, `B5-1/compose.yaml`, `B5-1/scripts/verify.sh` | Linked | REPL packaging and disposable verification (`labs-simulator-delivery`, `labs-redis-verify-*`). |
| `B5-2/main.py`, `B5-2/mini_git/{algorithms,cli,errors,model,repository}.py`, `B5-2/pyproject.toml`, `B5-2/tests/**` | Linked | CLI, commits, branch and graph operations (`mini-git-*`, `labs-minigit-*`). |
| `B5-2/Dockerfile`, `B5-2/compose.yaml`, `B5-2/scripts/verify.sh`, `B5-2/verify/{Dockerfile,guest_check.py}` | Linked | Simulator packaging and guest proof (`labs-simulator-delivery`, `labs-minigit-verify-guest`). |
| `B6-1/sql/{01_schema,02_seed,03_queries}.sql`, `B6-1/scripts/{render-results,check,verify}.sh`, `B6-1/Dockerfile`, `B6-1/compose.yaml` | Linked | Schema, queries, fixture data, result generation and evidence (`sql-library-*`, `labs-sql-*`). |
| `B6-2/src/book_catalog/{database,models/base,models/book,repositories/books,services/books,schemas/books}.py` | Linked | SQLite, durable records and normalized inputs (`catalog-durable-data`, `labs-catalog-db-config`, `labs-catalog-search-order`, `labs-catalog-form-input`). |
| `B6-2/src/book_catalog/{main,web,routers/home,routers/books,presentation/books,security}.py`, `B6-2/src/book_catalog/{templates,static}/**`, `B6-2/tests/**`, `B6-2/tests-browser/**` | Linked | HTTP routes, rendered forms and changes, CSRF and response headers (`catalog-*`, `labs-catalog-*`; L07). |
| `B6-2/Dockerfile`, `B6-2/compose.yaml`, `B6-2/scripts/{check,verify}.sh`, `B6-2/verify/{Dockerfile,check.Dockerfile}`, `B6-2/pyproject.toml`, `B6-2/package.json`, `B6-2/playwright.config.js` | Linked | App and browser/guest verifier (`labs-library-delivery`, `labs-library-verify-order`). |
| `B6-3/src/book_catalog/{database,dependencies,main,web,seed}.py` | Linked | Engine, startup, fixture administration and guest proof (`lending-demo-seed`, `labs-lending-seed-nonempty`, `labs-lending-db-config`, `lending-route-access`; L08 and L16). |
| `B6-3/src/book_catalog/{auth/csrf,auth/passwords,models/session,models/user,repositories/sessions,repositories/users,routers/auth,services/auth,security}.py` | Linked | Login, logout, passwords, CSRF and session storage (`lending-session`, `lending-csrf`, `labs-lending-login-result`, `labs-lending-session-expiry`, `labs-lending-form-expiry`). |
| `B6-3/src/book_catalog/{models/base,models/book,presentation/books,repositories/books,routers/books,routers/home,schemas/domain,services/books}.py` | Linked | Catalog, validation and inventory (`lending-book-lifecycle`, `lending-history-constraints`, `labs-lending-book-*`, `labs-lending-available-count`, `labs-lending-capacity-write`, `labs-lending-search-order`). |
| `B6-3/src/book_catalog/{models/loan,repositories/loans,routers/loans,services/loan_views,services/loans}.py`, `B6-3/src/book_catalog/{templates,static}/**`, `B6-3/tests/**`, `B6-3/tests-browser/**` | Linked | Ownership, loan lifecycle and rendered member views (`lending-loan-*`, `labs-lending-*`). |
| `B6-3/Dockerfile`, `B6-3/compose.yaml`, `B6-3/scripts/{check,verify}.sh`, `B6-3/verify/{Dockerfile,check.Dockerfile}`, `B6-3/pyproject.toml`, `B6-3/package.json`, `B6-3/playwright.config.ts` | Linked | Lending service, Python and browser/guest checking (`labs-library-delivery`, `labs-library-verify-order`). |
| `E1-1/lab.bash`, `E1-1/Dockerfile`, `E1-1/docker-compose.yml`, `E1-1/scripts/verify.sh`, `E1-1/tests/**`, `E1-1/.github/workflows/verify.yml` | Linked | Workstation CLI, nested services and verification (`lab-dind-lifecycle`, `lab-dind-reset`, `labs-workstation-cli`, `labs-workstation-verifier`). |
| `E1-1/app/{Dockerfile,index.html}`, `E1-1/scripts/{10-cli-and-permissions,20-environment-and-docker,30-custom-image,40-storage,50-git,60-browser-evidence,lib}.bash` | Linked | Ordered exercises, nested image, temporary storage, Git and screenshot (`lab-workstation-exercises`, `lab-container-storage`, `lab-browser-evidence`, `labs-workstation-*`). |
| `E1-2/main.py`, `E1-2/quiz_game/src/quiz_game/{__main__,console,game,models,storage}.py`, `E1-2/quiz_game/src/quiz_game/data/initial_state.json`, `E1-2/quiz_game/tests/**` | Linked | Console, state schema, scoring, packaged defaults and recovery (`quiz-console`, `quiz-scoring`, `quiz-state`, `quiz-save-recovery`, `labs-quiz-*`). |
| `E1-2/scripts/{create_submission_tag,github_clone_pull_practice}.sh` | Linked | Remote-writing entry points (`labs-quiz-evidence-write-guard`); publication policy and recovery remain open (L10). |
| `E1-2/scripts/{capture_submission_screenshots,capture_terminal_evidence,rasterize_submission_svgs,refresh_submission_metadata,render_terminal_svgs,verify_submission}.py`, `E1-2/scripts/{setup_venv,verify_public_origin}.sh`, `E1-2/scripts/Dockerfile.svg-rasterizer`, `E1-2/scripts/tests/**` | Linked | Evidence pipeline, review of selected revision, venv and origin probe (`quiz-terminal-evidence`, `quiz-origin-check`, `labs-quiz-evidence-*`). |
| `E1-2/scripts/verify.sh`, `E1-2/scripts/Dockerfile.verify` | Linked | Isolated Python suite runner (`labs-quiz-verify-container`; no live origin verification). |
| `E1-3/main.py`, `E1-3/data.json`, `E1-3/tests/**`, `E1-3/scripts/verify.sh`, `E1-3/verify/Dockerfile` | Linked | Manual and JSON matrix inference, timing and standalone verification (`npu-*`, `labs-npu-*`). |

Brace groups in paths denote the explicit alternatives shown, not catch-all project globs. There is no tracked vendored implementation in the classification. Third-party dependencies are external to the tracked coursework tree; authored adapters, Dockerfiles and dependency selection inputs remain in it.

## Public entry point pass

Each project exposes `demo` and `check` through `workflow.just`; extra public recipes and executable surfaces are recorded below. For configuration and data, the tracked path table is the file ledger. `verify.sh` in a lab is an entry point separate from its application and from the workflow recipe; a guest `vm` mode is not a claim that verification was run.

| Project | Commands, screens and deployment entry points | Contract and open scope |
| --- | --- | --- |
| B1-1 | Static index and section links; mobile menu, theme, public GitHub feed and language filter, retry, contact validation and back-to-top; native preview, Compose web/preview, `verify.sh` Docker/VM/all, npm static and browser checks, standalone Pages workflow | `portfolio-*`, `labs-portfolio-*`; L01. Snapshot refresh is explicit under `UPDATE_SNAPSHOTS=1` in Docker mode. |
| B1-2 | `/`, `/workshops`, `/workshops/new`, `/workshops/:id`, `/workshops/:id/edit`, `/about` and unknown route; seed and auth recovery; `preview`/`stop-preview`, Vite dev/build/preview, browser/unit tests, `verify.sh`, `verify-native.mjs [--demo]`, Firebase `build`/`version`/`login`/`logout`/`plan`/`apply` | `workshops-*`, `labs-workshop-*`, `labs-firebase-*`; L02 distinguishes signed-in access from ownership. |
| B2-1 | `python -m budget_app` and `ledger` recipe: `add`, `list`, `search`, `summary`, `budget set`, `category list/add/remove`, `update`, `delete`, `import`, `export`; ledger Compose service, Docker and VM verifier | `budget-*`, `labs-budget-*`; L03. |
| B2-2 | `slug`, `compactWhitespace`, `initials`; synthetic Git check/recovery; Docker and guest verification | `text-*`, `labs-text-git-*`; not evidence of human collaboration. |
| B3-1 | Access-bootstrap and deployment Terraform roots; generated web page and `/health`; `terraform-local.sh init/check`, `diagram`, `render-diagram.sh`, Docker/VM verifier | `azure-*`, `labs-azure-*`; L04 and L12. |
| B3-2 | Draft CLI `commit`/`pr`, fixture/API backends, network and context flags; review and test container entry points and guest check | `git-draft-*`, `labs-draft-*`; L05. |
| B4-1 | `monitor.sh`, `report.sh`, `verify.sh` automatic/private versus explicit synthetic routing, `verify-private.sh`, isolated verifier images | `monitor-*`, `labs-monitor-*`, `labs-observation-*`; L06. |
| B4-2 | `monitor.sh`, `supervise.sh`, `check-private-result.sh`, `verify.sh`, `observe-private.sh`, paired fixture cases | `resources-*`, `labs-resources-*`, `labs-observation-*`; L06. |
| B5-1 | `repl`; `SET`, `GET`, `DEL`, `EXISTS`, `DBSIZE`, `KEYS`, `CONFIG SET maxmemory`, `INFO memory`, `EXPIRE`, `TTL`, `exit`/`quit`/EOF; verifier | `redis-*`, `labs-redis-*`, `labs-simulator-delivery`. |
| B5-2 | `repl`; `init`, `branch`, `switch`, `commit`, `merge`, `log` with sort, `path`, `ancestors`, `search` with author option, `exit`/`quit`/EOF; verifier | `mini-git-*`, `labs-minigit-*`, `labs-simulator-delivery`. |
| B6-1 | SQLite schema, seed and query files; report render/check; Docker and guest verification | `sql-library-*`, `labs-sql-*`; L07 for destructive reset versus migration. |
| B6-2 | Home, showcase, book list/search/new/detail/edit/delete confirmation; create/update/delete POSTs, static assets, `browser` recipe, ASGI/Compose/verifier; framework docs and OpenAPI | `catalog-*`, `labs-catalog-*`, `labs-library-delivery`; generated framework routes are review questions, not product API promises (L07). |
| B6-3 | Login/logout, protected home/showcase, catalog/detail/edit/new/delete, borrow/return and loan filters; static assets, ASGI/Compose, `browser` recipe, verifier; framework routes and `__vm-proof` | `lending-*`, `labs-lending-*`, `labs-library-delivery`; release, expiry and proof exposure in L08. |
| E1-1 | `lab.bash` up/run/shell/status/down/reset, six step scripts, two loopback ports, browser baseline update, standalone verifier and CI workflow | `lab-*`, `labs-workstation-*`; workstation is privileged, not a production deployment. |
| E1-2 | Root and package entry points; play/add/list/best/exit; `run`, venv setup, Docker verifier, evidence capture/SVG/PNG/metadata and submit check, public-origin read, guarded Git collaboration/tag writes | `quiz-*`, `labs-quiz-*`; L09 and L10. |
| E1-3 | `run`, `analyze`, `test`, menu/manual and JSON inference, performance report, Docker verifier | `npu-*`, `labs-npu-*`; L11. |

## Coverage reproduction

Run from the repository root. Set `LABS_PATHS=1` to print all classified paths before the totals. The check applies this matrix to the committed source baseline rather than to the current index.

Baseline result: **669 tracked paths**, of which **565** are source, configuration or test/evidence inputs after exclusions. **519** are linked to blocks, **46** are trivial support files, **104** are excluded and **0** are unmapped. A linked path can still contain behavior awaiting an owner decision.

```sh
python3 - <<'PY'
from collections import Counter
from fnmatch import fnmatchcase
from pathlib import Path
import os
import re
import subprocess

def alternatives(pattern):
    group = re.search(r"\{([^{}]+)\}", pattern)
    if group is None:
        return [pattern.split("/")]
    return [result for item in group[1].split(",")
            for result in alternatives(pattern[:group.start()] + item + pattern[group.end():])]

def match(parts, pattern):
    if not pattern:
        return not parts
    if pattern[0] == "**":
        return match(parts, pattern[1:]) or bool(parts) and match(parts[1:], pattern)
    return bool(parts) and fnmatchcase(parts[0], pattern[0]) and match(parts[1:], pattern[1:])

matrix = Path("spec/coverage-labs.md").read_text(encoding="utf-8").split("## Public entry point pass")[0]
anchors = {anchor for spec in Path("spec").glob("*.md")
           for anchor in re.findall(r"^<!-- akb-spec:v1:([a-z0-9-]+) -->$",
                                    spec.read_text(encoding="utf-8"), re.MULTILINE)}
rows = []
for line in matrix.splitlines():
    if line.startswith("| `"):
        paths, kind, why = (part.strip() for part in line.split("|")[1:4])
        patterns = [pat for glob in re.findall(r"`([^`]+)`", paths) for pat in alternatives(glob)]
        if kind == "Linked":
            links = re.findall(r"`([a-z][a-z0-9-]+\*?)`", why)
            assert links and all(
                any(anchor.startswith(link[:-1]) for anchor in anchors) if link.endswith("*")
                else link in anchors for link in links
            ), f"Missing anchor in: {why}"
        rows.append((patterns, kind, why))

tracked = subprocess.check_output([
    "git", "ls-tree", "-rz", "--name-only", "2099fdfbcba81ef53a2e04f8098efa62f0dd3c70",
    "--", "coursework/",
]).decode().split("\0")[:-1]
totals = Counter()
projects = Counter()
for path in tracked:
    _root, project, *parts = path.split("/")
    for patterns, kind, why in rows:
        if any(match([project, *parts], pattern) for pattern in patterns):
            totals[kind] += 1
            projects[project, kind] += 1
            if os.environ.get("LABS_PATHS") == "1":
                print(f"{path}: {kind}: {why}")
            break
    else:
        totals["Unmapped"] += 1
        print(f"UNMAPPED {path}")
for project in sorted({project for project, _kind in projects}):
    print(project, *(projects[project, key] for key in ("Linked", "Trivial", "Excluded")))
print(f"Tracked: {len(tracked)}; dispositions: {dict(totals)}")
assert totals["Unmapped"] == 0
PY
```

## Second-pass review

Walked the public commands, routes, defaults, side effects, failure paths, Docker/VM launchers, and fixture/test boundaries again from B1-1 through E1-3. Changes from that pass: mapped package export/ORM registration files as linked rather than trivial; excluded generated browser golden separately from its comparison code; separated private result proof from process sampling, composed search filtering from ledger order, loan POST responses from domain transitions, and evidence-chain orchestration from rendering. Recorded unresolved Firebase ownership, write/update races, partial ledger import, numeric failures, deployment assumptions, and evidence completeness outside approval blocks.

The follow-on pass replaced broad runtime/script groups with named source modules in the matrix. Added substantive links for browser request ownership, Firebase login and apply preflight, ledger field/output boundaries, Terraform/live-local verification, B4 private guest boundaries, simulator read/graph behavior, library history and seeding, and separate lab verifier success criteria. Ambiguous output, consent and race cases remain in L13-L18 instead of being inferred from a linked file.

Coverage is a tracked-path classification, not independent functionality or architecture approval. Tests were read as supporting evidence for cited boundaries, not executed to verify project runtimes. For contract choices and incomplete assertion/test coverage see [open owner questions](review-inventory-labs.md#open-owner-questions).
