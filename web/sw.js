/* Quem Fica: funciona sem internet.
   Arquivos do app vêm do cache na hora e são atualizados em segundo plano
   (stale-while-revalidate). Ao mudar a lista abaixo, suba VERSION. */
const VERSION = 'qf-v7';
const SHELL = [
  '/', '/index.html', '/styles.css', '/app.js', '/cloud.js', '/firebase-config.js', '/manifest.webmanifest',
  '/icons/icon.svg', '/icons/icon-192.png', '/icons/apple-touch-icon.png',
  '/fonts/barlow-latin-400-normal.woff2', '/fonts/barlow-latin-500-normal.woff2',
  '/fonts/barlow-latin-600-normal.woff2', '/fonts/barlow-latin-700-normal.woff2',
  '/fonts/barlow-condensed-latin-600-normal.woff2', '/fonts/barlow-condensed-latin-700-normal.woff2',
  '/fonts/barlow-condensed-latin-800-normal.woff2'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET') return;
  // SDK do Firebase: arquivos versionados na URL, então cache permanente.
  if (url.hostname === 'www.gstatic.com' && url.pathname.startsWith('/firebasejs/')) {
    e.respondWith(caches.open(VERSION).then(async cache =>
      (await cache.match(req)) || fetch(req).then(res => { if (res.ok) cache.put(req, res.clone()); return res; })));
    return;
  }
  if (url.origin !== location.origin || url.pathname.startsWith('/__/')) return; // /__/ é o login do Google
  const key = req.mode === 'navigate' ? '/' : req;
  e.respondWith(caches.open(VERSION).then(async cache => {
    const hit = await cache.match(key);
    const net = fetch(req).then(res => {
      if (res.ok) cache.put(key, res.clone());
      return res;
    }).catch(() => hit);
    return hit || net;
  }));
});
