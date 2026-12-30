const { app, BrowserWindow, ipcMain, protocol, net, screen } = require('electron');
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');

const APP_ID = 'com.crucibleworks.remnant';
const KEY_RE = /^[a-zA-Z0-9._-]{1,80}$/;
const SMOKE = process.env.REMNANT_SMOKE === '1';
if (SMOKE) {
  app.commandLine.appendSwitch('ignore-gpu-blocklist');
  app.commandLine.appendSwitch('use-gl', 'angle');
  app.commandLine.appendSwitch('use-angle', 'swiftshader');
  app.commandLine.appendSwitch('enable-unsafe-swiftshader');
}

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

function currentDisplay() {
  if (!win) return displayState;
  const b = win.getBounds();
  displayState = {
    fullscreen: win.isFullScreen(),
    width: b.width,
    height: b.height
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
    const { width, height } = displayState;
    if (width >= 640 && height >= 480) win.setSize(width, height);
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
    return net.fetch(pathToFileURL(file).href, { bypassCustomProtocolHandlers: true }).then((res) => {
      const headers = new Headers(res.headers);
      headers.set('content-type', mimeFor(file));
      headers.set('cache-control', 'no-store');
      return new Response(res.body, { status: res.status, headers });
    }).catch(() => new Response('Not found', { status: 404 }));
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
      backgroundThrottling: false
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
    }
    if (app.isPackaged && (input.key === 'F12' || (input.control && input.shift && (input.key === 'I' || input.key === 'J')))) {
      e.preventDefault();
    }
  });
  win.loadURL('remnant://game/index.html');
  if (SMOKE) runSmoke();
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
