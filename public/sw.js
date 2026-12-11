/* My CookBooks service worker.
 * Minimal and safe: precaches only the offline shell and serves it when a
 * same-origin navigation fails because the network is unavailable.
 * It never caches pages, API responses or any authenticated content.
 * Classic script (no ESM): do not add import/export statements.
 */
var VERSION = 'v1'
var CACHE_PREFIX = 'cookbook-'
var CACHE = CACHE_PREFIX + 'shell-' + VERSION
var OFFLINE_URL = '/offline.html'
var ICON_URL = '/logo192.png'

function shouldHandle(request, origin) {
  if (request.method !== 'GET' || request.mode !== 'navigate') return false
  var url = new URL(request.url)
  if (url.origin !== origin) return false
  if (url.pathname === '/api' || url.pathname.indexOf('/api/') === 0) return false
  if (url.pathname.indexOf('/_server') === 0) return false
  return true
}

self.addEventListener('install', function (event) {
  self.skipWaiting()
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      // The offline page is required; the icon is best effort.
      return cache.add(OFFLINE_URL).then(function () {
        return cache.add(ICON_URL).catch(function () {})
      })
    }),
  )
})

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches
      .keys()
      .then(function (keys) {
        return Promise.all(
          keys
            .filter(function (key) {
              return key.indexOf(CACHE_PREFIX) === 0 && key !== CACHE
            })
            .map(function (key) {
              return caches.delete(key)
            }),
        )
      })
      .then(function () {
        return self.clients.claim()
      }),
  )
})

self.addEventListener('fetch', function (event) {
  if (!shouldHandle(event.request, self.location.origin)) return
  event.respondWith(
    fetch(event.request).catch(function () {
      return caches.match(OFFLINE_URL)
    }),
  )
})

if (typeof module !== 'undefined') {
  module.exports = { shouldHandle: shouldHandle, CACHE: CACHE, OFFLINE_URL: OFFLINE_URL, ICON_URL: ICON_URL }
}
