---
name: tests
description: Tests for the change
---

# Tests

Strict TDD per task: failing test first, minimal code to pass, refactor.

## Test Cases

- [ ] T1 (task 1, scenario: Links present once): `Route.options.head()` returns links for manifest `/manifest.webmanifest` and apple-touch-icon `/icons/apple-touch-icon.png`, one each
- [ ] T2 (task 1, scenario: Links present once): head returns `icon` links for `/favicon.svg` and `/favicon-32.png`, one each
- [ ] T3 (task 2, scenario: Meta present once): head meta contains `theme-color` `#0f172a`, `mobile-web-app-capable`, `apple-mobile-web-app-capable`, title `My CookBooks`, each once
- [ ] T4 (task 2, scenario: Status bar style is default): `apple-mobile-web-app-status-bar-style` content is `default`
- [ ] T5 (task 3, scenario: Single viewport tag): exactly one viewport meta with `viewport-fit=cover`
- [ ] T6 (task 4, scenario: Notched device standalone): Header/footer/drawer render safe-area inset padding classes (`env(safe-area-inset-*)`)
- [ ] T7 (task 4, scenario: Non-notched browser unchanged): padding falls back to prior values via `max()`; existing `Header.test.tsx` passes
- [ ] T8 (task 5, scenario: Deep page in standalone): Playwright on a recipe page finds the header brand link to `/` and the menu button opening the drawer
- [ ] T9 (task 6, scenario: Print recipe): existing print specs pass; chrome still `print:hidden`
- [ ] T10 (task 6, scenario: Existing e2e suites): `fouc-prevention` and `hydration-marker` specs pass
- [ ] T11 (task 7, scenarios: Links present once, Meta present once, Single viewport tag, Dedupe stability): Playwright loads `/`, asserts `link[rel=manifest]`, `link[rel=apple-touch-icon]`, meta tags, exactly one `theme-color`, viewport and icon of each; repeats after client-side navigation
- [ ] T12 (task 4, scenario: Notched device standalone): manual real-iPhone and Android pass in all four themes, results recorded in PR
