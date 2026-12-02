import contextlib
import io
import json
import tempfile
import unittest
from pathlib import Path, PurePosixPath
from unittest.mock import patch

from scripts.quality import gate


class DirectoryTest(unittest.TestCase):
    def test_new_project_and_directory_require_index_entries(self):
        files = [
            PurePosixPath("DIRECTORY.md"),
            PurePosixPath("coursework/B7-1/workflow.just"),
            PurePosixPath("coursework/B7-1/src/main.py"),
            PurePosixPath("coursework/B7-1/.github/workflows/verify.yml"),
        ]
        index = (
            "| [.](.) | [coursework](coursework) |\n"
            "| [coursework-tools](coursework-tools) | None |\n"
            "| [environment/codyssey-init](environment/codyssey-init) | None |\n"
        )
        with tempfile.TemporaryDirectory() as temporary, patch.object(gate, "ROOT", Path(temporary)):
            document = gate.ROOT / "DIRECTORY.md"
            document.write_text(index, encoding="utf-8")
            with self.assertRaisesRegex(ValueError, "coursework/B7-1"):
                gate.check_directory(files)
            document.write_text(
                index + "| [coursework/B7-1](coursework/B7-1) | [src](coursework/B7-1/src) |\n",
                encoding="utf-8",
            )
            gate.check_directory(files)
            with self.assertRaisesRegex(ValueError, "tests"):
                gate.check_directory(files + [PurePosixPath("coursework/B7-1/tests/test_main.py")])


class BaselineTest(unittest.TestCase):
    def test_existing_warning_can_move_but_not_multiply_or_change(self):
        with tempfile.TemporaryDirectory() as temporary, patch.object(gate, "ROOT", Path(temporary)):
            source = gate.ROOT / "example.sh"
            source.write_text("unused=1\n", encoding="utf-8")
            legacy = ("example.sh", 1, "SC2034", "unused appears unused")
            baseline = gate.ROOT / gate.BASELINE
            baseline.parent.mkdir(parents=True)
            baseline.write_text(json.dumps([[*gate.fingerprint(*legacy), 1]]), encoding="utf-8")
            source.write_text("#!/bin/sh\nunused=1\nunused=1\nunused=2\n", encoding="utf-8")
            moved = (legacy[0], 2, *legacy[2:])
            duplicate = (legacy[0], 3, *legacy[2:])
            changed = (legacy[0], 4, *legacy[2:])
            with contextlib.redirect_stderr(io.StringIO()) as stderr:
                self.assertTrue(gate.check_baseline([moved]))
                self.assertFalse(gate.check_baseline([moved, duplicate]))
                self.assertFalse(gate.check_baseline([changed]))
                self.assertFalse(gate.check_baseline([]))
            self.assertIn("example.sh:3: SC2034", stderr.getvalue())
            self.assertIn("example.sh:4: SC2034", stderr.getvalue())
            self.assertIn("Stale baseline entry", stderr.getvalue())
