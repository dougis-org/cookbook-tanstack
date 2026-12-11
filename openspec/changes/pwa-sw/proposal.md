## GitHub Issues

- #764 (epic: #759, parent request #757)

## Why

- Problem statement: My CookBooks is not installable as a PWA. Chrome requires a registered service worker with a `fetch` handler (plus manifest and head wiring) before it offers the install prompt. There is also no branded fallback when a user opens the app with no network; they see the browser's dinosaur page.
- Why now / impact: Phase 1 of the PWA epic (#759). The worker is one of three pieces installability needs, alongside the manifest (#761) and head/meta wiring (#762). Phase 2 offline reading (#768) builds on this worker.
- Current vs desired behavior: Today there is no service worker, no `offline.html`, and no registration code. Desired: a minimal, hand-written `public/sw.js` that handles only navigation requests network-first and serves a precached `/offline.html` on network failure, registered once after load in production builds.
- Constraints, assumptions, edge cases:
  - App is SSR (TanStack Start + Nitro) with Better-Auth sessions and tRPC. Caching HTML or API responses risks stale pages after deploys, cross-user leakage on shared devices, and broken auth redirects. The worker must never `cache.put` navigations or API responses.
  - Third-party requests (AdSense, fonts.googleapis.com / gstatic) must never be intercepted.
  - No offline content promises in phase 1.
  - `offline.html` cannot rely on app JS or external fonts; it is self-contained.
  - Assumption: the icon used in `offline.html` is produced by #760 and referenced by a stable path; see design for the dependency.
  - Edge case: a failed same-origin navigation due to a server error (HTTP 5xx) is not a network failure and must pass through unchanged. Only a rejected `fetch` (TypeError) triggers the fallback.
  - Edge case: cache name prefix `cookbook-` is the app prefix; activation deletes other `cookbook-*` caches that are not the current version.

## Scope

### In Scope

- `public/sw.js`: install (skipWaiting, precache `/offline.html` and its icon in `cookbook-shell-v1`), activate (delete stale `cookbook-*` caches, `clients.claim()`), fetch (navigation-only, network-first, offline fallback). Version constant at top.
- A pure, unit-testable routing predicate (`shouldHandle(request)`), shared with the worker without a build step (see design).
- `public/offline.html`: self-contained branded page with "Try Again" button.
- `src/lib/pwa/register-sw.ts` plus a client-only effect in `src/routes/__root.tsx`; production-only with `VITE_ENABLE_SW=1` dev opt-in.
- `docs/pwa.md` sections: SW strategy, phase 2 update-prompt plan, kill-switch procedure (self-unregistering `sw.js`).
- Vitest, Playwright tests per the issue's test plan.

### Out of Scope (non-goals)

- Offline recipe/cookbook reading, runtime caching, background sync, push, Workbox, update-available toast.
- Manifest (#761), icon generation (#760), head/meta wiring (#762), serving headers (#765), install-button UI (#766), full E2E suite/device verification (#767).
- Manual Android device verification (tracked in #767).

## What Changes

- New static files `public/sw.js` and `public/offline.html`.
- New `src/lib/pwa/register-sw.ts` and a call from the root route's client-only effect.
- New `docs/pwa.md` service-worker and kill-switch sections (file is shared with sibling issues; see design for merge handling).
- New tests: Vitest for predicate and registration helper; Playwright against a production build.

### Capabilities

#### New Capabilities

- `pwa-service-worker`: worker lifecycle (install/activate/fetch), navigation-only network-first routing, cache hygiene, exclusions.
- `pwa-offline-fallback`: branded offline page content and behavior.
- `pwa-sw-registration`: client registration gating (prod / dev flag), error handling, non-blocking.

#### Modified Capabilities

- None.

## Risks

- Risk / impact / mitigation: Service worker bug could break all navigations for installed users. Mitigation: navigation-only scope, fall through on everything else, documented kill switch, `sw.js` served with no-cache headers by #765.
- Risk: `sw.js` served with long cache headers delays updates. Mitigation: depends on #765; design records the requirement.
- Risk: precached icon path not yet present if #760 lands later. Mitigation: install must not fail the whole worker if the optional icon is missing (see design), or implement after #760.
- Risk: Playwright coverage requires a production build and `serviceWorkers: 'allow'`; the default dev webServer will not register the worker. Mitigation: dedicated project/config using the production server.
- Risk: `docs/pwa.md` merge conflicts with sibling PRs. Mitigation: append-only dedicated sections.

## Open Questions

- Which icon path does #760 produce for the offline page (e.g. `/icons/icon-192.png`)? Needed from: #760 author; blocker for apply: no (tasks reconcile with the merged path; fallback is the existing `/logo192.png`).
- Should the kill-switch worker live as a documented snippet only, or a checked-in `public/sw-kill.js` template? Assumption: documented snippet in `docs/pwa.md`; blocker: no.

## Change Control

If scope changes after approval, update `proposal.md`, `design.md`, `specs/**/*.md`, and `tasks.md` before implementation starts.
