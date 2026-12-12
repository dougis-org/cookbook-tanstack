# Progressive Web App

My CookBooks is installable and shows a branded offline page when a navigation fails. The implementation is deliberately minimal: a hand-written service worker, no Workbox, no runtime caching. Nothing authenticated or dynamic is ever cached.

## File map

| Concern | Path |
| --- | --- |
| Manifest | `public/manifest.webmanifest` |
| Service worker | `public/sw.js` |
| Offline fallback | `public/offline.html` |
| Icons | `public/icons/` (plus `public/apple-touch-icon.png`, `logo192.png`) |
| Icon generator | `scripts/generate-pwa-icons.mjs` |
| SW registration | `src/lib/pwa/register-sw.ts`, `src/components/pwa/ServiceWorkerRegistrar.tsx` |
| Install button | `src/components/pwa/InstallAppButton.tsx`, `src/lib/pwa/useInstallPrompt.ts` |
| Head tags | `src/lib/root-head.ts` |
| Theme-color map | `src/lib/theme-colors.ts` |
| Serving headers | `src/lib/pwa-headers.ts` |

## Icon regeneration

Run `npm run icons:generate` to rebuild everything under `public/icons/` and the apple-touch icon from the source mark. Commit the outputs; `src/__tests__/generate-pwa-icons.test.ts` checks them.

## Theme color mirroring

Browser-chrome colors are mirrored from `--theme-bg` in `design-system/tokens/colors-and-type.css`: the manifest uses the `dark` value, and `src/lib/theme-colors.ts` holds one value per theme and updates the `theme-color` meta when the theme changes. Unit tests fail on drift. If you change a theme background, update both places.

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

### Serving headers

Configured in `src/lib/pwa-headers.ts` (tested by `src/e2e/pwa-headers.spec.ts`). These must hold for the worker to update and for the kill switch to work:

- `/sw.js`: `Cache-Control: no-cache` so browsers pick up new workers and a JavaScript content type.
- `/manifest.webmanifest`: `Content-Type: application/manifest+json`.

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

Requirements: `/sw.js` must keep `Cache-Control: no-cache` (see Serving headers) or clients will not fetch the replacement. To remove the worker by hand in one browser, use DevTools, Application, Service workers, Unregister, then Storage, Clear site data.

Verify in DevTools, Application panel: no service worker and no `cookbook-*` caches. Remove the registration call afterward if needed.

## Cache version bump

Edit `VERSION` in `public/sw.js` whenever `offline.html` or the precached icon changes. The new worker installs, `activate` deletes older `cookbook-*` caches. Without a bump, returning users keep the old shell.

## Testing

- Unit: `src/lib/pwa/__tests__/`, `src/lib/__tests__/pwa-*.test.ts`, `src/components/pwa/__tests__/`.
- E2E (Playwright, `src/e2e/pwa-*.spec.ts`): manifest, head tags, theme-color, headers, install button, and the service worker lifecycle, offline fallback and Cache Storage contents.
- The Playwright config sets `serviceWorkers: "block"` for every spec. Only `pwa-service-worker.spec.ts` opts in with `test.use({ serviceWorkers: 'allow' })`, and it needs a production server (CI, or `SW_E2E=1` locally). `pwa-sw-isolation.spec.ts` asserts the default stays blocked. Do not enable the worker in other specs: it would serve offline pages and caches into unrelated tests.
- If you start the production server locally on another port, set `APP_PORT` for Playwright.

## Lighthouse installability

`npm run lighthouse:pwa` runs Lighthouse 11 (pinned; v12 removed the PWA category) against `APP_URL` (default `http://localhost:3000`) and fails unless the `installable-manifest` audit passes. CI runs it as the `lighthouse-pwa` job with `continue-on-error: true`; it is not a required check, so read its job log. It needs Chrome and a running production server.

## Extension guide

- Runtime caching: add a new cache name under the `cookbook-` prefix so activate cleanup covers it, never cache `/api/`, `/_server*` or authenticated HTML, and replace `skipWaiting` with the update prompt described above.
- Push notifications or share target: add `share_target` to the manifest and handle it in a normal route; push needs a subscription endpoint and a `push` handler in `sw.js`. Neither exists today.
- Keep `sw.js` a classic script (no `import`/`export`).

## Manual verification checklist

Not automated. A person with the devices must run these and record a result per item in the PR or issue, noting device limitations.

- [ ] Android Chrome: install prompt or menu install, launches standalone, icon is maskable-safe, short name not truncated.
- [ ] iOS Safari: Add to Home Screen, apple-touch-icon shown, status bar legible, safe-area padding on a notched device.
- [ ] Desktop Chrome and Edge: install from the address bar, standalone window works, install button appears.
- [ ] All four themes (`dark`, `dark-greens`, `light-cool`, `light-warm`) in standalone mode: theme-color matches, content legible.
- [ ] Auth flow in standalone: login, register, logout, session persists.
- [ ] Ads, tier-gated surfaces and print views are unaffected by the worker.
- [ ] Lighthouse on the production URL: `APP_URL=https://<production-host> npm run lighthouse:pwa` passes.
- [ ] Kill switch exercised once in a preview deployment: deploy the self-unregistering `sw.js` below, reload, confirm no registration and no `cookbook-*` caches.
