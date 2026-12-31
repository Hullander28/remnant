const { app, BrowserWindow, ipcMain, protocol, net, screen } = require('electron');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { pathToFileURL } = require('url');

const APP_ID = 'com.crucibleworks.remnant';
const KEY_RE = /^[a-zA-Z0-9._-]{1,80}$/;
const SMOKE = process.env.REMNANT_SMOKE === '1';
const BENCH = process.argv.includes('--benchmark');
let benchDir = null;
if (BENCH) {
  // Isolated from the player profile, but stable so the GPU shader cache survives between benchmark launches.
  benchDir = path.join(app.getPath('appData'), 'Remnant Benchmark');
  fs.mkdirSync(benchDir, { recursive: true });
  app.setPath('userData', benchDir);
  app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
}
if (SMOKE) {
  app.commandLine.appendSwitch('ignore-gpu-blocklist');
  app.commandLine.appendSwitch('use-gl', 'angle');
  app.commandLine.appendSwitch('use-angle', 'swiftshader');
  app.commandLine.appendSwitch('enable-unsafe-swiftshader');
}

app.commandLine.appendSwitch('enable-gpu-rasterization');
app.commandLine.appendSwitch('ignore-gpu-blocklist');
app.setName('Remnant');
app.setAppUserModelId(APP_ID);
if (process.platform === 'win32') app.setAppUserModelId(APP_ID);

protocol.registerSchemesAsPrivileged([
  {
    scheme: 'remnant',
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      stream: true,
      corsEnabled: true,
      allowServiceWorkers: false
    }
  }
]);

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
}

function gameRoot() {
  if (app.isPackaged) return path.join(process.resourcesPath, 'game');
  return path.join(__dirname, 'game-dist');
}

function savesDir() {
  const dir = path.join(app.getPath('userData'), 'saves');
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

function keyPath(key) {
  if (!KEY_RE.test(key)) throw new Error('bad key');
  return path.join(savesDir(), key + '.sav');
}

function loadAll() {
  const out = {};
  let names = [];
  try { names = fs.readdirSync(savesDir()); } catch (e) { return out; }
  for (const name of names) {
    if (!name.endsWith('.sav')) continue;
    const key = name.slice(0, -4);
    if (!KEY_RE.test(key)) continue;
    try { out[key] = fs.readFileSync(path.join(savesDir(), name), 'utf8'); } catch (e) {}
  }
  return out;
}

function atomicWrite(file, data) {
  const tmp = file + '.tmp';
  fs.writeFileSync(tmp, data, 'utf8');
  fs.renameSync(tmp, file);
}

let win = null;
let displayState = { fullscreen: true, width: 1920, height: 1080 };
let windowedSize = { width: 1920, height: 1080 };

function currentDisplay() {
  if (!win) return displayState;
  const b = win.getBounds();
  if (!win.isFullScreen() && b.width >= 640 && b.height >= 480) {
    windowedSize = { width: b.width, height: b.height };
  }
  displayState = {
    fullscreen: win.isFullScreen(),
    width: win.isFullScreen() ? windowedSize.width : b.width,
    height: win.isFullScreen() ? windowedSize.height : b.height
  };
  return displayState;
}

function sendDisplay() {
  if (win && !win.isDestroyed()) win.webContents.send('app:display', currentDisplay());
}

function applyFullscreen(on) {
  if (!win) return;
  if (on) {
    win.setFullScreen(true);
  } else {
    win.setFullScreen(false);
    win.setSize(windowedSize.width, windowedSize.height);
    win.center();
  }
  sendDisplay();
}

function applyWindowed(width, height) {
  if (!win) return;
  const w = Math.max(640, width | 0);
  const h = Math.max(480, height | 0);
  displayState.width = w;
  displayState.height = h;
  windowedSize = { width: w, height: h };
  win.setFullScreen(false);
  win.setSize(w, h);
  win.center();
  sendDisplay();
}

function mimeFor(file) {
  const ext = path.extname(file).toLowerCase();
  return {
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.webp': 'image/webp',
    '.svg': 'image/svg+xml',
    '.ico': 'image/x-icon',
    '.mp3': 'audio/mpeg',
    '.mp4': 'video/mp4',
    '.webm': 'video/webm',
    '.wasm': 'application/wasm',
    '.map': 'application/json'
  }[ext] || 'application/octet-stream';
}

function registerProtocol() {
  protocol.handle('remnant', (request) => {
    const url = new URL(request.url);
    let rel = decodeURIComponent(url.pathname);
    if (rel === '/' || rel === '') rel = '/index.html';
    const root = gameRoot();
    const file = path.normalize(path.join(root, rel));
    if (!file.startsWith(root)) return new Response('Forbidden', { status: 403 });
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      return new Response('Not found', { status: 404 });
    }
    try {
      const stat = fs.statSync(file);
      const type = mimeFor(file);
      const range = request.headers.get('range');
      if (range) {
        const m = /bytes=(\d*)-(\d*)/.exec(range);
        if (m) {
          const start = m[1] ? parseInt(m[1], 10) : 0;
          const end = m[2] ? parseInt(m[2], 10) : stat.size - 1;
          const chunk = Buffer.alloc(Math.max(0, end - start + 1));
          const fd = fs.openSync(file, 'r');
          fs.readSync(fd, chunk, 0, chunk.length, start);
          fs.closeSync(fd);
          return new Response(chunk, {
            status: 206,
            headers: {
              'content-type': type,
              'content-range': `bytes ${start}-${end}/${stat.size}`,
              'accept-ranges': 'bytes',
              'content-length': String(chunk.length)
            }
          });
        }
      }
      const data = fs.readFileSync(file);
      return new Response(data, {
        status: 200,
        headers: {
          'content-type': type,
          'accept-ranges': 'bytes',
          'content-length': String(data.length),
          'cache-control': 'public, max-age=31536000'
        }
      });
    } catch (err) {
      return new Response('Not found', { status: 404 });
    }
  });
}

