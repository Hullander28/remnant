// REMNANT · THE REMAINDER leaderboard client. Never throws; every call resolves with {ok,...}. Offline = queue + message.
export const VERSION = '20261213t';
const DEFAULT_URL = 'https://remnant-board.netlify.app';
const DEV_KEY = 'remnant.dev.v1', QUEUE_KEY = 'remnant.dq.v1', CACHE_KEY = 'remnant.lbc.v1';
let base = DEFAULT_URL, test = false;
const ls = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } } };
export function config(o) { o = o || {}; test = !!o.test; if (o.url === 'off') base = ''; else if (o.url) base = String(o.url).replace(/\/+$/, ''); else base = DEFAULT_URL; }
export const isTest = () => test;
export const enabled = () => !!base;
export function devId() { let d = ls.get(DEV_KEY); if (!d || !/^[a-f0-9]{16,40}$/.test(d)) { const a = new Uint8Array(16); crypto.getRandomValues(a); d = [...a].map(b => b.toString(16).padStart(2, '0')).join(''); ls.set(DEV_KEY, d); } return d; }
async function call(path, opt, ms) {
  if (!base) return { ok: false, err: 'offline' };
  const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null; const to = setTimeout(() => { try { ctl && ctl.abort(); } catch (e) {} }, ms || 7000);
  try {
    const r = await fetch(base + path, { ...(opt || {}), signal: ctl ? ctl.signal : undefined, cache: 'no-store' });
    let j = null; try { j = await r.json(); } catch (e) {}
    if (j && typeof j === 'object') { j.status = r.status; if (!r.ok && j.ok !== false) j.ok = false; return j; }
    return { ok: false, err: 'http' + r.status, status: r.status };
  } catch (e) { return { ok: false, err: (e && e.name === 'AbortError') ? 'timeout' : 'offline' }; }
  finally { clearTimeout(to); }
}
const post = (path, body, ms) => call(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }, ms);
export const ticket = (hero) => post('/api/ticket', { dev: devId(), hero: hero === 'f' ? 'f' : 'm', v: VERSION, test }, 5000);
export const submit = (p) => post('/api/submit', p, 9000);
// ---- offline queue ----
export function queue() { try { const q = JSON.parse(ls.get(QUEUE_KEY) || '[]'); return Array.isArray(q) ? q : []; } catch (e) { return []; } }
function saveQueue(q) { ls.set(QUEUE_KEY, JSON.stringify(q.slice(-8))); }
export function enqueue(p) { const q = queue().filter(x => x.tk !== p.tk); q.push({ ...p, at: Date.now() }); saveQueue(q); return q.length; }
const HARD = new Set([400, 403, 409, 410, 413]);
let flushing = false;
// try every queued submission; returns {sent, left, last}
export async function flush() {
  if (flushing) return { sent: 0, left: queue().length, last: null, busy: true }; flushing = true;
  let sent = 0, last = null;
  try {
    let q = queue();
    for (const it of q.slice()) {
      if (Date.now() - it.at > 14 * 86400000) { q = q.filter(x => x !== it && x.tk !== it.tk); saveQueue(q); continue; }
      const { at, ...p } = it; const r = await submit(p);
      if (r.ok) { sent++; last = r; q = queue().filter(x => x.tk !== it.tk); saveQueue(q); }
      else if (r.status && HARD.has(r.status)) { q = queue().filter(x => x.tk !== it.tk); saveQueue(q); }
      else break; // offline / 5xx / rate limit: keep the rest for later
    }
  } catch (e) {}
  flushing = false; return { sent, left: queue().length, last };
}
// ---- leaderboard fetch (cached copy for offline display) ----
export async function top(period, hero) {
  const p = period === 'all' ? 'all' : 'week', h = hero === 'm' || hero === 'f' ? hero : 'a';
  const r = await call('/api/top?p=' + p + '&h=' + h + '&dev=' + devId() + (test ? '&test=1' : ''), {}, 7000);
  let cache = {}; try { cache = JSON.parse(ls.get(CACHE_KEY) || '{}') || {}; } catch (e) {}
  const key = (test ? 't' : 'l') + p + h;
  if (r.ok && Array.isArray(r.rows)) { cache[key] = { rows: r.rows, me: r.me, total: r.total, at: Date.now() }; ls.set(CACHE_KEY, JSON.stringify(cache)); return r; }
  const c = cache[key]; if (c) return { ok: true, cached: true, rows: c.rows, me: c.me, total: c.total, at: c.at, err: r.err };
  return { ok: false, err: r.err || 'offline' };
}
