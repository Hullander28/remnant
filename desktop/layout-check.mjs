#!/usr/bin/env node
// Screenshot title and pause layouts at the Steam target resolutions.
import { chromium } from 'playwright';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, 'shots', 'pc');
fs.mkdirSync(outDir, { recursive: true });
const sizes = [[1280, 720], [1280, 800], [1920, 1080], [2560, 1440]];

const srv = http.createServer((req, res) => {
  const url = decodeURIComponent((req.url || '/').split('?')[0]);
  const file = path.join(root, url === '/' ? 'index.html' : url);
  if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    res.writeHead(404); res.end('no'); return;
  }
  const ext = path.extname(file);
  const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.mp4': 'video/mp4', '.json': 'application/json' }[ext] || 'application/octet-stream';
  res.writeHead(200, { 'content-type': mime }); fs.createReadStream(file).pipe(res);
});
await new Promise((r) => srv.listen(0, '127.0.0.1', r));
const port = srv.address().port;

const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
});
const report = [];
for (const [w, h] of sizes) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  await page.addInitScript(() => {
    window.remnantDesktop = {
      pc: true,
      storeGet: () => null,
      storeSet: () => {},
      storeRemove: () => {},
      quit: () => {},
      setFullscreen: () => {},
      setWindowed: () => {},
      getDisplay: () => ({ fullscreen: false, width: innerWidth, height: innerHeight }),
      onDisplay: () => {}
    };
  });
  await page.goto(`http://127.0.0.1:${port}/index.html`, { timeout: 120000 });
  await page.waitForFunction('window.__ready===true', null, { timeout: 180000 });
  const title = await page.evaluate(() => {
    const box = document.querySelector('#title .tbox').getBoundingClientRect();
    const quit = document.getElementById('t-quit').getBoundingClientRect();
    return {
      pc: document.body.classList.contains('pc'),
      quitVisible: quit.width > 0 && quit.height > 0,
      titleFits: box.bottom <= innerHeight + 2 && box.top >= -2,
      overflow: document.querySelector('#title .tbox').scrollHeight > innerHeight + 8
    };
  });
  await page.screenshot({ path: path.join(outDir, `title_${w}x${h}.png`), timeout: 120000 });
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => {
    const cs = document.getElementById('charsel');
    return (cs && cs.classList.contains('show')) || document.body.classList.contains('cutscene') || !document.getElementById('title').classList.contains('show');
  }, null, { timeout: 60000 });
  if (await page.evaluate(() => document.getElementById('charsel') && document.getElementById('charsel').classList.contains('show'))) {
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => !(document.getElementById('charsel') && document.getElementById('charsel').classList.contains('show')), null, { timeout: 60000 });
  }
  for (let i = 0; i < 10; i++) {
    if (!(await page.evaluate(() => document.body.classList.contains('cutscene')))) break;
    await page.keyboard.press('Escape');
    await page.waitForTimeout(1500);
  }
  await page.waitForFunction(() => {
    const cs = document.getElementById('charsel');
    return !document.getElementById('title').classList.contains('show')
      && !(cs && cs.classList.contains('show'))
      && !document.body.classList.contains('cutscene')
      && getComputedStyle(document.getElementById('hud')).visibility !== 'hidden';
  }, null, { timeout: 60000 });
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => document.getElementById('pause').classList.contains('show'), null, { timeout: 30000 });
  const pause = await page.evaluate(() => {
    const box = document.querySelector('#pause .tbox').getBoundingClientRect();
    const exit = document.getElementById('pa-exit').getBoundingClientRect();
    return {
      pause: document.getElementById('pause').classList.contains('show'),
      quitGame: exit.width > 0 && exit.height > 0,
      pauseFits: box.height <= innerHeight + 4
    };
  });
  await page.screenshot({ path: path.join(outDir, `pause_${w}x${h}.png`), timeout: 120000 });
  report.push({ w, h, title, pause });
  await page.close();
}
await browser.close();
srv.close();
console.log(JSON.stringify(report, null, 2));
const bad = report.filter((r) => !r.title.pc || !r.title.quitVisible || !r.pause.pause || !r.pause.quitGame);
process.exit(bad.length ? 1 : 0);
