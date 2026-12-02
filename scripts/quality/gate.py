"""Supplement standalone project checks with tracked-file repository rules."""

from __future__ import annotations

import argparse
import hashlib
import json
import re
import subprocess
import sys
from collections import Counter
from pathlib import Path, PurePosixPath
from time import monotonic

ROOT = Path(__file__).resolve().parents[2]
CONFIG = Path("scripts/quality")
BASELINE = CONFIG / "baseline.json"
PY_RULES = (
    "F,ASYNC,E722,PLE,TRY002,TRY201,B006,B012,B014,B015,B017,B018,B019,B023,"
    "B025,B029,B030,B032,B033,B034,B035,B039,B904"
)
JS_SUFFIXES = {".js", ".jsx", ".cjs", ".mjs", ".ts", ".tsx", ".cts", ".mts"}
Finding = tuple[str, int, str, str]
Fingerprint = tuple[str, str, str]
SHELL = re.compile(rb"^#!\s*(?:\S*/)?(?:env\s+)?(bash|sh|busybox|zsh)(?:\s|$)")
ROW = re.compile(r"\| \[([^\]]+)\]\(([^)]+)\) \| ([^|]+?) \|")
LINK = re.compile(r"\[([^\]]+)\]\(([^)]+)\)")


def run(*args: str, statuses: tuple[int, ...] = (0,)) -> bytes:
    result = subprocess.run(args, cwd=ROOT, capture_output=True, check=False)
    if result.returncode not in statuses:
        detail = (result.stderr or result.stdout).decode(errors="replace").strip()
        raise RuntimeError(f"{args[0]} exited {result.returncode}: {detail}")
    return result.stdout


def tracked_files() -> list[PurePosixPath]:
    names = run("git", "ls-files", "-z").decode().split("\0")
    return sorted({PurePosixPath(name) for name in names if name})


def directory_map(files: list[PurePosixPath]) -> dict[str, list[tuple[str, str]]]:
    projects = {PurePosixPath("."), PurePosixPath("coursework-tools"), PurePosixPath("environment/codyssey-init")}
    projects.update(
        file.parent for file in files
        if len(file.parts) == 3 and file.parts[0] == "coursework" and file.name == "workflow.just"
    )
    result = {}
    for project in sorted(projects):
        children = {
            relative.parts[0]
            for file in files if file.is_relative_to(project)
            if len((relative := file.relative_to(project)).parts) > 1
            and not relative.parts[0].startswith(".")
        }
        result[project.as_posix()] = [(child, (project / child).as_posix()) for child in sorted(children)]
    return result


def check_directory(files: list[PurePosixPath]) -> None:
    expected = directory_map(files)
    observed = {}
    for line in (ROOT / "DIRECTORY.md").read_text(encoding="utf-8").splitlines():
        if not line.startswith("| ["):
            continue
        match = ROW.fullmatch(line)
        if not match:
            raise ValueError(f"Malformed directory row: {line}")
        label, target, children = match.groups()
        if label in observed or target != label:
            raise ValueError(f"Duplicate or incorrect project link: {line}")
        links = LINK.findall(children)
        if children != (", ".join(f"[{name}]({path})" for name, path in links) or "None"):
            raise ValueError(f"Malformed directory links: {line}")
        observed[label] = links
    for name in sorted(expected.keys() | observed.keys()):
        if expected.get(name) != observed.get(name):
            raise ValueError(f"DIRECTORY.md: {name}: expected {expected.get(name)}, got {observed.get(name)}")
    print(f"DIRECTORY.md: {len(expected)} roots", file=sys.stderr)


