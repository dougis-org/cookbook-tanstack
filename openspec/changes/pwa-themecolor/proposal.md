## GitHub Issues

- #763 (epic context: #759)

## Why

- Problem statement: `<meta name="theme-color">` (Android status bar, desktop PWA title bar, mobile browser chrome) is a single static value, so chrome clashes with three of the four themes.
- Why now / impact: PWA epic #759 makes standalone mode a first-class experience; a static chrome color breaks the native feel on every non-default theme.
- Current vs desired behavior: Today the head-wiring change ships one static `#0f172a`. Desired: the meta content always equals the active theme's `--theme-bg` (`dark` `#0f172a`, `dark-greens` `#103c48`, `light-cool` `#f1f5f9`, `light-warm` `#fffbeb`), set before first paint and on every theme change.
- Constraints, assumptions, edge cases:
  - Theme is a class on `<html>`, set pre-paint by the inline init script in `src/routes/__root.tsx` and afterwards by `ThemeContext` (mount, `setTheme`, session reconciliation) and by `Header` theme preview (direct `className` writes).
  - Legacy `light` migrates to `light-cool`; unknown stored values fall back to `dark`.
  - Project does not use `prefers-color-scheme`; a single dynamic tag is used.
  - Assumes the head-wiring issue (sibling change `pwa-head`) adds the static SSR `theme-color` meta; this change must also work if the tag is absent.

## Scope

### In Scope

- Single theme-id to chrome-color map, mirroring each theme's `--theme-bg`, with a drift test against the token CSS.
- Inline init script sets the meta synchronously with the class (same allowlist-as-JSON, `<` escaping).
- Every `ThemeContext` path that sets the class also updates the meta; `Header` preview/revert keeps meta in step.
- Vitest + Playwright coverage per the issue test plan.

### Out of Scope (non-goals)

- Per-theme manifests or icons; iOS status-bar style (iOS ignores `theme-color` in standalone).
- `prefers-color-scheme` media-scoped tags.
- Manifest `theme_color` (static, owned by the manifest change).

## What Changes

- New `src/lib/theme-colors.ts`: `THEME_COLORS` map, `getThemeColor(id)`, `applyThemeColor(id)` (DOM helper that updates or creates the meta).
- `src/routes/__root.tsx`: init script also sets the meta; SSR fallback `#0f172a` stays in `head()` (owned by `pwa-head`).
- `src/contexts/ThemeContext.tsx` and `src/components/Header.tsx`: call `applyThemeColor` wherever `documentElement.className` is written.
- Tests: Vitest (map coverage, drift, context, init script), Playwright `src/e2e/pwa-theme-color.spec.ts`.

### Capabilities

#### New Capabilities

- `pwa-theme-color`: browser/OS chrome color follows the active theme.

#### Modified Capabilities

- None (fouc-prevention boot-script requirements are extended only additively through the new capability).

## Risks

- Risk: map drifts from token CSS / impact: wrong chrome color / mitigation: drift unit test parsing `design-system/tokens/colors-and-type.css` (and `src/styles/themes/*.css`).
- Risk: SSR meta vs init script disagree causing hydration warning / impact: console noise / mitigation: init script mutates the attribute pre-hydration; `head()` meta is static and head tags are not diffed against the attribute change; verified in Playwright by asserting no hydration warnings.
- Risk: sibling `pwa-head` lands later or renames the tag / impact: init script finds no meta / mitigation: helper creates the tag if missing; dependency stated in design.

## Open Questions

- Should `Header` theme preview (not yet committed) update the chrome color? Proposed: yes, for consistency with the visible preview; revert restores. (Needed from: owner; blocker for apply: no.)
- Does `pwa-head` use `name="theme-color"` with no `media` attribute? Assumed yes (needed from: pwa-head author; blocker: no).

## Change Control

If scope changes after approval, update `proposal.md`, `design.md`, `specs/**/*.md`, and `tasks.md` before implementation starts.
