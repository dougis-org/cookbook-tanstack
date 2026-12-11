## GitHub Issues

- #765 (epic: #759)

## Why

- Problem statement: the PWA files (`/sw.js`, `/manifest.webmanifest`, `/offline.html`, `/icons/*`) are plain files in `public/`. Nitro serves them with whatever default headers it emits, and the app's request middleware (`src/start.ts` domain redirect) and auth route guards sit in the same server. Service workers and manifests have strict delivery rules; getting them wrong produces stale workers that are hard to diagnose and unfixable without user action.
- Why now / impact: sibling issues deliver the files themselves (manifest, service worker, icons, offline page). Without a header contract and an automated test, those PRs can merge and still ship a broken or sticky PWA on Fly.io.
- Current vs desired behavior:
  - Current: no `routeRules` / `nitro.config.*`; `vite.config.ts` calls `nitro()` with no options; only `/assets/**` has an explicit `cache-control` (immutable, via Nitro's built-in rule). Other `public/` files get Nitro's static-handler defaults (validators, no explicit `Cache-Control`; to be confirmed on a build). `public/manifest.json` exists today under a different name and content-type than the issue requires.
  - Desired: each PWA path returns HTTP 200, no redirect, no auth, with the exact `Content-Type` and `Cache-Control` below, enforced by config and by an automated test against the production build.
- Constraints, assumptions, edge cases:
  - Deploy target is Fly.io via Nitro (`node .output/server/index.mjs`), HTTPS forced by `fly.toml` (`force_https = true`); localhost is a secure-context exemption for dev.
  - No CSP is set anywhere in the repo today (grep of `src`, `vite.config.ts`, `fly.toml`); the CSP requirement is therefore a "verify and keep true" check, not new config.
  - `src/start.ts` domain-redirect middleware 301s non-primary named hosts to `APP_PRIMARY_URL`. A redirected `/sw.js` is rejected by browsers (worker script fetch must not redirect), and `migrate-production-domain` flips the primary from `recipe.dougis.com` to `www.mycookbooks.us`, so a worker registered under the old host must have a documented exit path.
  - Whether Nitro static assets are served before `requestMiddleware` in the production server must be established empirically, not assumed.
  - Assumes sibling issues land the files at the canonical paths: `/sw.js`, `/manifest.webmanifest`, `/offline.html`, `/icons/*`.

## Scope

### In Scope

- Header contract for `/sw.js` (`no-cache`, `text/javascript`, root scope, 200, no redirect), `/manifest.webmanifest` (`application/manifest+json`, ~1 day cache, unauthenticated, no redirect), `/offline.html` (unauthenticated, revalidated), `/icons/*` (cache policy depends on whether filenames are content-hashed).
- Configure via Nitro `routeRules` (in `vite.config.ts` `nitro({...})`) or a small route/middleware, whichever the build verifies as effective.
- Verify no auth guard, route 404 handler, or domain-redirect middleware intercepts those paths; fix if it does.
- Verify (and document) CSP posture: if a CSP is ever present it must allow `worker-src 'self'` and `manifest-src 'self'`; verify HTTPS-only; verify `robots.txt` and `ads.txt` are unchanged.
- Confirm `scope` / `start_url` stay valid across the `migrate-production-domain` host change and document the worker unregister path.
- Automated test: Playwright `request` assertions against the production build (status, content-type, cache-control, no redirect, no auth per path) plus a Vitest test of the route-rules config.
- Document actual `curl -I` output per path in the PR.
- Verify an updated `sw.js` is picked up on next navigation (no stale worker from caching).

### Out of Scope (non-goals)

- Authoring the manifest, service worker, icons, or offline page (sibling issues).
- CDN configuration, HTTP/3, compression tuning.
- Adding a CSP where none exists.
- Changing the domain migration itself (`migrate-production-domain`) beyond confirming relative URLs and documenting the unregister path.

## What Changes

- `vite.config.ts`: pass Nitro `routeRules` for the PWA paths (headers only), extracted into a small importable module (for example `src/lib/pwa-headers.ts`) so Vitest can assert on it.
- Possibly `src/start.ts` / `src/lib/domain-redirect.ts`: exempt the service worker path on non-primary hosts, only if the build shows the redirect applies to static files (see design).
- New E2E spec `src/e2e/pwa-headers.spec.ts` using the Playwright `request` fixture, plus a Vitest unit test for the rules module; `src/e2e/README.md` gets a short entry.
- PR description and a short doc note capture the real `curl -I` output and the unregister path.

### Capabilities

#### New Capabilities

- `pwa-asset-delivery`: HTTP delivery contract (status, content-type, cache-control, auth/redirect exemption, scope, CSP posture) for the PWA files, and the old-host worker unregister path.

#### Modified Capabilities

- `domain-redirect`: only if the build shows static files pass through the redirect middleware; then a scenario is added so the worker script path is not redirected. Otherwise no requirement change.

## Risks

- Risk: `routeRules` headers do not apply to `public/` static files in the Nitro production server. Impact: header contract silently unmet. Mitigation: test against `.output/server/index.mjs`, not `npm run dev`; fall back to a server route or middleware if needed.
- Risk: sibling issues name or place files differently (for example `manifest.json` vs `manifest.webmanifest`, `/icons/` hashing). Impact: rules match nothing. Mitigation: the test asserts on canonical paths and fails loudly; dependencies recorded in design.
- Risk: over-long caching of `/sw.js` or the manifest strands users on a stale worker. Mitigation: `no-cache` on `/sw.js`, short manifest cache, E2E check for revalidation.
- Risk: old-host (`recipe.dougis.com`) worker traps users after the primary-domain flip. Mitigation: documented unregister path and, if required, a redirect exemption (see Open Questions).

## Open Questions

- Do the manifest and worker issues settle on exactly `/manifest.webmanifest`, `/sw.js`, `/offline.html`, `/icons/*` (and are icon filenames content-hashed)? Needed from: sibling proposals/owners; blocker for apply: no (tests parametrize the path list), but must be reconciled before merge since the issue says to merge together.
- Should `/sw.js` be exempt from the domain redirect on non-primary hosts so an old-host worker can fetch a kill-switch update? Needed from: owner; blocker for apply: no (only relevant if the build shows redirect applies to static files; design recommends deciding from the empirical result).
- Is the existing `public/manifest.json` removed by the manifest sibling issue? Needed from: manifest sibling; blocker for apply: no.

## Change Control

If scope changes after approval, update `proposal.md`, `design.md`, `specs/**/*.md`, and `tasks.md` before implementation starts.
