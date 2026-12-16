# Coursework development

Use [mise](https://mise.jdx.dev/) (2026.11.4 or newer) from a fresh clone; no
system Just is needed. Review the checked-in mise configuration before trusting it.
From the monorepo root, select a course by name:

```sh
mise trust mise.toml
mise tasks
mise run course:setup B2-1                 # pinned tools and locked dependencies
mise run course B2-1                       # discover recipes and targets
mise run course B2-1 run demo
mise run course B2-1 test
```

The named tasks also work from a course or its subdirectories. The name, not
the caller's directory, selects the course. Pass recipe and app arguments as
separate arguments (for example `mise run course B2-1 run cli --help`).

From a course directory, `mise install` and `mise exec -- just bootstrap`
perform the same setup; `mise exec -- just` discovers its recipes and
`mise exec -- just run demo` runs the demo. With mise shell activation, use
`just` directly. The wrapper selects the enclosing course even from a
subdirectory. Neither route generates tooling files in the checkout.

Standalone submissions already have a plain `justfile`. From the submission
root, review the configuration, then use `mise trust mise.toml`,
`mise run setup`, and `mise exec -- just test`.

The root `mise install` installs only Just. For the optional repository-wide
tools (Node.js, pnpm, Python, uv and ShellCheck), use `mise -E repo install`
at the monorepo root after reviewing `mise.repo.toml`.

- `just bootstrap` installs locked local dependencies after mise installs the runtimes.
- `just run [target]` runs an app or learning scenario in the foreground. Run `just`
  to see the course's targets. The first target is the default (the demo when it is
  the only target). `just run all` runs them in order, waiting for each to exit and
  stopping at the first failure. Pass application arguments to a single target,
  for example `just run cli --help`.
- `just start [target]`, `just stop [target]`, and `just restart [target]` manage only
  their own background Compose groups. `stop` defaults to `all`; `start` and
  `restart` default to `auto`. `start auto` restores the targets saved by the last
  `stop all` once, or restores the current recorded intent. With no history, it
  starts nothing; use `start demo` or `start all` first. An explicit lifecycle
  command replaces a pending restore. `restart auto` checks which groups are
  running now and recreates only those. Foreground runs and tests don't write
  history. `stop` and `restart` discard those groups' demo data.
- `just shell [environment] [profile]` opens a shell without running verification.
  `just test [environment] [profile]` runs checks without leaving a shell running.
  Both default to `local`; choose `docker` or `vm` explicitly for isolation or
  when the lab requires Linux tools unavailable on the host. Shell profiles select
  a working environment; test profiles select what is verified. The isolated
  workflows do not start private targets or deploy real cloud resources.

## Host requirements

- Git, POSIX shell tools, and mise. Package setup downloads the pinned toolchain
  and locked dependencies from the public registries. B3-1 also initializes
  both AzureRM roots with `-backend=false` and read-only dependency locks.
- B1-1, B1-2, B6-2, B6-3: coursework setup downloads Chromium. The host
  needs Playwright's platform libraries and fonts. On Debian/Ubuntu, run
  `mise exec -- just _browser-deps` if these libraries are absent. The B1-1
  image comparisons retain their existing baselines; use pinned Docker/VM
  verification for the reference font and rendering environment.
- B4-1 and B4-2: Linux with `/proc` and the native kernel utilities used by each
  lab. B4-1 needs Bash, GNU awk and coreutils, iproute2 (`ss`), procps, and
  netcat-openbsd; B4-2 needs procps and a C11 compiler with pthread headers. The
  dev image includes these. Use isolated verification if existing processes,
  the firewall, or open ports would affect the lab.
- B6-1's mise-pinned SQLite binary uses conda-forge and requires glibc on Linux.
  Use the Docker shell on musl-based hosts such as Alpine.
- E1-1: Bash and GNU coreutils (including `stat`) for the native demo and
  checks. The full lab additionally needs a Docker host that supports privileged
  Docker-in-Docker and local bind mounts, and Compose v2.24.4 or newer. The
  development shell is unprivileged and only runs the native workflows.

## Isolated development shells

```sh
just shell docker
just shell vm
```

Without host mise or Just, use the Docker launcher directly:

