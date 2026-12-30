#!/usr/bin/env node
// Windowed size must survive a fullscreen toggle.
import { spawn } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(os.tmpdir(), 'remnant-regress-win.json');
try { fs.unlinkSync(out); } catch (e) {}

const child = spawn(path.join(root, 'node_modules', '.bin', 'electron'), [root], {
  cwd: root,
  env: { ...process.env, REMNANT_REGRESS_WIN: '1', REMNANT_REGRESS_OUT: out },
  stdio: 'inherit'
});
const started = Date.now();
while (Date.now() - started < 60000) {
  if (fs.existsSync(out)) break;
  await new Promise((r) => setTimeout(r, 300));
}
if (!fs.existsSync(out)) {
  child.kill('SIGKILL');
  console.error('window regression result missing');
  process.exit(1);
}
const result = JSON.parse(fs.readFileSync(out, 'utf8'));
console.log(JSON.stringify(result, null, 2));
process.exit(result.ok ? 0 : 1);
