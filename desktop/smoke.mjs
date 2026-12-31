#!/usr/bin/env node
// Launch the packaged (or staged) PC build with REMNANT_SMOKE=1 and fail if play checks miss.
import { spawnSync } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(os.tmpdir(), 'remnant-smoke-result.json');
try { fs.unlinkSync(out); } catch (e) {}

function findPackaged() {
  const win = path.join(root, 'dist', 'win-unpacked', 'Remnant.exe');
  const linux = path.join(root, 'dist', 'linux-unpacked', 'Remnant');
  if (process.platform === 'win32' && fs.existsSync(win)) return win;
  if (process.platform === 'linux' && fs.existsSync(linux)) return linux;
  return null;
}

const exe = process.argv.includes('--packaged') ? findPackaged() : null;
const env = {
  ...process.env,
  REMNANT_SMOKE: '1',
  REMNANT_SMOKE_OUT: out
};

let r;
if (exe) {
  r = spawnSync(exe, [], { cwd: path.dirname(exe), env, stdio: 'inherit', timeout: 120000 });
} else {
  spawnSync(process.execPath, [path.join(root, 'desktop', 'build.mjs'), '--stage-only'], { cwd: root, stdio: 'inherit' });
  const electron = path.join(root, 'node_modules', '.bin', process.platform === 'win32' ? 'electron.cmd' : 'electron');
  r = spawnSync(electron, [root], { cwd: root, env, stdio: 'inherit', timeout: 120000 });
}

if (!fs.existsSync(out)) {
  console.error('smoke result missing', out, 'status', r && r.status);
  process.exit(1);
}
const result = JSON.parse(fs.readFileSync(out, 'utf8'));
console.log(JSON.stringify(result, null, 2));
process.exit(result.ok ? 0 : 1);