```sh
sh scripts/coursework.sh shell B2-1 -- just run demo
```

In a standalone submission, use `sh .coursework-dev/shell.sh` instead.

Both shells build from a project-scoped snapshot, with dependencies installed
inside it. Rebuild after editing. No bind mount, host Docker socket, or automatic
credential forwarding. For a foreground web example, use the explicit `--web`
option on the Docker shell launcher to map port 8000 to the daemon host's
loopback. `shell vm` opens an interactive serial console in a disconnected Linux
QEMU guest. Docker and VM test commands run from the host, not from inside a
shell. Courses without a packaged VM verifier run their local suite in the guest.

| Course | `just run demo` | Other targets or groups |
| --- | --- | --- |
| B1-1 | Portfolio UI on port 8000 | `start demo` uses Compose (default port 8080) |
| B1-2 | Foreground Compose planner plus emulators | `start demo` detaches the same preview (port 8088) |
| B2-1 | Ledger CRUD, search, budgets and CSV | `run cli` (default), accepts ledger arguments |
| B2-2 | Synthetic Git conflicts, amend, reset, revert and stash | |
| B3-1 | Static health page on port 8000 | `azure` is the default profile; `test docker aws` and `shell docker aws` select the AWS Emulator |
| B3-2 | Commit and PR drafts from a synthetic repository | |
| B4-1 | Monitoring, warnings and rotation on Linux | `test vm` exercises synthetic Linux controls |
| B4-2 | Bounded memory, CPU and thread scenarios on Linux | `test vm` exercises synthetic Linux controls |
| B5-1 | Key lookup, expiry and LRU eviction | `run repl` (default) |
| B5-2 | Branch/merge, ordering, search and graph traversal | `run repl` (default) |
| B6-1 | All 17 SQLite queries against a disposable database | |
| B6-2 | Catalog CRUD on port 8000 | `start demo` |
| B6-3 | Authentication, catalog, lending and returns on port 8000 | `start demo` |
| B7-1 | Study Desk on port 8000 | Start a [local model or configure a hosted provider](../coursework/B7-1/README.md) before sending a question. |
| E1-1 | File operations and permissions in a temporary directory | `test docker` runs the full DinD lab |
| E1-2 | Add, list, play and reload a quiz score in a temporary directory | `run cli` (default) retains state |
| E1-3 | 3×3 MAC classification in manual mode | `run cli` (default), `run analyze` |

B1-2 `test local` also runs the owner-isolation probe. The checked-in shared-demo
policy permits cross-user access, so the probe reports that limitation as a
nonzero result. The preview does not claim owner isolation.

## Editing workflow files

Edit `coursework-tools/recipes.just` for shared recipes, `coursework/COURSE/workflow.just`
for course-specific recipes, and the course's `.mise.toml` for runtime overrides.
The first entry in `run_targets` is the foreground default; `server_targets` lists
the independently managed background groups. `default_profile` selects the standard
shell and test workflow. A course can handle additional profiles in
`scripts/workflow-environment.sh`, which receives the operation, environment, and profile.
The wrapper imports the shared and course-specific recipes. Submission preparation
copies a common Just entrypoint with equivalent imports, plus its supporting files,
from the selected Git revision. A monorepo Docker dev shell uses tracked current files
and the same build inputs in a temporary directory with sensitive-path exclusions.
Do not stage credentials or private inputs, even temporarily.
See [Submission workflow](SUBMISSION_WORKFLOW.md) for preparation and transfer.

## Verification evidence

Use the `Repository checks` workflow on the exact candidate commit and tree.
Its coursework steps exercise the named and course-local commands, local-only
submission, context isolation, B2-1 offline QEMU, and B3-1 Azure and AWS profiles.
Keep command, environment and version details, exit status, and logs as review
evidence outside the tracked tree. Record the B2-1 guest boot/completion markers
and the B3-1 AWS API cleanup marker after both success and nonzero shell exit.

If Native Git has no registered workflow or evidence policy, local runs remain
diagnostics, not required CI evidence. An authorized operator must register the
approved workflow and policy, run the checks for the exact candidate OID and tree,
and retain the actual job logs and artifact IDs under that policy. Do not relax
required checks or attach results from a different commit.