def lint(files: list[PurePosixPath]) -> list[Finding]:
    requested = {file.as_posix() for file in files}
    python = [file.as_posix() for file in files if file.suffix == ".py"]
    javascript = [file.as_posix() for file in files if file.suffix in JS_SUFFIXES]
    shell: dict[bytes, list[str]] = {b"sh": [], b"bash": [], b"busybox": [], b"zsh": []}
    for file in files:
        path = ROOT / file
        if path.resolve() != path or not path.is_file():
            raise RuntimeError(f"Tracked input is not a regular file: {file}")
        with path.open("rb") as handle:
            match = SHELL.match(handle.readline(128))
        if match:
            shell[match[1]].append(file.as_posix())
        elif file.suffix in {".sh", ".bash", ".zsh"}:
            shell[file.suffix[1:].encode()].append(file.as_posix())

    violations = []
    if python:
        for item in json.loads(run(
            "ruff", "check", "--isolated", "--no-cache", "--ignore-noqa", "--select", PY_RULES,
            "--output-format", "json", "--", *python, statuses=(0, 1),
        )):
            path = Path(item["filename"]).relative_to(ROOT).as_posix()
            violations.append((path, item["location"]["row"], item["code"], item["message"]))

    if javascript:
        result = json.loads(run(
            "biome", "lint", f"--config-path={CONFIG / 'biome.json'}", "--max-diagnostics=none",
            "--reporter=json", "--", *javascript, statuses=(0, 1),
        ))
        summary = result["summary"]
        if summary["unchanged"] != len(javascript) or summary["diagnosticsNotPrinted"]:
            raise RuntimeError(f"Biome did not report all {len(javascript)} requested files")
        for item in result["diagnostics"]:
            code = item["category"]
            if not code.startswith("lint/"):
                raise RuntimeError(f"Biome {code}: {item['message']}")
            location = item["location"]
            violations.append((location["path"], location["start"]["line"], code, item["message"]))

    for dialect in (b"bash", b"sh", b"busybox"):
        paths = shell[dialect]
        if not paths:
            continue
        for item in json.loads(run(
            "shellcheck", "--norc", f"--shell={dialect.decode()}", "--severity=warning",
            "--format=json", "--", *paths, statuses=(0, 1),
        )):
            if item["level"] == "error":
                raise RuntimeError(f"{item['file']}:{item['line']}: SC{item['code']} {item['message']}")
            violations.append((item["file"], item["line"], f"SC{item['code']}", item["message"]))
    for path in shell[b"zsh"]:
        run("zsh", "-n", "--", path)
    if any(path not in requested for path, *_ in violations):
        raise RuntimeError("Linter reported a file outside the tracked input")
    counts = ", ".join(f"{key.decode()} {len(paths)}" for key, paths in shell.items())
    print(f"Lint inputs: Python {len(python)}, JavaScript/TypeScript {len(javascript)}, {counts}", file=sys.stderr)
    return sorted(violations)


def fingerprint(path: str, line: int, code: str, message: str) -> Fingerprint:
    source = (ROOT / path).read_text(encoding="utf-8").splitlines()[line - 1].strip()
    digest = hashlib.sha256(f"{message}\0{source}".encode()).hexdigest()[:16]
    return path, code, digest


def check_baseline(violations: list[Finding], *, print_baseline: bool = False) -> bool:
    found: Counter[Fingerprint] = Counter()
    if print_baseline:
        found.update(fingerprint(*item) for item in violations)
        rows = [json.dumps([*key, count]) for key, count in sorted(found.items())]
        print("[\n  " + ",\n  ".join(rows) + "\n]" if rows else "[]")
        return True
    allowed = {}
    for path, code, digest, count in json.loads((ROOT / BASELINE).read_text(encoding="utf-8")):
        key = (path, code, digest)
        if key in allowed or type(count) is not int or count < 1:
            raise ValueError(f"Invalid baseline entry: {key}")
        allowed[key] = count
    failed = False
    for item in violations:
        path, line, code, message = item
        key = fingerprint(*item)
        found[key] += 1
        if found[key] > allowed.get(key, 0):
            print(f"{path}:{line}: {code} {message}", file=sys.stderr)
            failed = True
    for key, count in sorted((Counter(allowed) - found).items()):
        print(f"Stale baseline entry ({count}): {' '.join(key)}", file=sys.stderr)
        failed = True
    print(f"Legacy lint baseline: {sum(allowed.values())} findings in {len(allowed)} entries", file=sys.stderr)
    return not failed


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--print-baseline", action="store_true", help="print candidate; never write it")
    args = parser.parse_args()
    start = monotonic()
    try:
        files = tracked_files()
        check_directory(files)
        return 0 if check_baseline(lint(files), print_baseline=args.print_baseline) else 1
    except (OSError, ValueError, RuntimeError, KeyError, IndexError) as error:
        print(f"Quality gate: {error}", file=sys.stderr)
        return 1
    finally:
        print(f"Quality gate elapsed: {monotonic() - start:.2f}s", file=sys.stderr)


if __name__ == "__main__":
    raise SystemExit(main())
