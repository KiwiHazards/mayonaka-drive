// The website version only (js/phone.js starts it): plays without a connection. Always asks the network first, so nobody is kept on an old version;
// the copy is used when there is no answer.
const NAME = 'mayonaka';
/** Only the game's own files and its font are ever stored: never an answer from anywhere else, such as GitHub's API (js/sync.js) */
const ours = u => u.origin === location.origin || /^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || !ours(u)) return;
  e.respondWith(
    (async () => {
      const box = await caches.open(NAME);
      try {
        const r = await fetch(e.request);
        if (r.ok && r.status === 200) e.waitUntil(box.put(e.request, r.clone()).catch(() => {}));
        return r;
      } catch (x) {
        const kept = await box.match(e.request, { ignoreSearch: true, ignoreVary: true });
        if (kept) return kept;
        throw x;
      }
    })(),
  );
});
// The first visit loads before this is in place: the page tells what it used
self.addEventListener('message', e => {
  if (!Array.isArray(e.data)) return;
  const list = e.data.filter(u => ours(new URL(u, location.href)));
  e.waitUntil(caches.open(NAME).then(box => Promise.allSettled(list.map(async u => (await box.match(u)) || box.add(u)))));
});
