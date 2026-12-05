import { spawnSync } from 'node:child_process';
import { accessSync, constants } from 'node:fs';
import { mkdir, mkdtemp } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';

const usage = 'Usage: sh init.sh [GITHUB-ID | github:OWNER/REPO[@REF]] [--profile PATH] [--list | --run ID ...] [--trust-profile]';
const [sdk, ...args] = process.argv.slice(2);
const swift = '/usr/bin/swift';
const inputScript = fileURLToPath(new URL('./enable-korean.swift', import.meta.url));

function preinstalledGureum() {
  for (const app of ['/Library/Input Methods/Gureum.app', join(homedir(), 'Library/Input Methods/Gureum.app')]) {
    try {
      accessSync(join(app, 'Contents/MacOS/Gureum'), constants.X_OK);
      return app;
    } catch (error) {
      if (!['ENOENT', 'ENOTDIR', 'EACCES'].includes(error.code)) throw error;
    }
  }
}

async function main() {
  const { values, positionals } = parseArgs({ args, allowPositionals: true, options: {
    profile: { type: 'string' }, list: { type: 'boolean' },
    run: { type: 'string', multiple: true }, 'trust-profile': { type: 'boolean' },
    help: { type: 'boolean', short: 'h' },
  } });
  if (values.help) { console.log(usage); return 0; }
  if (positionals.length > 1 || (positionals.length && values.profile !== undefined)) throw new Error(usage);

  const fromSdk = name => import(pathToFileURL(join(sdk, name)));
  const [{ apply, command, plan }, { builtinTasks }, { selectTasks }, { loadProfile }] = await Promise.all([
    fromSdk('lib/sdk.mjs'), fromSdk('lib/tasks.mjs'), fromSdk('lib/tui.mjs'), fromSdk('lib/profiles.mjs'),
  ]);
  const { tasks: personal, url } = await loadProfile({ file: values.profile, reference: positionals[0] });
  const classroom = {
    id: 'classroom-input', title: 'Select preinstalled Gureum Hangul 2-set', platforms: ['darwin'],
    check({ elevated }) {
      if (elevated) return 'run as the desktop user';
      if (!preinstalledGureum()) return 'requires preinstalled Gureum';
      if (spawnSync('/usr/bin/xcode-select', ['-p'], { stdio: 'ignore' }).status !== 0) return 'requires macOS Swift tools';
    },
    async run() {
      const app = preinstalledGureum();
      if (!app) throw new Error('Preinstalled Gureum is no longer available');
      const parent = join(homedir(), 'Library/Application Support/codyssey-init/macos-backups');
      await mkdir(parent, { recursive: true, mode: 0o700 });
      const backup = await mkdtemp(join(parent, 'run.'));
      await command(['/usr/bin/defaults', 'export', 'com.apple.HIToolbox', join(backup, 'input-sources.plist')]);
      console.log(`Input-source backup: ${backup}`);
      return command([swift, inputScript, app]);
    },
  };
  const tailnetSsh = {
    id: 'tailnet-ssh', title: 'Enable host SSH on the tailnet (existing access policy)', platforms: ['darwin', 'linux'],
    async run() {
      const status = spawnSync('tailscale', ['status', '--json', '--peers=false'], {
        encoding: 'utf8', timeout: 5000, stdio: ['ignore', 'pipe', 'ignore'],
      });
      if (status.error?.code === 'ENOENT') throw new Error('Install native Tailscale and put its CLI on PATH');
      if (status.status !== 0) throw new Error('Cannot read native Tailscale status; check that the local daemon is running');
      let state;
      try {
        state = JSON.parse(status.stdout)?.BackendState;
      } catch {
        throw new Error('Native Tailscale returned invalid status JSON');
      }
      if (state !== 'Running') throw new Error('Connect native Tailscale to the intended tailnet first');
      return command(['tailscale', 'set', '--ssh']);
    },
  };
  const tasks = [classroom, tailnetSsh, ...builtinTasks(), ...personal];
  const policy = { allowAdmin: false };
  const printPlan = entries => {
    for (const { task, reason } of entries) {
      console.log(`${task.id}: ${task.title}${reason ? ` [skip: ${reason}]` : ''}`);
      if (task.argv) console.log(`  ${JSON.stringify(task.argv)}`);
    }
  };
  if (url) console.log(`Profile: ${url}`);
  if (values.list) { printPlan(plan(tasks, { ...policy, ids: values.run })); return 0; }

  const terminal = process.stdin.isTTY && process.stdout.isTTY;
  let ids = values.run;
  if (!ids) {
    if (!terminal) throw new Error('No terminal; use --run ID or --list. No tasks applied.');
    ids = await selectTasks(plan(tasks, policy));
    if (ids === null) return 130;
    if (!ids.length) return 0;
  }
  // Run classroom input before shortcuts: input-source approval can refresh bindings.
  if (ids.includes(classroom.id)) ids = [classroom.id, ...ids.filter(id => id !== classroom.id)];
  const selection = { ...policy, ids };
  const entries = plan(tasks, selection);
  if (url && entries.some(({ task, reason }) => !reason && personal.includes(task))) {
    if (terminal) {
      const resolveSdkDependency = createRequire(join(sdk, 'package.json')).resolve;
      const { confirm, isCancel } = await import(pathToFileURL(resolveSdkDependency('@clack/prompts')));
      printPlan(entries);
      const approved = await confirm({ message: 'Apply the selected commands from this GitHub profile?', initialValue: false });
      if (isCancel(approved)) return 130;
      if (!approved) return 0;
    } else if (!values['trust-profile']) {
      throw new Error('Review --list output and pass --trust-profile to apply selected GitHub profile tasks in batch mode.');
    }
  }
  const results = await apply(tasks, { ...selection, onResult({ id, status, error, reason }) {
    const detail = error?.message ?? reason;
    (error ? console.error : console.log)(`${id}: ${status}${detail ? ` (${detail})` : ''}`);
  } });
  return results.some(({ status }) => status === 'failed') ? 1 : 0;
}

try {
  process.exitCode = await main();
} catch (error) {
  console.error(`codyssey-init: ${error.message}`);
  process.exitCode = 1;
}
