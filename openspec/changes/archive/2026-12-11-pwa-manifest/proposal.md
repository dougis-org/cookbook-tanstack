## GitHub Issues

- #761 (part of epic #759, tracking #757)

## Why

- Problem statement: `public/manifest.json` is an unmodified TanStack template leftover (`name: "Create TanStack App Sample"`, black theme, white background, `start_url: "."`, template icons). It is also not linked from the document head, so browsers ignore it. My CookBooks cannot be installed with correct identity.
- Why now / impact: the manifest is the first installability prerequisite of the PWA epic (#759). The icon, head-wiring, service worker and headers issues all depend on it.
- Current vs desired behavior: current = template manifest, wrong brand, wrong colors. Desired = `public/manifest.webmanifest` with the My CookBooks identity, origin-relative `id`/`start_url`/`scope`, default-dark theme and background `#0f172a`, and four icon entries (any + maskable at 192 and 512). `manifest.json` is deleted.
- Constraints, assumptions, edge cases:
  - Manifests cannot read CSS variables, so `theme_color`/`background_color` are the one place a hard-coded hex is unavoidable; it mirrors `--theme-bg` of the default `dark` theme and must be documented.
  - No absolute URLs anywhere (production domain migration, `migrate-production-domain`, must not break installs).
  - Brand must be exactly "My CookBooks"; description is the official tagline.
  - Icon files are produced by #760; this change only references them.
  - The manifest is not linked in `<head>` until #762, and the `application/manifest+json` content type is owned by the serving-headers issue #765. Installability "OK" in DevTools additionally needs the service worker (#764).
  - Assumption: `/?source=pwa` does not alter route matching, canonical URLs or caching (verified during apply; fall back to `/` if it does).

## Scope

### In Scope

- Create `public/manifest.webmanifest` with the content specified in #761.
- Delete `public/manifest.json`.
- Add `docs/pwa.md` manifest section noting that colors mirror the `--theme-bg` token.
- Vitest manifest validation test and Playwright fetch test.
- Verify `?source=pwa` start URL safety, and Android `short_name` truncation expectations (documented, not blocking).

### Out of Scope (non-goals)

- Icon generation (#760), head `<link rel="manifest">`/meta wiring (#762), dynamic theme-color (#763), service worker/offline page (#764), serving headers/content-type configuration (#765), install entry point (#766), full docs/device verification (#767).
- `shortcuts` and `screenshots` (deferred to phase 2, #769; routes `/recipes`, `/cookbooks` exist but are auth-sensitive).
- Dynamic per-user manifests, localization, `share_target`, `protocol_handlers`.

## What Changes

- Remove `public/manifest.json`; add `public/manifest.webmanifest`.
- Add `docs/pwa.md` (manifest section; later extended by #767).
- Add tests: `src/lib/__tests__/pwa-manifest.test.ts`, `src/e2e/pwa-manifest.spec.ts`.
- Any remaining reference to `manifest.json` in the repo is updated.

### Capabilities

#### New Capabilities

- `pwa-web-manifest`: the web app manifest contract (identity, URLs/scope, display, colors, icon entries, validity).

#### Modified Capabilities

- None.

## Risks

- Risk: icon files from #760 not yet merged, so the on-disk icon test fails. Impact: blocked CI. Mitigation: implement after #760 merges (or rebase on it); do not fake icons.
- Risk: serving without `application/manifest+json` until #765 lands. Impact: Playwright content-type assertion fails. Mitigation: that assertion is gated on #765 (see design); the 200 and parse assertions are not.
- Risk: `?source=pwa` interferes with routing/caching. Impact: broken launch or cache fragmentation. Mitigation: verify in apply; use plain `/` if any issue.
- Risk: hard-coded hex drifts from the `--theme-bg` token. Mitigation: documented in `docs/pwa.md`, and a test asserts equality with the token value.
- Risk: parallel sibling PRs both create `docs/pwa.md`. Mitigation: whichever merges second rebases and merges the sections.

## Open Questions

- Does the `?source=pwa` start URL affect `/` route matching or any cache? Needed from: implementer verification; blocker for apply: no (fallback defined).
- Is the Playwright content-type assertion enabled in this PR or deferred until #765 merges? Needed from: sequencing of #765; blocker for apply: no (design chooses a conditional).
- No other unresolved ambiguity.

## Change Control

If scope changes after approval, update `proposal.md`, `design.md`, `specs/**/*.md`, and `tasks.md` before implementation starts.
