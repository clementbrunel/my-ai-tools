// Offline support. Each version has its own complete cache, so files of two versions never mix. A new version is
// downloaded in the background and used once every window of the old one is closed.
// scripts/build-sw.mjs writes FILES (everything in dist/) and VERSION (a hash of their content).
const VERSION = '__VERSION__'
const CACHE = 'board-scores-' + VERSION
const FILES = ['./', '__FILES__']

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))))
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
    caches
      .open(CACHE)
      .then((c) => c.match(e.request, { ignoreSearch: true }))
      .then((cached) => cached || fetch(e.request)),
  )
})
