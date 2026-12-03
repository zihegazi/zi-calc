
const CACHE = 'zi-calc-v26.12.3';
const ASSETS = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './maskable-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE)
      .then(c => c.addAll(ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(k => k.startsWith('zi-calc-') && k !== CACHE)
          .map(k => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // External currency requests go directly to the network.
  if (url.origin !== location.origin) return;

  // Network-first navigation, with this app's cache as fallback.
  if (req.mode === 'navigate') {
    e.respondWith(
      caches.open(CACHE).then(cache =>
        fetch(req).then(res => {
          if (res.ok) {
            cache.put('./index.html', res.clone()).catch(() => {});
          }
          return res;
        }).catch(() => cache.match('./index.html'))
      )
    );
    return;
  }

  e.respondWith(
    caches.open(CACHE).then(cache =>
      cache.match(req).then(hit =>
        hit || fetch(req).then(res => {
          if (res.ok) {
            cache.put(req, res.clone()).catch(() => {});
          }
          return res;
        })
      )
    )
  );
});
