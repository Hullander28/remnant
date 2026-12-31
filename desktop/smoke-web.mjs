#!/usr/bin/env node
// Confirm the browser build still boots after the PC edition changes.
import { spawn } from 'child_process';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createRequire } from 'module';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);

function serve() {
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      const url = decodeURIComponent((req.url || '/').split('?')[0]);
      const file = path.join(root, url === '/' ? 'index.html' : url);
      if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
        res.writeHead(404); res.end('no'); return;
      }
      const ext = path.extname(file);
      const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.mp4': 'video/mp4' }[ext] || 'application/octet-stream';
      res.writeHead(200, { 'content-type': mime });
      fs.createReadStream(file).pipe(res);
    });
    srv.listen(0, '127.0.0.1', () => resolve(srv));
  });
}

const srv = await serve();
const port = srv.address().port;
const chrome = process.env.CHROME || '/usr/bin/google-chrome';
const userDir = fs.mkdtempSync(path.join(root, '.smoke-web-'));
const chromeProc = spawn(chrome, [
  '--headless=new', '--disable-gpu', '--no-sandbox',
  `--user-data-dir=${userDir}`,
  '--virtual-time-budget=20000',
  `http://127.0.0.1:${port}/index.html?test=1`
], { stdio: ['ignore', 'pipe', 'pipe'] });

let html = '';
chromeProc.stdout.on('data', (d) => { html += d.toString(); });
await new Promise((r) => setTimeout(r, 1000));

// Use Chrome DevTools via a tiny fetch of the page is not enough for ES modules.
// Fall back to playwright if present, otherwise a module-capable check through puppeteer-less CDP is heavy.
// The repo tests already use Playwright; here we spawn chrome with dump after load using remote debugging.
chromeProc.kill('SIGKILL');

const { chromium } = await import('playwright').catch(() => ({ chromium: null }));
if (!chromium) {
  // playwright may be available as a Python package only; use a second chrome remote debug session.
}

async function withPlaywright() {
  const pw = await import('playwright');
  const browser = await pw.chromium.launch({
    executablePath: chrome,
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required']
  });
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(`http://127.0.0.1:${port}/index.html?test=1&skipsafe=1&seed=7`, { timeout: 120000 });
  await page.waitForFunction('window.__ready===true', null, { timeout: 180000 });
  const info = await page.evaluate(() => ({
    ready: window.__ready === true,
    game: typeof window.__game === 'object',
    title: document.getElementById('title').classList.contains('show'),
    pc: document.body.classList.contains('pc'),
    board: typeof window.__game.BD === 'object',
    selected: [...document.querySelectorAll('#title .tsel')].map((e) => e.id)
  }));
  await page.keyboard.press('Enter');
  await page.waitForFunction("window.__game.state==='play'||window.__game.state==='charsel'||window.__game.state==='cutscene'", null, { timeout: 15000 }).catch(() => {});
  info.state = await page.evaluate(() => window.__game.state);
  await browser.close();
  return { info, errors };
}

let report;
try {
  report = await withPlaywright();
} catch (e) {
  console.error('web smoke failed', e);
  srv.close();
  process.exit(1);
}
srv.close();
try { fs.rmSync(userDir, { recursive: true, force: true }); } catch (e) {}
console.log(JSON.stringify(report, null, 2));
const ok = report.info.ready && report.info.game && report.info.title && !report.info.pc && report.errors.length === 0 && (report.info.state === 'play' || report.info.state === 'charsel' || report.info.state === 'cutscene');
process.exit(ok ? 0 : 1);
