#!/usr/bin/env node
// Reproducible PC build. Copies the web game into desktop/game-dist, then packs Electron.
import { spawnSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const distGame = path.join(root, 'desktop', 'game-dist');
const args = new Set(process.argv.slice(2));

const COPY = [
  'index.html',
  'game.css',
  'manifest.webmanifest',
  'src',
  'lib',
  'vendor',
  'media',
  'icons'
];

function rmrf(p) {
  fs.rmSync(p, { recursive: true, force: true });
}

function copyDir(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const name of fs.readdirSync(src)) {
    const a = path.join(src, name), b = path.join(dest, name);
    const st = fs.statSync(a);
    if (st.isDirectory()) {
      if (name === '720p' && src.endsWith(`${path.sep}cutscenes`)) continue;
      copyDir(a, b);
    } else fs.copyFileSync(a, b);
  }
}

function stageGame() {
  rmrf(distGame);
  fs.mkdirSync(distGame, { recursive: true });
  for (const name of COPY) {
    const src = path.join(root, name);
    if (!fs.existsSync(src)) throw new Error('missing ' + name);
    const dest = path.join(distGame, name);
    if (fs.statSync(src).isDirectory()) copyDir(src, dest);
    else fs.copyFileSync(src, dest);
  }
  const sw = path.join(distGame, 'sw.js');
  if (fs.existsSync(sw)) fs.unlinkSync(sw);
}

function run(cmd, cmdArgs, extraEnv) {
  const r = spawnSync(cmd, cmdArgs, {
    cwd: root,
    stdio: 'inherit',
    env: { ...process.env, ...extraEnv },
    shell: process.platform === 'win32'
  });
  if (r.status !== 0) process.exit(r.status || 1);
}

stageGame();

if (args.has('--stage-only')) process.exit(0);

if (args.has('--run')) {
  run(process.platform === 'win32' ? 'npx.cmd' : 'npx', ['electron', '.', '--']);
  process.exit(0);
}

const builder = process.platform === 'win32' ? 'npx.cmd' : 'npx';
const targets = [];
if (args.has('--win') || args.size === 0) targets.push('--win', 'dir', '--x64');
if (args.has('--linux')) targets.push('--linux', 'dir', '--x64');
if (!args.has('--win') && !args.has('--linux') && args.size !== 0 && !args.has('--run')) {
  // default handled above
}
run(builder, ['electron-builder', ...targets, '--publish', 'never']);
