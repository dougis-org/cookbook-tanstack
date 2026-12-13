## Context

- Touches `playwright.config.ts` (single `chromium` project, CI uses Nitro prod server `.output/server/index.mjs`), `src/e2e/`, `package.json`, `.github/workflows/build-and-test.yml`, `docs/`, `README.md`, `CLAUDE.md`.
- Sibling dependencies (all must land first; this change is last):
  - #760 icons: `npm run icons:generate`, icon files under `public/`.
  - #761 manifest: manifest file and required fields.
  - #762 head/meta: manifest link, apple-touch-icon, theme-color meta.
  - #763 dynamic theme-color: theme-color map, per-theme meta updates.
  - #764 service worker: `public/sw.js`, `public/offline.html`, registration module, cache name/version.
  - #765 headers: SW/manifest serving headers (no-cache for `sw.js`, `Service-Worker-Allowed`, content types).
  - #766 install entry point (optional): documented if present.
- Sibling OpenSpec changes are `pwa-icons`, `pwa-manifest`, `pwa-head`, `pwa-themecolor`, `pwa-sw`, `pwa-headers`, `pwa-install-ui`; names are read at apply time.

## Goals / Non-Goals

- Goals beyond proposal: tests read expected values (names, colors) from the manifest/source rather than duplicating literals where practical.
- Non-goals: see proposal.

## Decisions

### Decision 1: Per-project SW policy via a second Playwright project

- Chosen: keep the existing `chromium` project with `use.serviceWorkers: 'block'`, and add a `chromium-pwa` project with `serviceWorkers: 'allow'` and `testMatch: /pwa\.spec\.ts/`; exclude `pwa.spec.ts` from `chromium` via `testIgnore`. Alternative: `test.use({ serviceWorkers: 'allow' })` inside the spec; rejected as a default-allow config risks future specs enabling it unintentionally, but it is acceptable as a fallback if projects complicate CI reporting.
- Proposal element addressed: Playwright config isolation.
- Requirements: general suite never runs with SW; PWA spec always does. NFR: no extra CI time beyond the spec itself. Testability: scenarios "General suite blocks service workers", "PWA spec runs with service workers allowed".

### Decision 2: PWA spec runs against a production build

- Chosen: spec asserts on a production server; CI already does. Locally documented as `npm run build && PORT=3000 node .output/server/index.mjs` with `reuseExistingServer`. The spec skips with a clear message if `navigator.serviceWorker` registration is impossible (dev mode) rather than failing opaquely. Alternative: enabling SW in dev; rejected, hand-written SW and registration are prod-only per #764.
- Proposal element: `pwa.spec.ts`.
- Requirements: SW registers and activates; offline fallback; cache contents. Testability: scenarios under "PWA e2e spec coverage".

### Decision 3: Offline and cache assertions via context APIs

- Chosen: wait for `navigator.serviceWorker.ready`, reload once so the page is controlled, `context.setOffline(true)`, navigate to a page, assert offline fallback content; enumerate `caches.keys()`/`cache.keys()` in `page.evaluate` and assert every URL is in the shell asset allowlist exported/derived from #764 (no HTML navigations, no `/api/trpc` entries). Alternative: parse `sw.js` text; rejected as brittle.
- Proposal element: offline fallback and cache-storage checks.
- Testability: scenarios "Offline navigation shows fallback", "Cache holds only shell assets".

### Decision 4: Lighthouse as optional, non-blocking

- Chosen: add `npm run lighthouse:pwa` running the `lighthouse` CLI (devDependency, or `npx` pinned) against the local production server asserting the installable-manifest audit; optional workflow job with `continue-on-error: true`, per `docs/standards/ci-cd.md`. Note: recent Lighthouse versions removed the PWA category, so assert on the installability audits/`installable-manifest`-equivalent output, verified at apply time. Alternative: Lighthouse CI server; rejected as overkill.
- Proposal element: Lighthouse check.
- Testability: scenario "Lighthouse installability check is non-blocking".

### Decision 5: Docs as a single `docs/pwa.md` with a checklist template

- Chosen: one document with fixed sections (below), brief links from README/CLAUDE.md/docs index; manual results recorded in the PR/issue, not committed. Alternative: split docs; rejected as unnecessary.
- Sections: architecture and decisions, file map, icon regeneration, color mirroring, cache version bump, kill switch, headers, extension guide (runtime caching, push, share target), manual verification checklist.
- Proposal element: docs and manual checklist. Testability: scenarios in `pwa-documentation`, verified by file/link checks and review.

### Decision 6: Kill-switch verification is a manual, recorded step

- Chosen: follow the documented procedure (ship a self-unregistering `sw.js` or equivalent from #764/#765, clear caches) once in a preview environment; record the outcome in the PR. If #764 does not provide a mechanism, the procedure documents the fallback (deploy a `sw.js` that calls `registration.unregister()` and deletes caches) and raises a defect on #764.
- Proposal element: kill switch tested once.
- Testability: scenario "Kill switch removes the worker".

## Risks / Trade-offs

- A second Playwright project adds a project name to reports and coverage merging; mitigated by checking the coverage reporter and runtime report still aggregate.
- Allowlist coupling to #764's cache naming; mitigated by reading names from a shared constant if exposed, else one constant at the top of the spec.

## Rollback / Mitigation

- Trigger: PWA spec or Lighthouse job destabilizes CI. Steps: mark Lighthouse job non-required (already), skip/quarantine the PWA spec by reverting its project entry; revert the PR since there is no data migration. Verify with a green `npm run test:e2e` on main.

## Operational Blocking Policy

- If CI checks (including quality gates and coverage) fail: fix in code, never waive or lower thresholds; Lighthouse is the only `continue-on-error` check and that is by design.
- If security checks fail: stop and fix; do not use `verity waive` without explicit user acceptance.
- If required reviews are blocked/stale: re-request review once, then escalate to the user.
- Escalation path and timeout: after two failed fix iterations or 24h of blockage, ask the user.

## Open Questions

- Does #764 expose a cache-name/version constant and an unregister mechanism the spec and kill-switch can reuse? (resolve when siblings merge; not a blocker.)
