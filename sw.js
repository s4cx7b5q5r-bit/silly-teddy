/* Keeps a copy of the game so it still opens without internet. Online, the newest version always wins. */
const STORE = 'silly-teddy';
self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(STORE).then(c => c.addAll(['./', 'icon.png'])));
});
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  const mine = url.href.startsWith(self.registration.scope);
  const font = /^fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if (e.request.method !== 'GET' || !(mine || font)) return;
  const saved = () => caches.open(STORE).then(c => c.match(e.request, { ignoreSearch: mine }));
  const fresh = fetch(e.request, mine ? { cache: 'no-cache' } : {}).then(r => {
    if (r.ok || r.type === 'opaque') {
      const copy = r.clone();
      e.waitUntil(caches.open(STORE).then(c => c.put(mine ? url.origin + url.pathname : e.request, copy)));
    }
    return r;
  });
  const slow = new Promise(done => setTimeout(done, 4000)).then(saved).then(r => r || fresh);
  e.respondWith(Promise.race([fresh, slow]).catch(() => saved().then(r => r || Response.error())));
});