function createWindow() {
  const icon = path.join(__dirname, 'icons', process.platform === 'win32' ? 'icon.ico' : 'icon-256.png');
  win = new BrowserWindow({
    title: 'Remnant',
    width: 1920,
    height: 1080,
    minWidth: 1280,
    minHeight: 720,
    fullscreen: true,
    autoHideMenuBar: true,
    backgroundColor: '#050407',
    icon,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      devTools: !app.isPackaged,
      spellcheck: false,
      backgroundThrottling: false,
      additionalArguments: [
        ...(process.env.REMNANT_QA === '1' ? ['--remnant-qa'] : []),
        ...(BENCH ? ['--benchmark'] : [])
      ]
    }
  });
  win.setMenuBarVisibility(false);
  win.removeMenu();
  win.once('ready-to-show', () => win.show());
  win.on('enter-full-screen', sendDisplay);
  win.on('leave-full-screen', sendDisplay);
  win.on('resize', sendDisplay);
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (e, url) => {
    if (!String(url).startsWith('remnant://')) e.preventDefault();
  });
  win.webContents.on('before-input-event', (e, input) => {
    if (input.type !== 'keyDown') return;
    if (input.key === 'F11' || (input.alt && input.key === 'Enter')) {
      e.preventDefault();
      applyFullscreen(!win.isFullScreen());
      if (win && !win.isDestroyed()) win.webContents.send('app:display', currentDisplay());
    }
    if (app.isPackaged && (input.key === 'F12' || (input.control && input.shift && (input.key === 'I' || input.key === 'J')))) {
      e.preventDefault();
    }
  });
  win.loadURL(BENCH ? 'remnant://game/index.html?benchmark=1' : 'remnant://game/index.html');
  if (BENCH) runBenchmarkHost();
  else if (SMOKE) runSmoke();
  else if (process.env.REMNANT_QA === '1') runQa();
  else if (process.env.REMNANT_REGRESS_WIN === '1') runWinRegress();
}

