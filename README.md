# Codyssey AI All-in-One

[코디세이 AI 올인원](https://codyssey.kr/) 과정 관련 공개 가능한 모든 코드를 다룹니다.

매번 초기화되는 교육장 PC는 터미널에서 [아래 스크립트 실행](environment/codyssey-init/README.md)으로 빠르게 개발환경으로 설정할 수 있습니다. 많은 사용&피드백 부탁드립니다.

```sh
curl -fsSL bit.ly/cody-init | sh
```

<!-- This section alone is intentionally in Korean -->

[Environment setup documentation](environment/codyssey-init/README.md).

## Local development tools

From a fresh clone, use [mise](https://mise.jdx.dev/) to set up and run a
course by name. No system Just is needed. Review `mise.toml` before trusting it.

```sh
mise trust mise.toml
mise run course:setup B2-1
mise run course B2-1 run demo
mise run course B2-1 test
```

Run `mise tasks` to discover the root entry points. See [Coursework development](docs/COURSEWORK_DEVELOPMENT.md)
for course-local commands, optional repository tools, and the Docker-only launcher.
From the root, `mise exec -- just submit B2-1` prepares a standalone submission
locally; it does not push.

See the [directory map](DIRECTORY.md) for the tracked project roots and their
subdirectories. Repository CI checks this map and uses pinned Ruff, Biome and
ShellCheck, plus Zsh syntax checks. New findings fail CI; when a legacy finding
is removed, remove its matching entry from `scripts/quality/baseline.json` too.
Docker, QEMU, and dependency audit jobs report separately.
