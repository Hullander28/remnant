#!/usr/bin/env node
// Startup, floor-load, raw frame-time, draw-call and heap metrics.
import { chromium } from 'playwright';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const label = process.argv[2] || 'baseline';

const srv = http.createServer((req, res) => {
  const url = decodeURIComponent((req.url || '/').split('?')[0]);
  const file = path.join(root, url === '/' ? 'index.html' : url);
  if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    res.writeHead(404); res.end('no'); return;
  }
  const ext = path.extname(file);
  const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.mp4': 'video/mp4' }[ext] || 'application/octet-stream';
  res.writeHead(200, { 'content-type': mime });
  fs.createReadStream(file).pipe(res);
});
await new Promise((r) => srv.listen(0, '127.0.0.1', r));

const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required']
});
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));

const t0 = Date.now();
await page.goto(`http://127.0.0.1:${srv.address().port}/index.html?test=1&skipsafe=1&seed=7`, { timeout: 180000 });
await page.waitForFunction('window.__ready===true', null, { timeout: 180000 });
const readyMs = Date.now() - t0;

await page.keyboard.press('Enter');
await page.waitForFunction(() => window.__game && window.__game.state === 'play', null, { timeout: 30000 }).catch(() => {});
await page.evaluate(() => window.__game.god(true));

const floorTimes = [];
for (const n of [1, 5, 10, 16, 25]) {
  const ms = await page.evaluate((floor) => {
    const t = performance.now();
    window.__game.buildLevel(floor);
    return performance.now() - t;
  }, n);
  floorTimes.push({ floor: n, buildMs: +ms.toFixed(1) });
}

const frames = await page.evaluate(async () => {
  const samples = [];
  let last = performance.now();
  await new Promise((resolve) => {
    const tick = (now) => {
      samples.push(now - last);
      last = now;
      if (samples.length >= 90) resolve();
      else requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    setTimeout(resolve, 20000);
  });
  samples.sort((a, b) => a - b);
  const avg = samples.reduce((s, v) => s + v, 0) / samples.length;
  return {
    avgMs: +avg.toFixed(2),
    p95Ms: +samples[Math.floor(samples.length * 0.95)].toFixed(2),
    maxMs: +samples[samples.length - 1].toFixed(2),
    n: samples.length,
    low1Ms: +samples[Math.max(0, samples.length - Math.max(1, Math.floor(samples.length * 0.01)) - 1)].toFixed(2)
  };
});

await page.evaluate(() => { window.__game.resetPerf(); window.__game.god(true); });
await page.evaluate(() => {
  const g = window.__game; let a = 0;
  window.__circ = setInterval(() => { a += 0.08; g.setMove(Math.cos(a), Math.sin(a)); }, 16);
});
await page.waitForTimeout(4000);
await page.evaluate(() => { clearInterval(window.__circ); window.__game.setMove(null); });
const play = await page.evaluate(() => {
  const g = window.__game;
  const cpu = g.cpu();
  const s = g.perfStats();
  return {
    calls: g.perf.calls,
    tris: g.perf.tris,
    renderCpuMs: +cpu.renderCpuMsPerFrame.toFixed(2),
    simMsPerStep: +cpu.simMsPerStep.toFixed(3),
    clampedAvgMs: +s.avg.toFixed(2),
    clampedP95Ms: +s.p95.toFixed(2),
    clampedP99Ms: +s.p99.toFixed(2),
    heapMB: performance.memory ? +(performance.memory.usedJSHeapSize / 1e6).toFixed(1) : null,
    geo: g.rInfoMem.geo,
    tex: g.rInfoMem.tex
  };
});

const report = { label, readyMs, floorTimes, frames, play, errors };
console.log(JSON.stringify(report, null, 2));
fs.writeFileSync(`/tmp/remnant-metrics-${label}.json`, JSON.stringify(report, null, 2));
await browser.close();
srv.close();
if (errors.length) process.exit(1);