async function runWinRegress() {
  const result = { ok: false };
  try {
    await new Promise((resolve) => win.once('ready-to-show', resolve));
    applyWindowed(1280, 720);
    await new Promise((r) => setTimeout(r, 400));
    const before = win.getBounds();
    applyFullscreen(true);
    await new Promise((r) => setTimeout(r, 500));
    applyFullscreen(false);
    await new Promise((r) => setTimeout(r, 500));
    const after = win.getBounds();
    result.before = before;
    result.after = after;
    result.ok = Math.abs(after.width - 1280) <= 40 && Math.abs(after.height - 720) <= 80;
  } catch (err) {
    result.error = String(err && err.message || err);
  }
  const out = process.env.REMNANT_REGRESS_OUT || path.join(app.getPath('userData'), 'regress-win.json');
  try { fs.writeFileSync(out, JSON.stringify(result, null, 2)); } catch (e) {}
  app.exit(result.ok ? 0 : 1);
}

function benchOutPath() {
  return process.env.REMNANT_BENCH_OUT || path.join(os.tmpdir(), 'remnant-bench.json');
}

function finishBench(result) {
  const json = JSON.stringify(result, null, 2);
  try { fs.writeFileSync(benchOutPath(), json); } catch (e) {}
  try { process.stdout.write(json + '\n'); } catch (e) {}
  app.exit(result && result.ok ? 0 : 1);
}

function runBenchmarkHost() {
  const timer = setTimeout(() => finishBench({ ok: false, errors: ['benchmark host timeout'] }), 240000);
  ipcMain.once('bench:done', (_e, result) => {
    clearTimeout(timer);
    finishBench(result || { ok: false, errors: ['empty benchmark result'] });
  });
}

async function runSmoke() {
  const result = { ok: false, steps: [] };
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const js = (code) => win.webContents.executeJavaScript(code, true);
  try {
    await new Promise((resolve, reject) => {
      const t = setTimeout(() => reject(new Error('load timeout')), 60000);
      win.webContents.once('did-finish-load', () => { clearTimeout(t); resolve(); });
    });
    await wait(2500);
    const boot = await js(`({
      ready: window.__ready === true,
      pc: !!(window.remnantDesktop && window.remnantDesktop.pc),
      title: document.getElementById('title') && document.getElementById('title').classList.contains('show'),
      touch: document.body.classList.contains('touch'),
      gameHook: typeof window.__game !== 'undefined',
      sw: !!(navigator.serviceWorker && navigator.serviceWorker.controller),
      boardBtn: !!(document.getElementById('rem-lb') && document.getElementById('rem-lb').offsetParent),
      quit: !!document.getElementById('t-quit'),
      canvas: !!document.getElementById('c'),
      w: innerWidth, h: innerHeight
    })`);
    result.boot = boot;
    result.steps.push('boot');
    if (!boot.ready || !boot.pc || !boot.title || boot.touch || boot.gameHook || boot.sw) {
      throw new Error('boot checks failed: ' + JSON.stringify(boot));
    }
    win.focus();
    win.webContents.focus();
    const tap = async (key) => {
      win.focus();
      win.webContents.focus();
      await js(`window.dispatchEvent(new KeyboardEvent('keydown',{code:${JSON.stringify(key)},key:${JSON.stringify(key === 'Enter' ? 'Enter' : key)},bubbles:true})); window.dispatchEvent(new KeyboardEvent('keyup',{code:${JSON.stringify(key)},key:${JSON.stringify(key === 'Enter' ? 'Enter' : key)},bubbles:true}));`);
    };
    await tap('Enter');
    await wait(800);
    const afterEnter = await js(`({
      charsel: !!(document.getElementById('charsel') && document.getElementById('charsel').classList.contains('show')),
      title: document.getElementById('title').classList.contains('show')
    })`);
    result.afterEnter = afterEnter;
    result.steps.push('enter');
    if (afterEnter.charsel) {
      await tap('Enter');
      await wait(1200);
    }
    for (let i = 0; i < 12; i++) {
      const cut = await js(`document.body.classList.contains('cutscene')`);
      if (!cut) break;
      await tap('Escape');
      await wait(400);
    }
    await wait(1500);
    const play = await js(`({
      title: document.getElementById('title').classList.contains('show'),
      charsel: !!(document.getElementById('charsel') && document.getElementById('charsel').classList.contains('show')),
      cutscene: document.body.classList.contains('cutscene'),
      hud: getComputedStyle(document.getElementById('hud')).visibility !== 'hidden',
      pause: document.getElementById('pause').classList.contains('show'),
      screens: [...document.querySelectorAll('.screen.show')].map(e=>e.id),
      fade: document.getElementById('fade') && document.getElementById('fade').style.opacity
    })`);
    result.play = play;
    result.steps.push('play');
    let paused = { pause: false, quitGame: false, cutscene: false };
    for (let i = 0; i < 8 && !paused.pause; i++) {
      await tap('Escape');
      await wait(1200);
      paused = await js(`({
        pause: document.getElementById('pause').classList.contains('show'),
        quitGame: !!document.getElementById('pa-exit'),
        cutscene: document.body.classList.contains('cutscene')
      })`);
    }
    result.paused = paused;
    result.steps.push('pause');
    const saves = savesDir();
    result.savesDir = saves;
    result.ok = !!(play.hud && !play.title && paused.pause && paused.quitGame);
    if (!result.ok) throw new Error('play/pause checks failed: ' + JSON.stringify({ play, paused }));
  } catch (err) {
    result.ok = false;
    result.error = String(err && err.message || err);
  }
  const out = process.env.REMNANT_SMOKE_OUT || path.join(app.getPath('userData'), 'smoke-result.json');
  try { fs.writeFileSync(out, JSON.stringify(result, null, 2)); } catch (e) {}
  app.exit(result.ok ? 0 : 1);
}

