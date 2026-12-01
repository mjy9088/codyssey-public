#!/usr/bin/env python3
"""Verify preinstalled VM application bundles without launching them."""
import os
import importlib.util
import plistlib
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]


class InstalledAppTests(unittest.TestCase):
    def fixture(self, work):
        spec = importlib.util.spec_from_file_location('image_check', ROOT / 'scripts/check-preinstalled-apps.py')
        module = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(module)
        home = work / 'home'
        apps = home / 'Applications'
        for path, identifier, version in (
            (apps / 'OrbStack.app', 'dev.kdrag0n.MacVirt', '2.2.4'),
            (apps / 'iTerm.app', 'com.googlecode.iterm2', '3.7.7'),
            (apps / 'Google Chrome.app', 'com.google.Chrome', '155.0'),
            (home / 'Library/Input Methods/Gureum.app', 'org.youknowone.inputmethod.Gureum', '1.13.2'),
        ):
            (path / 'Contents').mkdir(parents=True)
            (path / 'Contents/Info.plist').write_bytes(plistlib.dumps({'CFBundleIdentifier': identifier, 'CFBundleShortVersionString': version}))
        gureum = home / 'Library/Input Methods/Gureum.app/Contents'
        info = plistlib.loads((gureum / 'Info.plist').read_bytes())
        (gureum / 'Info.plist').write_bytes(plistlib.dumps(info | {'CFBundleExecutable': 'Gureum'}))
        (gureum / 'MacOS').mkdir()
        (gureum / 'MacOS/Gureum').touch(mode=0o700)
        for name in ('bin/orb', 'xbin/docker', 'xbin/docker-compose', 'xbin/docker-buildx'):
            path = apps / 'OrbStack.app/Contents/MacOS' / name
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text('#!/bin/sh\nexit 0\n')
            path.chmod(0o700)
        system = work / 'System/Applications'
        (system / 'Utilities/Terminal.app').mkdir(parents=True)
        return module, home, work / 'Applications', work / 'Library/Input Methods', system

    def test_user_local_apps_and_bundled_plugins_are_recognized(self):
        with tempfile.TemporaryDirectory() as directory:
            module, *arguments = self.fixture(Path(directory))
            self.assertEqual([path.name for path in module.inspect(*arguments)], ['docker', 'docker-compose', 'docker-buildx'])

    def test_missing_plugin_rejected_before_running_any_app(self):
        with tempfile.TemporaryDirectory() as directory:
            module, *arguments = self.fixture(Path(directory))
            (arguments[0] / 'Applications/OrbStack.app/Contents/MacOS/xbin/docker-compose').unlink()
            with self.assertRaisesRegex(RuntimeError, 'not executable'):
                module.inspect(*arguments)

    def test_unexpected_bundle_identity_is_rejected(self):
        with tempfile.TemporaryDirectory() as directory:
            module, *arguments = self.fixture(Path(directory))
            info = arguments[0] / 'Applications/OrbStack.app/Contents/Info.plist'
            info.write_bytes(plistlib.dumps({'CFBundleIdentifier': 'synthetic.other-app'}))
            with self.assertRaisesRegex(RuntimeError, 'identity'):
                module.inspect(*arguments)

    def test_existing_gureum_version_can_vary(self):
        with tempfile.TemporaryDirectory() as directory:
            module, *arguments = self.fixture(Path(directory))
            info = arguments[0] / 'Library/Input Methods/Gureum.app/Contents/Info.plist'
            metadata = plistlib.loads(info.read_bytes())
            info.write_bytes(plistlib.dumps(metadata | {'CFBundleShortVersionString': '9.0'}))
            self.assertEqual(len(module.inspect(*arguments)), 3)

    @unittest.skipUnless(sys.platform == 'darwin', 'uses the macOS plist utility')
    def test_installer_reuses_existing_gureum_at_another_version(self):
        with tempfile.TemporaryDirectory() as directory:
            _, home, *_ = self.fixture(Path(directory))
            app = home / 'Library/Input Methods/Gureum.app'
            plist = app / 'Contents/Info.plist'
            metadata = plistlib.loads(plist.read_bytes())
            plist.write_bytes(plistlib.dumps(metadata | {'CFBundleShortVersionString': '9.0'}))
            result = subprocess.run(
                ['/bin/bash', str(ROOT / 'scripts/install-gureum.sh')],
                env=os.environ | {'HOME': str(home)}, capture_output=True, text=True, timeout=5,
            )
            self.assertEqual(result.returncode, 0, result.stderr)
            self.assertEqual(result.stdout.strip(), str(app))

    def test_missing_gureum_executable_is_rejected(self):
        with tempfile.TemporaryDirectory() as directory:
            module, *arguments = self.fixture(Path(directory))
            (arguments[0] / 'Library/Input Methods/Gureum.app/Contents/MacOS/Gureum').unlink()
            with self.assertRaisesRegex(RuntimeError, 'Gureum executable'):
                module.inspect(*arguments)


if __name__ == '__main__':
    unittest.main()
