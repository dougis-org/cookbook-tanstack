## GitHub Issues

- #762 (epic: #759)

## Why

- Problem statement: the root document head has no manifest link, `theme-color`, apple-touch-icon, `apple-mobile-web-app-*` meta or tab icon links, so Chrome/Edge/Android and iOS Safari do not treat My CookBooks as installable and Add to Home Screen shows a generic title/icon.
- Why now / impact: first user-visible piece of the PWA epic (#759); sibling issues provide the assets this wires up.
- Current vs desired behavior: `src/routes/__root.tsx` `Route.head()` emits charset, viewport (`width=device-width, initial-scale=1`), title, `google-adsense-account`, font preconnects/stylesheets, app CSS and print CSS. Desired: it additionally emits the manifest link, apple-touch-icon, `icon` links (`favicon.svg`, `favicon-32.png`), `theme-color`, `mobile-web-app-capable`, `apple-mobile-web-app-capable`, `apple-mobile-web-app-title`, `apple-mobile-web-app-status-bar-style`, and a `viewport-fit=cover` viewport, each exactly once.
- Constraints, assumptions, edge cases:
  - Standalone mode has no browser chrome: no iOS back button, and notch/home-indicator can hide content. `viewport-fit=cover` is only safe if header, drawer, footer and page container respect `env(safe-area-inset-*)`; this change adds that padding rather than leaving it off.
  - `black-translucent` status bar overlays content and is unreadable on the two light themes (`light-cool`, `light-warm`) without per-theme handling; use `default`.
  - `public/favicon.svg` and `public/favicon-32.png` already exist; no `icon` links are currently emitted (verified in `src/`), so they must be added.
  - Assets referenced (`/manifest.webmanifest`, `/icons/apple-touch-icon.png`) are produced by sibling issues; this change only references them.

## Scope

### In Scope

- Add the links and meta above to `Route.head()` in `src/routes/__root.tsx`.
- Safe-area handling: header, mobile drawer (`aside` in `src/components/Header.tsx`), footer and page container respect `env(safe-area-inset-*)`.
- Audit that standalone navigation always offers a way back (header link to `/`, drawer navigation); fix gaps found.
- Confirm print behavior (`print.css`, `print:hidden` chrome) is unchanged.
- Vitest unit test of `Route.options.head()` output (if feasible with the repo's pattern) plus Playwright head assertions.

### Out of Scope (non-goals)

- Dynamic per-theme `theme-color` (#763) — this change only sets the static `#0f172a` default.
- Service worker registration / offline (#764), splash screens, header/serving config (#765), install entry point (#766).
- Generating icons (#760) or authoring the manifest (#761).

## What Changes

- `src/routes/__root.tsx`: extend `head()` meta/links; viewport gains `viewport-fit=cover`.
- `src/components/Header.tsx`, `src/components/Footer.tsx`, `src/styles.css` (or equivalent): safe-area insets.
- New tests: head unit test, Playwright `src/e2e/pwa-head.spec.ts`.

### Capabilities

#### New Capabilities

- `pwa-install-metadata`: root document head metadata and standalone-mode layout requirements for installability.

#### Modified Capabilities

- None.

## Risks

- Risk / impact / mitigation: missing sibling assets (manifest/icons not yet merged) yield 404s on the linked URLs; mitigate by merge ordering (see design) and not asserting asset fetch success in this change's tests.
- Risk: `viewport-fit=cover` without correct padding hides content under notch; mitigate with safe-area padding and manual device pass in all four themes.
- Risk: duplicate tags if TanStack head merging concatenates with child routes; mitigate with a test asserting single occurrence.
- Risk: manual iOS/Android verification cannot be automated; record results in the PR.

## Open Questions

- Sibling issue merge order: this change needs #760 and #761 merged (or at least their paths agreed: `/manifest.webmanifest`, `/icons/apple-touch-icon.png`) before manual Lighthouse verification. Needed from: epic owner; blocker for apply: no (code can land first, verification waits).
- Real-device access for iPhone/Android manual pass. Needed from: user; blocker for apply: no (blocks PR sign-off only).

## Change Control

If scope changes after approval, update `proposal.md`, `design.md`, `specs/**/*.md`, and `tasks.md` before implementation starts.
