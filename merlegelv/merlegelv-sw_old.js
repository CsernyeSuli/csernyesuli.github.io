// Mérlegelv service worker: hálózatról frissít, internet nélkül a mentett példányt adja.
const CACHE = 'merlegelv-v1';
const FILES = ['merlegelv.html', 'merlegelv.webmanifest', 'merlegelv-192.png', 'merlegelv-512.png'];
const URLS = FILES.map(f => new URL(f, self.location).href);

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(k => k.startsWith('merlegelv-') && k !== CACHE).map(k => caches.delete(k))
  )).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = e.request.url.split(/[?#]/)[0];
  if (e.request.method !== 'GET' || !URLS.includes(url)) return;  // más oldalakhoz nem nyúl
  e.respondWith(
    fetch(e.request, { cache: 'no-cache' }).then(res => {
      if (res.ok) { const copy = res.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(url, copy))); }
      return res;
    }).catch(() => caches.match(url))
  );
});
