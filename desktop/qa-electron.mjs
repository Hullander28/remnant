#!/usr/bin/env node
// Launch the PC shell with QA hooks and exercise menus, display, saves, and gamepad polling.
import { spawn } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(os.tmpdir(), 'remnant-qa-result.json');
try { fs.unlinkSync(out); } catch (e) {}

const child = spawn(path.join(root, 'node_modules', '.bin', 'electron'), [root], {
  cwd: root,
  env: { ...process.env, REMNANT_QA: '1', REMNANT_QA_OUT: out },
  stdio: 'inherit'
});

const started = Date.now();
while (Date.now() - started < 180000) {
  if (fs.existsSync(out)) break;
  await new Promise((r) => setTimeout(r, 400));
}
if (!fs.existsSync(out)) {
  child.kill('SIGKILL');
  console.error('QA result missing');
  process.exit(1);
}
const result = JSON.parse(fs.readFileSync(out, 'utf8'));
console.log(JSON.stringify(result, null, 2));
process.exit(result.ok ? 0 : 1);