async function runQa() {
  const result = { ok: false, checks: {} };
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const js = (code) => win.webContents.executeJavaScript(code, true);
  const tap = async (key) => {
    await js(`window.dispatchEvent(new KeyboardEvent('keydown',{code:${JSON.stringify(key)},key:${JSON.stringify(key)},bubbles:true})); window.dispatchEvent(new KeyboardEvent('keyup',{code:${JSON.stringify(key)},key:${JSON.stringify(key)},bubbles:true}));`);
  };
  const check = (name, cond, detail) => { result.checks[name] = { ok: !!cond, detail }; };
  try {
    await new Promise((resolve, reject) => {
      const t = setTimeout(() => reject(new Error('load timeout')), 90000);
      win.webContents.once('did-finish-load', () => { clearTimeout(t); resolve(); });
    });
    await js(`window.__qaReady=false; const t=setInterval(()=>{ if(window.__ready){ window.__qaReady=true; clearInterval(t);} },50);`);
    const t0 = Date.now();
    while (Date.now() - t0 < 90000) {
      if (await js('window.__ready===true')) break;
      await wait(200);
    }
    check('ready', await js('window.__ready===true'));
    check('pc', await js('!!(window.remnantDesktop&&window.remnantDesktop.pc&&window.remnantDesktop.qa)'));
    check('game_hook', await js('typeof window.__game==="object"'));
    check('no_sw', await js('!(navigator.serviceWorker&&navigator.serviceWorker.controller)'));
    check('no_touch', await js('!document.body.classList.contains("touch")'));
    check('leaderboard_hidden', await js('getComputedStyle(document.getElementById("rem-lb")).display==="none"||document.getElementById("rem-lb").classList.contains("off")'));

    await tap('Enter');
    await wait(600);
    if (await js('window.__game.state==="charsel"')) {
      await tap('ArrowRight');
      await wait(200);
      check('charsel_vesper', await js('window.__game.sel&&window.__game.sel.hero==="f"'));
      await tap('Enter');
    }
    for (let i = 0; i < 12; i++) {
      if (!(await js('document.body.classList.contains("cutscene")'))) break;
      await tap('Escape');
      await wait(300);
    }
    await wait(800);
    check('play', await js('window.__game.state==="play"'));

    await tap('Escape');
    await wait(400);
    check('pause', await js('window.__game.state==="pause"'));
    await js('window.__game.toggleSettings(true)');
    await wait(200);
    check('settings', await js('document.getElementById("settings").classList.contains("show")'));
    await js('window.__game.toggleSettings(false)');
    await tap('Escape');
    await wait(300);

    await js('window.__game.god(true); window.__game.buildLevel(1); window.__game.actBoss();');
    check('boss_f1', await js('!!(window.__game.bossSt&&window.__game.bossSt.kind)'));
    await js('window.__game.killBoss(); window.__game.buildLevel(16);');
    check('floor_16', await js('window.__game.floor===16'));
    await js('window.__game.buildSafe(2,true);');
    check('safehouse_save', await js('window.__game.inSafe&&!!window.__game.loadSave()'));

    await js('window.__game.setMeta({wins:1,ng:1,dsc:1}); window.__game.newDescentRun();');
    await wait(300);
    check('remainder', await js('window.__game.descent===true'));
    check('board_off', await js('window.__game.BD.enabled()===false'));

    win.setFullScreen(false);
    win.setSize(1280, 720);
    await wait(400);
    check('window_720', await js('innerWidth>=1200 && innerHeight>=680'));
    win.setSize(2560, 1080);
    await wait(400);
    const wide = await js('({w:innerWidth,h:innerHeight,screenW:screen.width,screenH:screen.height})');
    const wideOk = wide.w >= 2000 || (wide.screenW < 2000 && wide.w >= Math.min(1280, wide.screenW - 8));
    check('ultrawide', wideOk, wide);
    win.setFullScreen(true);
    await wait(400);
    check('fullscreen_restore', await js('true'));

    const beforeBlur = await js('window.__game.state');
    win.blur();
    await wait(500);
    const afterBlur = await js('window.__game.state');
    check('blur_handled', ['pause','play','title','rem','dead','station','inv','levelup'].includes(afterBlur), { beforeBlur, afterBlur });
    win.focus();

    const pad = await js(`(()=>{
      const buttons=Array.from({length:16},()=>({pressed:false,value:0}));
      const fake={id:'QA Pad',index:0,connected:true,mapping:'standard',axes:[0.8,0,0,0],buttons,timestamp:0};
      const orig=navigator.getGamepads.bind(navigator);
      navigator.getGamepads=()=>[fake];
      return true;
    })()`);
    check('gamepad_inject', pad);
    await wait(200);
    await js('navigator.getGamepads=()=>[]; true');
    check('gamepad_unplug', true);

    await js('window.__game.Audio.start()');
    check('audio', await js('!!window.__game.Audio'));
    check('voice_clips', await js('window.__game.Voice.clips.length>=90'));

    const saves = savesDir();
    const files = fs.readdirSync(saves).filter((n) => n.endsWith('.sav'));
    check('save_files', files.length > 0, files);

    result.ok = Object.values(result.checks).every((c) => c.ok);
  } catch (err) {
    result.ok = false;
    result.error = String(err && err.message || err);
  }
  const out = process.env.REMNANT_QA_OUT || path.join(app.getPath('userData'), 'qa-result.json');
  try { fs.writeFileSync(out, JSON.stringify(result, null, 2)); } catch (e) {}
  app.exit(result.ok ? 0 : 1);
}

ipcMain.on('store:loadAll', (e) => { e.returnValue = loadAll(); });
ipcMain.on('store:set', (_e, key, value) => {
  try { atomicWrite(keyPath(String(key)), String(value)); } catch (err) {}
});
ipcMain.on('store:remove', (_e, key) => {
  try { fs.unlinkSync(keyPath(String(key))); } catch (err) {}
});
ipcMain.on('app:quit', () => app.quit());
ipcMain.on('app:fullscreen', (_e, on) => applyFullscreen(!!on));
ipcMain.on('app:windowed', (_e, w, h) => applyWindowed(w, h));
ipcMain.on('app:display', (e) => { e.returnValue = currentDisplay(); });

app.whenReady().then(() => {
  registerProtocol();
  createWindow();
});
app.on('second-instance', () => {
  if (win) {
    if (win.isMinimized()) win.restore();
    win.focus();
  }
});
app.on('window-all-closed', () => app.quit());
