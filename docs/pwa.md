# Progressive Web App

## Service worker

The worker is a static, hand-written classic script at `public/sw.js`, served at `/sw.js` with scope `/`. It is registered by `src/lib/pwa/register-sw.ts`, called from the client-only `ServiceWorkerRegistrar` in `src/routes/__root.tsx`.

- Registers after window `load`, only in production builds (or in dev with `VITE_ENABLE_SW=1`). Registration errors are logged, never thrown.
- `install`: calls `skipWaiting()` and precaches only `/offline.html` and `/logo192.png` into `cookbook-shell-v1`. A missing icon does not abort install.
- `activate`: deletes every `cookbook-*` cache that is not the current version, then `clients.claim()`.
- `fetch`: handles only same-origin GET navigations outside `/api/*` and `/_server*`. It is network-first; the cached `/offline.html` is returned only when the network request rejects. HTTP errors (such as 500) pass through. Everything else (non-GET, cross-origin, AdSense, fonts, API, assets) is not intercepted.
- Nothing is written to Cache Storage after install, so no pages or authenticated content are cached.
- Bump `VERSION` in `public/sw.js` when the shell assets change; old caches are removed on activate.
- Tests: `src/lib/pwa/__tests__/` (Vitest) and `src/e2e/pwa-service-worker.spec.ts` (Playwright, production server). Locally run `npm run build`, start `node .output/server/index.mjs`, then `SW_E2E=1 npx playwright test src/e2e/pwa-service-worker.spec.ts`.

### Serving headers (issue #765)

`/sw.js` MUST be served with `Cache-Control: no-cache` so browsers pick up new workers. Issue #765 owns the header configuration; this change does not modify headers and must ship together with, or after, #765.

### Phase 2: update prompt (not implemented)

When runtime caching arrives, replace `skipWaiting` with a prompt: detect a registration in the `waiting` state, show an "Update available" banner, and on confirm post a message that triggers `skipWaiting()`, then reload on `controllerchange`.

## Kill switch

If the worker misbehaves in production, deploy this as `public/sw.js`. Clients fetch it on the next navigation (needs the `no-cache` header above), delete all caches and unregister:

```js
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.map((key) => caches.delete(key))))
      .then(() => self.registration.unregister()),
  )
})
```

Verify in DevTools, Application panel: no service worker and no `cookbook-*` caches. Remove the registration call afterward if needed.
