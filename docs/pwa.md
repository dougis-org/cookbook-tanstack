# Progressive Web App

## Web app manifest

The manifest is `public/manifest.webmanifest`, served at `/manifest.webmanifest` (it replaced the template `manifest.json`). It is linked from `<head>` (see Head tags below); the `application/manifest+json` content type comes with the serving-headers change (#765).

- `theme_color` and `background_color` are `#0f172a`, which mirrors the `dark` theme `--theme-bg` token in `design-system/tokens/colors-and-type.css`. If that token changes, update the manifest; `src/lib/__tests__/pwa-manifest.test.ts` fails on drift.
- `short_name` is "My CookBooks" (12 characters), the same as `name`. Android launchers truncate around 12 characters; the brand name fits, so no shorter variant is used. Not verified on a device (see #767).
- `start_url` is `/?source=pwa`, so installed launches can be told apart in analytics. The home route ignores the query string, so it renders like `/`. If that ever stops being true, change `start_url` to `/`.
- `id` and `scope` are `/`; all URLs are origin-relative so the manifest works on any host.
- Icons: any and maskable at 192 and 512 from `public/icons/`.

## Head tags

Built by `buildRootHead()` in `src/lib/root-head.ts` and used by `Route.head()` in `src/routes/__root.tsx`. Each tag is emitted once: manifest, `apple-touch-icon` (`/icons/apple-touch-icon.png`), svg and 32px png icons, `theme-color` (static `#0f172a`; the dynamic per-theme value is #763), `mobile-web-app-capable`, `apple-mobile-web-app-*`.

- Status bar style is `default`, not `black-translucent`: translucent draws content under the status bar with light text, which is illegible on `light-cool` and `light-warm`.
- Viewport uses `viewport-fit=cover`. Header, drawer and footer pad with `env(safe-area-inset-*)` (for example `pt-[max(1rem,env(safe-area-inset-top))]`); insets are 0 in non-notched browsers so layout is unchanged. If padding misbehaves, drop `viewport-fit=cover` as a one-line mitigation.
- Standalone navigation: the header brand link to `/` and the menu button are on every page that renders the root chrome. Print views hide chrome (`print:hidden`) as before.
- Tests: `src/lib/root-head.test.ts`, Header and Footer unit tests, `src/e2e/pwa-head.spec.ts`. Notched-device checks in all four themes are manual.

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
