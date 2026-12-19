/* Offline copy of the admin page. Network first, so updates arrive on the next open; the saved copy
 * is used when the network fails, answers with an error, or takes over 3 s (weak signal at the door). */
const CACHE = 'doorknob';
const FILES = ['./', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)));
});
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  const key = url.pathname.replace(/index\.html$/, '');
  const fresh = fetch(e.request).then(async r => {
    if (r.ok) await (await caches.open(CACHE)).put(key, r.clone());
    return r;
  });
  e.waitUntil(fresh.catch(() => {}));
  e.respondWith(caches.match(key).then(saved => !saved ? fresh : Promise.race([
    fresh.then(r => r.ok ? r : saved, () => saved),
    new Promise(done => setTimeout(done, 3000, saved)),
  ])));
});
