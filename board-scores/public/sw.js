// Offline support: answer from the cache, refresh it in the background, so an update shows at the next launch.
const CACHE = 'board-scores-v1'
const FILES = [
  './',
  'index.html',
  'app.js',
  'style.css',
  'manifest.webmanifest',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/maskable-512.png',
  'fonts/alegreya-sans-400.woff2',
  'fonts/alegreya-sans-700.woff2',
  'fonts/alegreya-sans-800.woff2',
  'fonts/germania-one-400.woff2',
  'fonts/lilita-one-400.woff2',
  'fonts/nunito-400.woff2',
  'fonts/nunito-700.woff2',
  'fonts/nunito-800.woff2',
]

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches
      .open(CACHE)
      .then((c) => c.addAll(FILES))
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (e) => {
  // The origin is shared with the showcase site: only remove our own old caches.
  e.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k.startsWith('board-scores-') && k !== CACHE).map((k) => caches.delete(k))),
      )
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return
  e.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const cached = await cache.match(e.request, { ignoreSearch: true })
      const fresh = fetch(e.request).then((res) => {
        if (res.ok) return cache.put(e.request, res.clone()).then(() => res)
        return res
      })
      if (!cached) return fresh
      e.waitUntil(fresh.catch(() => {}))
      return cached
    }),
  )
})
