const { contextBridge, ipcRenderer } = require('electron');

const snapshot = ipcRenderer.sendSync('store:loadAll') || {};

const QA = process.argv.includes('--remnant-qa');
const BENCH = process.argv.includes('--benchmark');

contextBridge.exposeInMainWorld('remnantDesktop', {
  pc: true,
  qa: QA,
  benchmark: BENCH,
  benchDone(result) {
    ipcRenderer.send('bench:done', result);
  },
  storeGet(key) {
    return Object.prototype.hasOwnProperty.call(snapshot, key) ? snapshot[key] : null;
  },
  storeSet(key, value) {
    snapshot[key] = String(value);
    ipcRenderer.send('store:set', key, snapshot[key]);
  },
  storeRemove(key) {
    delete snapshot[key];
    ipcRenderer.send('store:remove', key);
  },
  quit() {
    ipcRenderer.send('app:quit');
  },
  setFullscreen(on) {
    ipcRenderer.send('app:fullscreen', !!on);
  },
  setWindowed(width, height) {
    ipcRenderer.send('app:windowed', width | 0, height | 0);
  },
  getDisplay() {
    return ipcRenderer.sendSync('app:display');
  },
  onDisplay(cb) {
    ipcRenderer.on('app:display', (_e, info) => {
      try { cb(info); } catch (err) {}
    });
  }
});
