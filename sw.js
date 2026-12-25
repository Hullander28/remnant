// Remnant service worker — PWA offline shell (v20261224c)
// HTML / JS / CSS / navigations: NETWORK-FIRST (fresh code after every update, cache only as offline fallback).
// Static images / audio / fonts / video: STALE-WHILE-REVALIDATE (fast from cache, refreshed in the background).
const CACHE = 'remnant-v20261224c';
const PREFIX = 'remnant-';
const CORE = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./game.css",
  "./src/main.js",
  "./vendor/three.module.min.js",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/apple-touch-icon.png"
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => Promise.all(CORE.map((u) => cache.add(new Request(u, { cache: 'reload' })).catch(() => {}))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

const STATIC_RE = /\.(?:png|jpe?g|webp|gif|svg|ico|mp3|ogg|wav|m4a|aac|ttf|otf|woff2?|mp4|webm)$/i;
const CODE_RE = /\.(?:html?|js|mjs|css|webmanifest|json)$/i;

async function networkFirst(req, isNav) {
  const cache = await caches.open(CACHE);
  try {
    const res = await fetch(req);
    if (res && res.ok && res.status === 200) cache.put(isNav ? './index.html' : req, res.clone()).catch(() => {});
    return res;
  } catch (err) {
    const hit = (await cache.match(req)) || (await cache.match(req, { ignoreSearch: true })) ||
      (isNav ? ((await cache.match('./index.html')) || (await cache.match('./'))) : null);
    return hit || Response.error();
  }
}

async function staleWhileRevalidate(req) {
  const cache = await caches.open(CACHE);
  const hit = (await cache.match(req)) || (await cache.match(req, { ignoreSearch: true }));
  const update = fetch(req).then((res) => {
    if (res && res.ok && res.status === 200) cache.put(req, res.clone()).catch(() => {});
    return res;
  }).catch(() => null);
  if (hit) { update.catch(() => {}); return hit; }
  const res = await update;
  return res || Response.error();
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (req.headers.has('range')) return; // let the browser handle media range requests natively
  const path = url.pathname;
  const isNav = req.mode === 'navigate';
  if (isNav || CODE_RE.test(path) || path.endsWith('/')) {
    event.respondWith(networkFirst(req, isNav));
  } else if (STATIC_RE.test(path)) {
    event.respondWith(staleWhileRevalidate(req));
  } else {
    event.respondWith(networkFirst(req, false));
  }
});
