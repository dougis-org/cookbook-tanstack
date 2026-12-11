## Context

- Server: Nitro (via `nitro()` in `vite.config.ts`, no `nitro.config.*`), run in production as `node .output/server/index.mjs` on Fly.io with `force_https = true`. In the built output, `/assets/**` has a Nitro route rule (`cache-control: public, max-age=31536000, immutable`); other `public/` files use Nitro's static handler defaults.
- `src/start.ts` registers a global `domainRedirectMiddleware` (301/308 to `APP_PRIMARY_URL` for non-primary named hosts; IP hosts pass through). Auth gating is done by route guards in `src/routes/*` (see `openspec/specs/auth-route-guards`), not by server middleware over static files.
- E2E harness: `playwright.config.ts` runs `node .output/server/index.mjs` in CI and `npm run dev` locally; tests live in `src/e2e/*.spec.ts` (see `src/e2e/README.md`). Existing `public/manifest.json` is a legacy file name; the target is `/manifest.webmanifest`.
- Sibling-issue dependencies (same epic #759, developed in parallel, merged together):
  - manifest issue: provides `public/manifest.webmanifest` (and decides fate of `public/manifest.json`).
  - service-worker issue: provides `public/sw.js` served from `/` (scope `/`), and the update behavior (`skipWaiting`/`clients.claim`) that this change's "picked up on next navigation" check relies on.
  - icons issue: provides `public/icons/*` and whether names are content-hashed (decides Decision 3).
  - offline page issue: provides `public/offline.html`.
  - e2e/docs sibling (`pwa-e2e-docs`): may also edit `src/e2e/README.md`; keep this change's README edit to one appended bullet to avoid conflicts.
  - This change must not create those files; tests that need them use the sibling files when present and are written so the path list is one constant.

## Goals / Non-Goals

- Goals: one source of truth for PWA header rules, effective in the production server, test-enforced. Beyond the proposal: tests must run against the built server and fail if a path is missing (no silent skip).
- Non-Goals: see proposal.

## Decisions

### Decision 1: Prove delivery behavior on the production build first, then pick the mechanism

- Chosen: Task 1 is a spike-as-test: write the Playwright request spec first (red), run it against `npm run build` + `node .output/server/index.mjs`, and record the real `curl -I` output. The mechanism is then chosen by evidence: (a) Nitro `routeRules` headers in `vite.config.ts` if they apply to `public/` files; (b) otherwise per-file headers via `nitro.publicAssets`/a small server route handler.
- Alternatives: assume `routeRules` works (risk: silent no-op); put headers in `fly.toml` (not supported for app headers); reverse proxy (out of scope).
- Rationale: the existing built output only shows `routeRules` working for `/assets/**`; behavior for plain `public/` files is unconfirmed.
- Proposal element addressed: header contract for all four paths; "Header rules are covered by an automated test".
- Requirements/testability: functional requirement "Header contract per path" (spec scenarios: "Service worker revalidates", "Manifest content type and short cache", "Offline page revalidates", "Icons cache policy"); verified by T1-T6.

### Decision 2: Rules live in an importable module; vite config consumes it

- Chosen: `src/lib/pwa-headers.ts` exports `PWA_PATHS` and `pwaRouteRules` (header map keyed by route glob); `vite.config.ts` passes it to `nitro({ routeRules })`. A Vitest test asserts the rules object (exact values, no `/sw.js` caching, manifest max-age 86400). Playwright asserts the same on the real server, so config drift and non-effective rules are both caught.
- Alternatives: inline in `vite.config.ts` (not unit-testable without loading Vite config).
- Proposal element addressed: automated test coverage requirement.
- Requirements/testability: NFR maintainability; scenario "Rules are single-sourced" is covered by the Vitest case T7.

### Decision 3: Icon caching depends on filenames

- Chosen: if sibling icon filenames are not content-hashed (expected: `icons/icon-192.png`, etc.), use `public, max-age=86400` (modest). Only use `immutable` if the icons sibling hashes names. The rule is expressed in `pwaRouteRules` and asserted by test for whichever form ships.
- Rationale: immutable on stable names would pin users to old icons.
- Proposal element: `/icons/*` requirement. Scenario: "Icons use modest cache when names are stable".

### Decision 4: Redirect/auth exemption verified, domain-redirect exemption only if needed

- Chosen: test requests with the `request` fixture without cookies and `maxRedirects: 0`, asserting status 200 for every PWA path, and also with `Host: cookbook-tanstack.fly.dev` and `APP_PRIMARY_URL` set to a different host to detect middleware interception. If static files bypass `requestMiddleware` in production (Nitro serves them first), no code change is made and the test documents it. If they do not, add a narrow exemption in `src/lib/domain-redirect.ts` for the exact worker path only on non-primary hosts, and add a `domain-redirect` delta scenario.
- Old-host worker unregister path (domain migration): since a worker script fetch cannot follow redirects, a worker previously registered on `recipe.dougis.com` can only be replaced if `/sw.js` answers 200 there. If the exemption is needed, the exempted response on non-primary hosts is served as-is (the sibling worker's own update logic then takes over). Documented manual path for users or support: DevTools > Application > Service Workers > Unregister, or `navigator.serviceWorker.getRegistrations().then(r => r.forEach(x => x.unregister()))`, plus clearing site data. `scope` and `start_url` must be relative (`/`), so they remain valid on `www.mycookbooks.us`; the test asserts relative values in the manifest.
- Proposal element: "Not intercepted by any auth/route middleware", domain migration item.
- Requirements/testability: scenarios "No redirect or auth for PWA paths", "Relative scope survives host change".

### Decision 5: CSP, HTTPS, robots/ads are verified, not configured

- Chosen: no CSP exists, so no config. Add a test that fetches `/` and, if a `content-security-policy` header is present, asserts `worker-src` and `manifest-src` allow `'self'` (or fall back via `default-src 'self'`); otherwise passes trivially with an explicit assertion that the header is absent. `fly.toml` already forces HTTPS; documented in the PR. `robots.txt`/`ads.txt` keep status 200 and unchanged content type (regression assertion).
- Proposal element: CSP/HTTPS/robots/ads checks. Scenario: "CSP, if present, permits worker and manifest".

### Decision 6: Stale-worker check

- Chosen: a Playwright check that `/sw.js` returns `cache-control` containing `no-cache` (or `max-age=0` with `must-revalidate`) and an `etag` or `last-modified` validator, and a conditional request with `If-None-Match` returns 304 (revalidation works) while a changed byte yields 200. Full browser update flow (new worker installed on navigation) is left to the service-worker sibling's E2E; this change asserts the delivery precondition.
- Proposal element: "Updating sw.js is picked up on next navigation". Scenario: "Service worker revalidates on every navigation".

## Risks / Trade-offs

- `public/` files may not accept `routeRules` headers: mitigated by Decision 1 evidence-first approach (fallback to a server handler adds a small amount of code).
- Tests depend on sibling files existing: during parallel development the E2E spec fails until siblings merge; the issue states they merge together, so the PWA path list is one constant and the spec lists missing paths clearly.
- Conditional-request test may be brittle if Nitro changes validator behavior; assert the header contract primarily and treat 304 as a secondary check.

## Rollback / Mitigation

- Trigger: production serves a PWA file with wrong headers or an unexpected redirect after deploy. Steps: revert the PR (config-only plus a test module), redeploy via normal pipeline; no data migration. Verify: `curl -I` for each path; a worker already cached by clients revalidates on next navigation because `/sw.js` is `no-cache`.

## Operational Blocking Policy

- CI failure (tests, build, lint, coverage gates): fix in code, never waive or skip; re-run the repo's CI-equivalent checks before pushing. If an E2E failure is only because a sibling file is not yet merged, block merge and coordinate ordering rather than skipping the test.
- Security failure: fix or escalate to the owner; no waivers without explicit user agreement.
- Stale/blocked review: ping the reviewer after one working day; escalate to the owner after two.
- Escalation: owner decides; timeout 2 working days.

## Open Questions

- Does Nitro apply `routeRules` headers to `public/` files in this version (answered by Task 1)?
- Do static files bypass `requestMiddleware` in production (answered by Task 1; decides whether a domain-redirect exemption is needed)?
