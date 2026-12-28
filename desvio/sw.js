/* Troca o service worker do app antigo: apaga a cópia guardada e se desliga. Sem isso, o celular abriria a versão velha pra sempre. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('qf-')).map(k => caches.delete(k)))).then(() => self.registration.unregister())));
