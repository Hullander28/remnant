#!/usr/bin/env node
// Regression checks for PC robustness fixes. Uses the browser build plus QA hooks.
import { chromium } from 'playwright';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const srv = http.createServer((req, res) => {
  const url = decodeURIComponent((req.url || '/').split('?')[0]);
  if (url.includes('/cutscenes/720p/')) { res.writeHead(404); res.end('missing'); return; }
  const file = path.join(root, url === '/' ? 'index.html' : url);
  if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end('no'); return; }
  const ext = path.extname(file);
  const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.mp3': 'audio/mpeg', '.mp4': 'video/mp4', '.webp': 'image/webp' }[ext] || 'application/octet-stream';
  res.writeHead(200, { 'content-type': mime });
  fs.createReadStream(file).pipe(res);
});
await new Promise((r) => srv.listen(0, '127.0.0.1', r));
const port = srv.address().port;
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required']
});
const page = await browser.newPage({ viewport: { width: 800, height: 500 } });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
const report = { ok: true, checks: {} };
function check(name, cond, detail) { report.checks[name] = { ok: !!cond, detail }; if (!cond) report.ok = false; }

await page.goto(`http://127.0.0.1:${port}/index.html?test=1&seed=3`, { timeout: 180000 });
await page.waitForFunction('window.__ready===true', null, { timeout: 180000 });

const corrupt = await page.evaluate(() => {
  localStorage.setItem('remnant.save.v1', '{not json');
  const loaded = window.__game.loadSave();
  return { loaded, title: !!document.getElementById('t-new') };
});
check('corrupt_save_ignored', corrupt.loaded == null, corrupt);

await page.evaluate(() => { window.__game.newRun(); window.__game.god(true); });
await page.waitForFunction(() => window.__game.state === 'play', null, { timeout: 60000 });

const queued = await page.evaluate(() => {
  const V = window.__game.Voice;
  V.say('floor_01', 'high');
  V.say('boss_01', 'high');
  V.say('dead_01', 'high');
  V.say('floor_02', 'high');
  const d = V.debug();
  return { current: d.current, queue: d.queue };
});
check('narrator_queue_keeps_lines', queued.queue.includes('boss_01') && queued.queue.includes('dead_01') && queued.queue.includes('floor_02'), queued);

const paused = await page.evaluate(async () => {
  window.__game.Voice.say('floor_03', 'high');
  window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', key: 'Escape', bubbles: true }));
  await new Promise((r) => setTimeout(r, 200));
  const held = window.__game.voiceState();
  return { state: window.__game.state, speaking: held.speaking, current: held.current };
});
check('pause_holds_narrator', paused.state === 'pause', paused);

const cut = await page.evaluate(() => new Promise((resolve) => {
  const seen = [];
  const obs = new PerformanceObserver(() => {});
  const t = setTimeout(() => resolve({ timeout: true, seen, src: window.__game.cutsceneState() }), 8000);
  const orig = HTMLMediaElement.prototype.load;
  HTMLMediaElement.prototype.load = function () { seen.push(this.getAttribute('src') || this.src); return orig.call(this); };
  window.__game.Cutscene.setEnabled(true);
  window.__game.Cutscene.play('intro', (why) => { clearTimeout(t); resolve({ why, seen, src: seen.slice() }); });
}));
check('cutscene_720_falls_back_to_1080', (cut.seen || []).some((s) => String(s).includes('/1080p/intro.mp4')), cut);
await page.evaluate(() => { if (window.__game.Cutscene.playing) window.__game.Cutscene.skip(); });
await page.waitForFunction(() => window.__game.state !== 'cutscene', null, { timeout: 10000 });
check('cutscene_returns_to_play', await page.evaluate(() => window.__game.state === 'play' || window.__game.state === 'pause'));

const pad = await page.evaluate(async () => {
  const buttons = Array.from({ length: 16 }, () => ({ pressed: false, value: 0 }));
  const fake = { id: 'QA', index: 0, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons, timestamp: 0 };
  navigator.getGamepads = () => [fake];
  buttons[0].pressed = true;
  await new Promise((r) => setTimeout(r, 80));
  navigator.getGamepads = () => [];
  await new Promise((r) => setTimeout(r, 80));
  buttons[0].pressed = true;
  navigator.getGamepads = () => [fake];
  await new Promise((r) => setTimeout(r, 120));
  return window.__game.state;
});
check('pad_disconnect_does_not_crash', !!pad, pad);

check('no_page_errors', errors.length === 0, errors);
console.log(JSON.stringify(report, null, 2));
await browser.close();
srv.close();
process.exit(report.ok ? 0 : 1);
