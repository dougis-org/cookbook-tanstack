---
name: tests
description: Tests for the change
---

# Tests

Strict TDD per task: failing test first, minimal code to pass, refactor. Map each case to a task in `tasks.md` and a scenario in the specs.

## Test Cases

- [x] T1 (task 1, scenario: Map covers all themes): every `THEMES` id has a `THEME_COLORS` entry, no extras
- [x] T2 (task 1, scenario: Unknown theme falls back): `getThemeColor('bogus')` returns `#0f172a`
- [x] T3 (task 2, scenario: Map matches token CSS): parsed `--theme-bg` per theme equals map; fails on drift
- [x] T4 (task 1, scenario: Missing meta tag): `applyThemeColor` creates the meta when absent
- [x] T5 (task 1, scenario: Theme switch updates meta): `applyThemeColor` updates existing meta content
- [x] T6 (task 3, scenario: Stored theme color before first paint): executing the generated init script with each stored theme sets class and meta
- [x] T7 (task 3, scenario: Legacy light migrates): stored `light` yields `light-cool` and `#f1f5f9`
- [x] T8 (task 3, scenario: Unknown theme falls back): unknown value or throwing localStorage yields dark and `#0f172a`
- [x] T9 (task 3, scenario: Serialized map is injection-safe): generated script escapes `<` in the serialized map
- [x] T10 (task 4, scenario: Theme switch updates meta): `setTheme` updates meta; mount effect applies stored theme's color
- [x] T11 (task 4, scenario: Reconciliation updates meta): server-theme reconciliation updates meta
- [x] T12 (task 5, scenario: Preview and revert): Header preview sets meta; cancel, Escape, click-outside and unmount restore committed color
- [x] T13 (task 6, scenario: Stored theme color before first paint): Playwright, per theme, meta attribute at `domcontentloaded` matches
- [x] T14 (task 6, scenario: Theme switch updates meta): Playwright, drawer theme switch updates meta immediately
- [x] T15 (task 6, scenario: Clean hydration): Playwright, no hydration mismatch console warnings for a non-default stored theme
