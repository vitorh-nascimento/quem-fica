/* Quem Fica: funciona sem internet.
   Com internet, os arquivos vêm sempre atualizados; sem ela, vêm do cache.
   Ao mudar a lista abaixo, suba VERSION. */
const VERSION = 'qf-v36';
const SHELL = [
  '/', '/index.html', '/privacidade', '/termos', '/guia', '/styles.css', '/app.js', '/movimento.js', '/palavroes.js', '/cloud.js', '/firebase-config.js', '/manifest.webmanifest',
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
  if (['/privacidade.html', '/termos.html', '/guia.html'].includes(url.pathname)) return; // o servidor redireciona pra versão sem .html
  // qualquer endereço abre o app, menos a política de privacidade, os termos e o guia, que são páginas à parte
  const key = req.mode !== 'navigate' ? req : ['/privacidade', '/termos', '/guia'].includes(url.pathname) ? url.pathname : '/';
  // fontes e ícones não mudam: cache primeiro. O resto vem da rede, pra versão nova aparecer na hora;
  // sem internet (ou com sinal ruim por mais de 3 s) usa o que está guardado.
  const fixo = /^\/(fonts|icons)\//.test(url.pathname);
  e.respondWith(caches.open(VERSION).then(async cache => {
    const hit = await cache.match(key);
    if (hit && fixo) return hit;
    const net = fetch(req.url, { cache: 'no-cache' }).then(res => {
      if (res.ok) cache.put(key, res.clone());
      return res;
    });
    if (!hit) return net;
    return Promise.race([net, new Promise(r => setTimeout(r, 3000, hit))]).then(r => r.ok ? r : hit, () => hit);
  }));
});

// aviso no celular (Firebase Cloud Messaging). A função manda só "data": { title, body, url }.
self.addEventListener('push', e => {
  let m = {}; try { m = e.data.json(); } catch (err) {}
  const d = m.data || m;
  e.waitUntil(self.registration.showNotification(d.title || 'Quem Fica', { body: d.body || '', icon: '/icons/icon-192.png', data: d.url || '/' }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true })
    .then(l => l.length ? l[0].focus() : self.clients.openWindow(e.notification.data || '/')));
});
