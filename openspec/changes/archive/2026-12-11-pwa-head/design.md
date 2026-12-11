## Context

- Touches `src/routes/__root.tsx` (`Route.head()`, rendered via `<HeadContent />`), `src/components/Header.tsx` (`header.site-header`, fixed `aside` drawer, overlay), `src/components/Footer.tsx`, global styles.
- Dependencies on sibling issues (epic #759):
  - #761 manifest: must serve `/manifest.webmanifest`. Path is the contract; the old `public/manifest.json` is replaced there.
  - #760 icons: must provide `/icons/apple-touch-icon.png` (180x180). `public/favicon.svg` and `public/favicon-32.png` already exist.
  - #763 theme-color: will replace/augment the static `theme-color` tag; this change must keep exactly one tag so #763 can swap it.
  - #765 headers: serves the manifest with correct content type; not required for tag emission.
  - #764 service worker, #766 install entry: independent.
- Existing tests that must keep passing: `src/e2e/fouc-prevention.spec.ts`, `src/e2e/hydration-marker.spec.ts`, `src/components/__tests__/Header.test.tsx`, print specs.

## Goals / Non-Goals

- Goals beyond proposal: tags deterministic in SSR output; no hard-coded theme-able colors introduced beyond the one static `theme-color` default (justified: the critical CSS already hard-codes `#0f172a` for the same reason).
- Non-goals: see proposal.

## Decisions

### Decision 1: Add tags via `Route.head()` only

- Chosen: extend the existing `meta`/`links` arrays; no raw tags in `RootDocument`. Alternative: raw JSX in `<head>`; rejected because `HeadContent` dedupes and keeps one source for #763 to extend.
- Proposal element: head tags. Requirements: each tag exactly once in SSR HTML. Testability: spec "Head tags present exactly once".

### Decision 2: Status bar style `default`, not `black-translucent`

- Chosen `default`. `black-translucent` draws content under the status bar with light text, illegible on `light-cool`/`light-warm`; making it work needs per-theme handling that belongs to #763. Rationale: safe across all four themes.
- Proposal element: status-bar decision. Testability: spec "Status bar style is default".

### Decision 3: Enable `viewport-fit=cover` and add safe-area padding here

- Chosen: set `viewport-fit=cover` and pad header (top/left/right), drawer (top/bottom/left) and footer (bottom/left/right) with `env(safe-area-inset-*)` via arbitrary Tailwind values like `pt-[max(1rem,env(safe-area-inset-top))]`. Alternative: leave `viewport-fit` off; rejected because landscape side notches and home indicator remain unhandled once installed, and the issue prefers fixing over deferring. Insets are 0 in non-notched browsers so no regression.
- Requirements: no content under notch in all four themes (manual device check; jsdom cannot evaluate `env()`); unit tests assert padding classes. Spec: "Safe-area insets respected".

### Decision 4: Icon links and mobile-web-app-capable

- Add `icon` `image/svg+xml` `/favicon.svg` and `icon` `image/png` `sizes=32x32` `/favicon-32.png`; emit both `mobile-web-app-capable` and `apple-mobile-web-app-capable`.
- Spec: "Icon and platform meta".

### Decision 5: Standalone navigation audit

- Header already links the brand mark to `/` and drawer provides nav; audit confirms there is always a visible path home from every page; if a route (e.g. print views, auth pages) lacks chrome, add a back affordance there as a follow-up task within this change. Print: new styles use no `print:` overrides; chrome stays `print:hidden`.
- Spec: "Standalone navigation always offers a way back", "Print output unchanged".

## Risks / Trade-offs

- See proposal. Extra trade-off: `default` status bar looks less immersive than translucent; accepted.

## Rollback / Mitigation

- Trigger: layout regression or duplicate tags in production. Steps: revert the PR (no data migration); verify head and header render in all four themes. If only safe-area padding misbehaves, drop `viewport-fit=cover` (insets become 0) as a one-line mitigation.

## Operational Blocking Policy

- CI (tests, build, lint, coverage, quality gates) failures: fix in code; never waive or skip a check; Verity findings are blocking.
- Security failures: fix before merge; no waivers without explicit user agreement.
- Stale/blocked reviews: ping reviewer after 1 business day; escalate to the user after 2.

## Open Questions

- Does TanStack Start's `head()` dedupe against child-route `meta`? Verify in the Vitest/Playwright single-tag test; adjust if duplicates appear.
