#!/usr/bin/env python3
"""Exercise recovery for the disposable macOS image provisioners."""
import os
import plistlib
import pty
import select
import time
from pathlib import Path
import subprocess
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]


def executable(path, body):
    path.write_text('#!/bin/sh\n' + body + '\n')
    path.chmod(0o700)


class InstallerRecoveryTests(unittest.TestCase):
    @unittest.skipUnless(Path('/usr/libexec/PlistBuddy').is_file()
                         and (ROOT/'scripts/create-fusion-installer.sh').is_file(),
                         'requires the macOS host installer tooling')
    def test_fusion_installer_authorizes_before_reporting_writes(self):
        with tempfile.TemporaryDirectory() as directory:
            work = Path(directory)
            app = work/'Install macOS.app'
            installer = app/'Contents/Resources/createinstallmedia'
            installer.parent.mkdir(parents=True)
            executable(installer, 'echo "Installer ran"')
            output = work/'installer.iso'
            attachment = work/'attachment.plist'
            attachment.write_bytes(plistlib.dumps({'system-entities': [{'dev-entry': '/dev/disk99'}]}))
            executable(work/'uname', 'case "$1" in -s) echo Darwin ;; -m) echo x86_64 ;; esac')
            executable(work/'hdiutil', '''case "$1" in
  create) exit 0 ;;
  attach) cat "$ATTACHMENT" ;;
  detach) echo "Image detached" ;;
  convert) touch "$7.cdr" ;;
  *) exit 2 ;;
esac''')
            executable(work/'sudo', '''case "$1" in
  -v) echo "Authorization requested"; exit "$AUTH_STATUS" ;;
  -n) shift; exec "$@" ;;
  *) exit 2 ;;
esac''')
            env = dict(os.environ, PATH=str(work)+':/usr/bin:/bin:/usr/sbin',
                       ATTACHMENT=str(attachment), CODYSSEY_FUSION_HOST_AUTH='terminal')
            command = ['/bin/bash', str(ROOT/'scripts/create-fusion-installer.sh'), str(app), str(output)]
            for status in (1, 0):
                with self.subTest(authorization_status=status):
                    result = subprocess.run(command, env=dict(env, AUTH_STATUS=str(status)),
                                            stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
                                            text=True, timeout=10)
                    self.assertIn('Authorization requested', result.stdout)
                    self.assertEqual(result.returncode, status, result.stdout)
                    self.assertIn('Image detached', result.stdout)
                    self.assertEqual(list(work.glob('.fusion-installer.*')), [])
                    self.assertEqual(output.exists(), status == 0)
                    if status:
                        self.assertNotIn('Writing the installer volume', result.stdout)
                        self.assertNotIn('Installer ran', result.stdout)
                    else:
                        self.assertLess(result.stdout.index('Authorization requested'),
                                        result.stdout.index('Writing the installer volume'))
                        self.assertIn('Installer ran', result.stdout)

    def test_iterm2_failure_then_retry_and_existing_app_preservation(self):
        for failure in ('download', 'checksum', 'extract', 'copy'):
            with self.subTest(failure=failure), tempfile.TemporaryDirectory() as directory:
                work = Path(directory)
                home, tools = work/'home', work/'bin'
                home.mkdir()
                tools.mkdir()
                executable(tools/'uname', 'echo Darwin')
                executable(tools/'curl', '''[ "$FAILURE" != download ] || exit 22
while [ "$#" -gt 0 ]; do
  if [ "$1" = -o ]; then echo zip > "$2"; exit 0; fi
  shift
done
exit 1''')
                executable(tools/'shasum', '''if [ "$FAILURE" = checksum ]; then echo invalid; else
  echo '549eb2b21464d7f4606165e51c36a6b1a252ac9a79958228a240152412759da2  file'
fi''')
                executable(tools/'plistbuddy', '''case "$2" in
  *Identifier) echo com.googlecode.iterm2 ;;
  *VersionString) echo 3.7.7 ;;
  *) exit 1 ;;
esac''')
                executable(tools/'ditto', '''if [ "$1" = -x ]; then
  mkdir -p "$4/iTerm.app/Contents/MacOS"
  echo iterm2 > "$4/iTerm.app/Contents/MacOS/iTerm2"
  chmod 700 "$4/iTerm.app/Contents/MacOS/iTerm2"
  [ "$FAILURE" != extract ] || exit 28
else
  cp -R "$1" "$2"
  [ "$FAILURE" != copy ] || exit 29
fi''')
                env = dict(os.environ, HOME=str(home), PATH=str(tools)+':/usr/bin:/bin',
                           FAILURE=failure, PLISTBUDDY_BIN=str(tools/'plistbuddy'),
                           CODYSSEY_APPLICATIONS_DIR=str(work/'Applications'))
                command = ['/bin/bash', str(ROOT/'scripts/install-iterm2.sh')]
                result = subprocess.run(command, env=env, capture_output=True, text=True)
                self.assertNotEqual(result.returncode, 0, result.stdout)
                target = home/'Applications/iTerm.app'
                self.assertFalse(target.exists())
                self.assertEqual(list(home.glob('Applications/.codyssey-iterm2.*')), [])
                env['FAILURE'] = ''
                result = subprocess.run(command, env=env, capture_output=True, text=True)
                self.assertEqual(result.returncode, 0, result.stderr)
                binary = target/'Contents/MacOS/iTerm2'
                before = binary.read_bytes()
                env['FAILURE'] = 'download'
                again = subprocess.run(command, env=env, capture_output=True, text=True)
                self.assertEqual(again.returncode, 0, again.stderr)
                self.assertEqual(binary.read_bytes(), before)

if __name__ == '__main__':
    unittest.main()
