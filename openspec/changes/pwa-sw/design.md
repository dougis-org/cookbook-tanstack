## Context

- Static, hand-written worker in `public/` (served at `/sw.js`, scope `/`); Nitro serves `public/` as-is. No Vite plugin involved (plugin order in `vite.config.ts` stays untouched).
- Registration lives in `src/lib/pwa/register-sw.ts`, called from a client-only `useEffect` in `src/routes/__root.tsx` (alongside `RouterIdleMarker`).
- Theme storage key `cookbook-theme` (`src/contexts/ThemeContext.tsx`) is readable by a tiny inline script in `offline.html`; same-origin localStorage is available to a precached page.
- Playwright's default webServer is `npm run dev` (non-CI) which does not register the worker; SW E2E needs the Nitro production server (`node .output/server/index.mjs`).

Sibling dependencies (parallel proposals; all PWA epic #759):

- #760 icons: provides the icon precached for the offline page. Until it merges, the existing `public/logo192.png` is the fallback path. Final path to be reconciled at apply.
- #761 manifest and #762 head wiring: installability needs all three; this change alone does not make the app installable. No code coupling.
- #765 serving headers: MUST ship with this change. `/sw.js` needs `Cache-Control: no-cache` (and `Service-Worker-Allowed` not required at scope `/`); without it browsers may serve a stale worker. This change does not modify headers.
- #766 install entry point depends on this worker; #767 owns E2E suite/docs finalization. `docs/pwa.md` is created/edited by several siblings: this change only adds its own headed sections ("Service worker", "Kill switch") and creates the file if absent.

## Goals / Non-Goals

- Goals: worker logic unit-testable without a build step; zero runtime caching beyond the shell cache.
- Non-goals: see proposal.

## Decisions

### Decision 1: Navigation-only network-first worker

- Chosen: `fetch` handler calls `respondWith` only when `shouldHandle(request)` is true: `request.mode === 'navigate'`, method GET, same-origin. Handler: `fetch(request).catch(() => caches.match('/offline.html'))`. Everything else returns without `respondWith`. Alternatives: Workbox / stale-while-revalidate (rejected: stale SSR HTML, auth leakage).
- Proposal element addressed: SW fetch scope, no caching of pages/API.
- Requirements: functional: only network rejection triggers fallback; HTTP error responses pass through. Non-functional: no `cache.put` anywhere except install precache. `/api/*` and `/_server*` are cross-checked by path even for navigations (a navigation to them also falls through).
- Testability: spec `pwa-service-worker` scenarios "Navigation falls back offline", "Non-navigation requests untouched", "Server errors pass through".

### Decision 2: Shell cache versioning and cleanup

- Chosen: `const VERSION = 'v1'; const CACHE = 'cookbook-shell-' + VERSION`. Install: `skipWaiting()` plus `cache.addAll([OFFLINE_URL, ICON_URL])`. Activate: delete every key starting with `cookbook-` that is not `CACHE`, then `clients.claim()`. Precache of the icon is added individually so a missing icon does not abort install; `/offline.html` failure does abort.
- Proposal element: version constant, old cache removal.
- Testability: scenarios "Stale caches removed on activate", "Install precaches only offline assets".

### Decision 3: Testable predicate without a build step

- Chosen: define `shouldHandle(request, origin)` as a plain function in `sw.js`, and end the file with `if (typeof module !== 'undefined') module.exports = { shouldHandle, ... }` (inert in a worker). Vitest loads it via `createRequire`/dynamic import of the file and runs lifecycle handlers against a fake `self`. Alternative: separate `importScripts` file (rejected: extra file, extra byte-check surface).
- Proposal element: pure predicate and Vitest plan.
- Testability: Vitest unit cases; the predicate and the real file are the same code.

### Decision 4: Self-contained offline page, theme handling

- Chosen: inline CSS using hard-coded values mirroring tokens (default dark `#0f172a` bg); a tiny inline script reads `localStorage['cookbook-theme']` in try/catch and sets a `data-theme` attribute (dark, dark-greens, light-cool, light-warm palettes inline), falling back to `prefers-color-scheme` only when no stored theme exists. Documented in an HTML comment. Brand "My CookBooks", heading "You're offline", copy "Check your connection and try again.", button "Try Again" calling `location.reload()`. No external fonts/scripts, no emoji; system font stack (Fraunces unavailable offline).
- Proposal element: offline page; design-system voice rules (`design-system/CLAUDE.md`). Note: the CSP/no-external rule; also use the neutral classnames, no `ad-`/`promo-` prefixes.
- Testability: scenarios in `pwa-offline-fallback`; Playwright offline test.

### Decision 5: Registration gating and kill switch

- Chosen: `registerServiceWorker()` exported from `src/lib/pwa/register-sw.ts`; returns early unless `'serviceWorker' in navigator` and (`import.meta.env.PROD` or `VITE_ENABLE_SW === '1'`); registers on `load` (immediately if `document.readyState === 'complete'`); `.catch(console.error)`-style logging; never awaited by render. Kill switch: doc-only snippet for a `sw.js` that calls `self.registration.unregister()` and deletes all caches. Phase 2 update flow (prompt to reload on `waiting`) documented only.
- Proposal element: registration, update flow, kill switch.
- Testability: Vitest with mocked `navigator.serviceWorker` and `import.meta.env` stubbing (`vi.stubEnv`).

### Decision 6: Playwright on a production server

- Chosen: dedicated Playwright project (or spec using a separate config) running against the Nitro production build, `serviceWorkers: 'allow'`, in CI where `.output` already exists. Asserts `caches.keys()` equals `['cookbook-shell-v1']` and entries are only offline assets; asserts requests to `/api/*` are not served by the worker. Locally requires `npm run build` first. Overlap with #767 (E2E suite) is limited to this spec file.
- Testability: spec scenario "No authenticated content in Cache Storage".

## Risks / Trade-offs

- Offline page uses system fonts, so it differs slightly from the app look; accepted to stay self-contained.
- `skipWaiting` + `clients.claim` can swap the worker under an open page; safe because the worker holds no state beyond the shell cache. Revisit in phase 2 when runtime caching arrives.
- Exposing `module.exports` from a classic worker script: benign guard, covered by a test that the file still parses as a classic script (no ESM syntax).

## Rollback / Mitigation

- Trigger: navigation failures or stale-worker reports in production. Steps: deploy the self-unregistering `sw.js` from `docs/pwa.md`; users' workers update on next navigation (requires #765 no-cache headers), clear caches and unregister. Remove the registration call afterward if needed. No data migration. Verify: DevTools Application panel shows no worker and no `cookbook-*` caches.

## Operational Blocking Policy

- If CI checks (including quality gates and coverage) fail: fix in code, never waive or lower; at most two fix iterations then escalate to the user.
- If security checks fail: treat as blocking; do not merge. Pay particular attention to any finding about cache contents or open scopes.
- If required reviews are blocked/stale: re-request review; escalate to the repo owner after 2 business days.
- Escalation path and timeout: user (repo owner) decides; the change must not merge ahead of #765 headers (ships together or after).

## Open Questions

- Final icon path from #760 (see proposal). Non-blocking.
- Should `docs/pwa.md` creation be owned by whichever sibling merges first? Assumption: yes; each PR appends its own sections and rebases.
