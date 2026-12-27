// Offline support. Each version has its own complete cache, so files of two versions never mix. A new version is
// downloaded in the background and used once every window of the old one is closed.
// VERSION is a hash of FILES, written by `npm run stamp` and checked by the tests.
const VERSION = '74b27705b48e'
const CACHE = 'board-scores-' + VERSION
const FILES = [
  './',
  'index.html',
  'app.js',
  'dom.js',
  'merge.js',
  'rules.js',
  'vendor/htm.js',
  'vendor/htm.LICENSE.txt',
  'style.css',
  'manifest.webmanifest',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/maskable-512.png',
  'fonts/alegreya-sans-400.woff2',
  'fonts/alegreya-sans-700.woff2',
  'fonts/alegreya-sans-800.woff2',
  'fonts/germania-one-400.woff2',
  'fonts/josefin-sans-700.woff2',
  'fonts/lilita-one-400.woff2',
  'fonts/nunito-400.woff2',
  'fonts/nunito-700.woff2',
  'fonts/nunito-800.woff2',
]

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
