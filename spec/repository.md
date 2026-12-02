<!-- akb-spec:format:v1 -->

# Repository tooling

[Review inventory](review-inventory.md)

<!-- akb-spec:v1:repo-bootstrap-entry -->
The root `init.sh` must use the sibling environment installer when run from a complete checkout. Without that installer, it must finish downloading the public installer to a temporary file before running it, clean up the file, and propagate the installer's status.
<!-- /akb-spec:v1:repo-bootstrap-entry -->

<!-- akb-spec:v1:repo-integrity -->
The repository integrity scanner must reject a missing or nonregular root `init.sh`, other root source entry points, missing or outside-repository local Markdown file targets, and Dockerfile projects in `coursework` or `environment` without a regular `.dockerignore`.
<!-- /akb-spec:v1:repo-integrity -->

<!-- akb-spec:v1:repo-coursework-materialize -->
`coursework.sh materialize COURSE` must generate a course-specific toolchain and developer workflow without replacing tracked paths, symbolic links, or preexisting files not marked as generated.
<!-- /akb-spec:v1:repo-coursework-materialize -->

<!-- akb-spec:v1:repo-coursework-context -->
The generated coursework development build context must start from an allowlist of tracked course paths and the generated recipe inputs. An untracked project file outside those generated inputs must not be included.
<!-- /akb-spec:v1:repo-coursework-context -->

<!-- akb-spec:v1:repo-submission-prepare -->
The coursework publisher must prepare a standalone-root submission from the selected local committed revision, excluding dirty and untracked source changes. Preparation must leave the source checkout unchanged.
<!-- /akb-spec:v1:repo-submission-prepare -->

<!-- akb-spec:v1:repo-submission-consent -->
The coursework publisher must not change the destination in `--prepare` mode, without a terminal, or without an affirmative confirmation. The confirmed action replaces the selected destination branch with the generated submission commit by force-push.
<!-- /akb-spec:v1:repo-submission-consent -->

<!-- akb-spec:v1:repo-pages-package -->
The Pages packager must require a fresh output directory. It must stage an index and only B1-1 runtime files, optionally adding B1-2 built HTML and regular JavaScript and CSS assets. It must reject unexpected B1-2 asset types rather than publish them.
<!-- /akb-spec:v1:repo-pages-package -->

<!-- akb-spec:v1:repo-pages-prefix -->
The staged Pages site must allow visitors at a repository-prefixed root to open the B1 sites included in the artifact, including their local styles and scripts. The B1-2 Pages frontend must support hash-based navigation under that prefix.
<!-- /akb-spec:v1:repo-pages-prefix -->

<!-- akb-spec:v1:repo-skills-install -->
The pstack installer must copy only the selected skills and license into the owned destinations, preserve unrelated installed skills, and reject invalid selected skill declarations or symbolic links in the trees it owns.
<!-- /akb-spec:v1:repo-skills-install -->

<!-- akb-spec:v1:repo-skills-recovery -->
The pstack installer must serialize replacements. A failed replacement must restore prior owned content; if restoration itself fails, recovery assets and the lock must remain for intervention.
<!-- /akb-spec:v1:repo-skills-recovery -->

<!-- akb-spec:v1:repo-docker-privacy -->
Active coursework and environment Docker build contexts must exclude local environment files, private inputs, Git metadata, and nested credential files exercised by the context privacy probes, while retaining the runtime and verification inputs those probes require.
<!-- /akb-spec:v1:repo-docker-privacy -->

<!-- akb-spec:v1:repo-verifier-lifecycle -->
The B1-2, B4-1, B4-2, B5-1, B6-2, and B6-3 Docker verification wrappers must reject extra arguments before running checks, preserve interrupt and termination exit statuses, and clean up the resources owned by the run.
<!-- /akb-spec:v1:repo-verifier-lifecycle -->
