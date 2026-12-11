## Context

- Touched: `src/contexts/ThemeContext.tsx` (`THEMES`, `applyTheme`, mount effect), `src/routes/__root.tsx` (`themeInitScript`, `head()`), `src/components/Header.tsx` (preview/revert writes `documentElement.className` at several sites), `design-system/tokens/colors-and-type.css`.
- Dependency: sibling change `pwa-head` (head-wiring issue) adds the static `<meta name="theme-color" content="#0f172a">` to `head()`. This change relies on that tag as SSR fallback but must not fail if it is absent. `pwa-manifest` owns the static manifest `theme_color`; no coupling.

## Goals / Non-Goals

- Goals: one source of truth for colors; zero flash of wrong chrome color; no new hydration warnings.
- Non-Goals: see proposal.

## Decisions

### Decision 1: Color map in `src/lib/theme-colors.ts`

- Chosen: standalone module exporting `THEME_COLORS: Record<ThemeId, string>`, `getThemeColor(id)` (falls back to dark), `applyThemeColor(id)`. Alternative: put it in `ThemeContext.tsx`; rejected because `__root.tsx` and tests would import a React context module just for data, and `Header` needs the DOM helper. `ThemeId` type is exported from `ThemeContext` or re-declared via `THEMES`; the map is typed `Record<ThemeId, string>` so adding a theme is a compile error.
- Proposal element addressed: color map + drift test.
- Requirements: map covers every `THEMES` id; values equal `--theme-bg`. Scenarios: "Map covers all themes", "Map matches token CSS" (spec `pwa-theme-color`).

### Decision 2: Drift test parses the token CSS

- Chosen: Vitest reads `design-system/tokens/colors-and-type.css`, extracts `--theme-bg` per theme block (`:root`/`.dark`, `.dark-greens`, `.light-cool`, `.light-warm`), compares to the map. Alternative: parse `src/styles/themes/*.css`, but those use `theme(colors.slate.900)` needing resolution; the token file has literal hex. The issue names the token CSS, so use it.
- Testability: scenario "Drift detected".

### Decision 3: Init script sets the meta synchronously

- Chosen: extend `themeInitScript` with the color map serialized via `JSON.stringify(...).replace(/</g, '\\u003c')`, same as `validIds`; after resolving the theme id (including `light` migration and invalid fallback to `dark`) set `document.documentElement.className` and `meta[name="theme-color"]` content (create in `head` if missing). Runs in `<head>` before paint, so no flash. Catch branch also sets dark color. Hydration: the attribute change happens before React hydrates and `head()` meta content is static `#0f172a`; React head management does not re-diff attribute values of already-present tags, and `ThemeContext` mount effect re-applies the stored value anyway. Verified by Playwright console check.
- Requirements: functional + no flash. Scenarios: "Stored theme color before first paint", "Legacy light migrates", "Unknown theme falls back".

### Decision 4: Single apply path for ThemeContext and Header

- Chosen: `applyThemeColor(id)` called in `ThemeContext` mount effect and `applyTheme` (covers `setTheme` and session reconciliation), and in each `Header` site that writes `documentElement.className` (preview and revert), so the meta always matches the visible class. Preserve the existing ref discipline (`currentThemeRef` updated first). Alternative: a `MutationObserver` on `<html>` class; rejected as implicit and harder to test. Alternative: derive in an effect on `theme` state; rejected since Header preview bypasses state.
- Requirements: switching theme updates meta immediately. Scenarios: "Theme switch updates meta", "Reconciliation updates meta", "Preview and revert".

### Decision 5: Single dynamic tag, no `media` variants

- Chosen per proposal; avoids fighting class-based theming.

## Risks / Trade-offs

- Header has multiple direct writes; a missed site leaves meta stale. Mitigation: unit tests on Header preview/cancel/Escape/click-outside, and a lint-free grep step in tasks for remaining `documentElement.className =` sites.
- Inline script grows slightly; negligible.

## Rollback / Mitigation

- Revert the PR; static SSR meta from `pwa-head` remains. No data migration. Verify by confirming meta stays `#0f172a` and theming unaffected.

## Operational Blocking Policy

- If CI checks (including quality gates and coverage) fail: fix in code, never waive or lower thresholds; re-run locally then push.
- If security checks fail: stop, fix or escalate to the user; no suppression.
- If required reviews are blocked/stale: re-request review; escalate to the user after 24h.
- Escalation path and timeout: ask the user after two failed fix iterations.

## Open Questions

- None beyond the proposal (assumed `pwa-head` tag shape; helper tolerates absence).
