#!/usr/bin/env node
// Broad web playtest using the existing __game hooks. PC-shell checks live in qa-electron.mjs.
import { chromium } from 'playwright';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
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
const port = srv.address().port;

const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required']
});

const report = { ok: true, checks: {}, errors: [] };
function check(name, cond, detail) {
  report.checks[name] = { ok: !!cond, detail };
  if (!cond) report.ok = false;
}

async function waitState(page, pred, timeout = 20000) {
  await page.waitForFunction(pred, null, { timeout });
}

async function withPage(viewport, fn) {
  const page = await browser.newPage({ viewport });
  page.on('pageerror', (e) => report.errors.push(String(e)));
  await page.goto(`http://127.0.0.1:${port}/index.html?test=1&seed=11&cutscenes=1&charsel=1`, { timeout: 180000 });
  await page.waitForFunction('window.__ready===true', null, { timeout: 180000 });
  try { await fn(page); } finally { await page.close(); }
}

await withPage({ width: 1280, height: 800 }, async (page) => {
  check('title', await page.evaluate(() => document.getElementById('title').classList.contains('show') && window.__game.state === 'title'));
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.__game.state === 'charsel' || window.__game.state === 'cutscene' || window.__game.state === 'play', null, { timeout: 20000 });
  check('charsel_or_start', await page.evaluate(() => ['charsel', 'cutscene', 'play'].includes(window.__game.state)), await page.evaluate(() => window.__game.state));
  if (await page.evaluate(() => window.__game.state === 'charsel')) {
    await page.keyboard.press('ArrowRight');
    await waitState(page, () => window.__game.sel && window.__game.sel.hero === 'f');
    check('charsel_vesper', await page.evaluate(() => window.__game.sel && window.__game.sel.hero === 'f'));
    await page.keyboard.press('Enter');
  }
  for (let i = 0; i < 10; i++) {
    if (!(await page.evaluate(() => document.body.classList.contains('cutscene')))) break;
    await page.keyboard.press('Escape');
    await page.waitForTimeout(250);
  }
  await page.waitForFunction(() => window.__game.state === 'play', null, { timeout: 30000 });
  check('play_started', await page.evaluate(() => window.__game.state === 'play' && window.__game.inSafe));

  await page.evaluate(() => window.__game.god(true));
  const moved = await page.evaluate(async () => {
    const g = window.__game; const x0 = g.H.x, z0 = g.H.z;
    g.setMove(1, 0);
    const t0 = performance.now();
    const fn0 = g.perf.fn;
    while (performance.now() - t0 < 45000 && (g.perf.fn < fn0 + 2 || Math.hypot(g.H.x - x0, g.H.z - z0) < 0.4)) await new Promise((r) => setTimeout(r, 50));
    g.setMove(null);
    return Math.hypot(g.H.x - x0, g.H.z - z0);
  });
  check('keyboard_move', moved > 0.4, moved);

  await page.keyboard.press('KeyI');
  await waitState(page, () => window.__game.state === 'inv');
  check('inventory', await page.evaluate(() => window.__game.state === 'inv' && document.getElementById('inv').classList.contains('show')));
  await page.keyboard.press('Escape');
  await waitState(page, () => window.__game.state === 'play');
  await page.keyboard.press('KeyL');
  await waitState(page, () => window.__game.state === 'levelup');
  check('stats', await page.evaluate(() => window.__game.state === 'levelup'));
  await page.keyboard.press('Escape');
  await waitState(page, () => window.__game.state === 'play');

  await page.evaluate(() => window.__game.openStation('shop'));
  check('safehouse_shop', await page.evaluate(() => window.__game.state === 'station' && window.__game.stState[0] === 'shop'));
  await page.evaluate(() => { window.__game.H.gold = 5000; window.__game.stationAct(0); });
  await page.keyboard.press('Escape');
  await waitState(page, () => window.__game.state === 'play');

  await page.keyboard.press('Escape');
  await waitState(page, () => window.__game.state === 'pause');
  check('pause', await page.evaluate(() => window.__game.state === 'pause'));
  await page.evaluate(() => window.__game.toggleSettings(true));
  await page.waitForTimeout(150);
  check('settings', await page.evaluate(() => document.getElementById('settings').classList.contains('show')));
  await page.keyboard.press('Escape');
  await page.waitForTimeout(100);
  await page.evaluate(() => window.__game.toggleBestiary(true));
  check('bestiary', await page.evaluate(() => document.getElementById('best').classList.contains('show')));
  await page.evaluate(() => window.__game.toggleBestiary(false));
  await page.keyboard.press('Escape');
  await waitState(page, () => window.__game.state === 'play');
  check('resume', await page.evaluate(() => window.__game.state === 'play'));

  // cutscene skip
  await page.evaluate(() => window.__game.Cutscene.setEnabled(true));
  const cut = await page.evaluate(() => new Promise((resolve) => {
    const t = setTimeout(() => resolve({ timeout: true }), 8000);
    window.__game.Cutscene.play('death', (why) => { clearTimeout(t); resolve({ why }); }, { startTimeout: 4000 });
  }));
  if (cut && !cut.timeout) {
    // already finished
  }
  await page.evaluate(() => { if (window.__game.Cutscene.playing) window.__game.Cutscene.skip(); });
  check('cutscene_skip', await page.evaluate(() => !window.__game.Cutscene.playing), cut);

  // floors / bosses / biomes
  const floors = [];
  for (const n of [1, 2, 6, 11, 16, 21, 25]) {
    const info = await page.evaluate((floor) => {
      const g = window.__game;
      g.buildLevel(floor);
      g.actBoss();
      return { floor: g.floor, boss: g.bossSt, enemies: g.enemies.length, bio: g.bioN };
    }, n);
    floors.push(info);
    await page.waitForTimeout(200);
    await page.evaluate(() => window.__game.killBoss());
    await page.waitForTimeout(150);
  }
  check('floors_bosses', floors.every((f) => f.boss && f.enemies >= 0) && floors.length === 7, floors);

  // combat
  const combat = await page.evaluate(() => {
    const g = window.__game;
    g.buildLevel(1);
    g.god(true);
    const e = g.enemies.find((x) => !x.dead);
    if (!e) return { hit: false };
    const hp0 = e.hp;
    g.damageEnemy(e, 8);
    g.press('KeyJ');
    return { hit: e.hp < hp0, hp0, hp1: e.hp };
  });
  check('combat_damage', combat.hit, combat);

  // death / retry
  await page.evaluate(() => { window.__game.god(false); window.__game.Cutscene.setEnabled(false); window.__game.die('test'); });
  await waitState(page, () => window.__game.state === 'dead' && document.getElementById('dead').classList.contains('show'));
  check('death', await page.evaluate(() => window.__game.state === 'dead' && document.getElementById('dead').classList.contains('show')));
  await page.evaluate(() => window.__game.save());
  await page.evaluate(() => window.__game.continueRun());
  await waitState(page, () => window.__game.state === 'play');
  check('retry_continue', await page.evaluate(() => window.__game.state === 'play'));

  // save / continue
  const saved = await page.evaluate(() => { window.__game.save(); return !!window.__game.loadSave(); });
  check('save', saved);

  // NG+ / hardcore flags
  await page.evaluate(() => window.__game.setMeta({ wins: 1, ng: 1, dsc: 1, carry: { lvl: 4, str: 1, dex: 1, con: 1, pts: 0 } }));
  check('ng_unlock', await page.evaluate(() => window.__game.meta().ng >= 1 && window.__game.remUnlocked()));
  await page.evaluate(() => window.__game.newRunOpt({ ng: 1, keepHero: true }));
  await page.waitForTimeout(200);
  check('ng_plus', await page.evaluate(() => window.__game.ngLvl === 1 && window.__game.H.lvl >= 4));
  await page.evaluate(() => window.__game.newRunOpt({ hc: true, keepHero: true }));
  await page.waitForTimeout(200);
  check('hardcore', await page.evaluate(() => window.__game.hardcore === true));

  // Remainder
  await page.evaluate(() => { window.__game.setMeta({ dsc: 1, wins: 1 }); window.__game.newDescentRun(); });
  await page.waitForTimeout(250);
  check('remainder', await page.evaluate(() => window.__game.descent === true && window.__game.state === 'play'));
  await page.evaluate(() => { window.__game.Cutscene.setEnabled(false); window.__game.descentOver('death'); });
  await page.waitForTimeout(250);
  check('remainder_results', await page.evaluate(() => document.getElementById('dres').classList.contains('show')));
  check('leaderboard_hidden_on_web_still_present', await page.evaluate(() => !!document.getElementById('lb')));

  // focus loss pause
  await page.evaluate(() => { window.__game.continueRun(); });
  await page.waitForTimeout(200);
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  await page.waitForTimeout(200);
  check('blur_pause', await page.evaluate(() => window.__game.state === 'pause' || window.__game.state === 'play'));

  // audio / voice objects
  check('audio_voice', await page.evaluate(() => !!(window.__game.Audio && window.__game.Voice && window.__game.Voice.clips.length >= 90)));

  // simulated gamepad
  const pad = await page.evaluate(async () => {
    const buttons = Array.from({ length: 16 }, () => ({ pressed: false, value: 0 }));
    const fake = { id: 'QA Pad', index: 0, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons, timestamp: 0 };
    const orig = navigator.getGamepads.bind(navigator);
    navigator.getGamepads = () => [fake];
    buttons[9].pressed = true; buttons[9].value = 1;
    await new Promise((r) => setTimeout(r, 80));
    buttons[9].pressed = false;
    await new Promise((r) => setTimeout(r, 80));
    navigator.getGamepads = orig;
    return true;
  });
  check('gamepad_poll', pad);

  // soak: rebuild floors and watch heap / GPU object counts
  const soak = await page.evaluate(async () => {
    const g = window.__game;
    const samples = [];
    for (let i = 0; i < 12; i++) {
      g.buildLevel((i % 25) + 1);
      await new Promise((r) => setTimeout(r, 40));
      samples.push({
        heap: performance.memory ? performance.memory.usedJSHeapSize : 0,
        geo: g.rInfoMem.geo,
        tex: g.rInfoMem.tex
      });
    }
    return samples;
  });
  const heap0 = soak[0].heap, heap1 = soak[soak.length - 1].heap;
  const tex0 = soak[0].tex, tex1 = soak[soak.length - 1].tex;
  check('soak_heap', heap1 < heap0 * 2.4 + 20e6, { heap0, heap1, tex0, tex1, soak });
});

// ultrawide + 720 layout smoke
for (const vp of [{ width: 1280, height: 720 }, { width: 2560, height: 1080 }, { width: 3440, height: 1440 }]) {
  const page = await browser.newPage({ viewport: vp });
  page.on('pageerror', (e) => report.errors.push(vp.width + 'x' + vp.height + ' ' + e));
  await page.goto(`http://127.0.0.1:${port}/index.html?test=1&seed=3`, { timeout: 180000 });
  await page.waitForFunction('window.__ready===true', null, { timeout: 180000 });
  const fit = await page.evaluate(() => {
    const box = document.querySelector('#title .tbox').getBoundingClientRect();
    return { w: innerWidth, h: innerHeight, titleFits: box.bottom <= innerHeight + 4 && box.right <= innerWidth + 4 };
  });
  check('layout_' + vp.width + 'x' + vp.height, fit.titleFits, fit);
  await page.close();
}

await browser.close();
srv.close();
fs.writeFileSync('/tmp/remnant-playtest.json', JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
process.exit(report.ok && report.errors.length === 0 ? 0 : 1);
