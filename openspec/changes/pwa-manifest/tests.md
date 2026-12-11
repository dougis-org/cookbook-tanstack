---
name: tests
description: Tests for the pwa-manifest change
---

# Tests

Strict TDD per task: failing test first, minimal code to pass, refactor. Map each case to a task in `tasks.md` and a scenario in the specs.

## Test Cases

- [ ] T1 (tasks 1, 2, scenario: Valid branded manifest): parse `public/manifest.webmanifest`; `name`, `short_name`, `start_url`, `display`, `icons` present; `name`/`short_name` equal "My CookBooks"; description equals the tagline; no "TanStack" anywhere
- [ ] T2 (task 3, scenario: Template manifest removed): `public/manifest.json` does not exist
- [ ] T3 (tasks 1, 2, scenario: No absolute URLs): no string value starts with `http://` or `https://`; `id`, `scope` are `/`; every icon `src` starts with `/`
- [ ] T4 (tasks 1, 2, scenario: Icons resolve on disk): every icon `src` exists under `public/`; at least one 192x192, one 512x512, one `maskable`
- [ ] T5 (tasks 1, 4, scenario: Colors match the token): `theme_color` and `background_color` equal the `dark` `--theme-bg` read from `design-system/tokens/colors-and-type.css`; `docs/pwa.md` mentions the mirror
- [ ] T6 (task 2, scenario: Valid branded manifest): `display` is `standalone`, `lang` `en`, `dir` `ltr`
- [ ] T7 (task 2, scenario: Drift guard): T5 fails when the token value is changed in a scratch copy of the CSS string
- [ ] T8 (task 6, scenario: Fetch manifest): Playwright `GET /manifest.webmanifest` returns 200 and parses as JSON
- [ ] T9 (tasks 5, 6, scenario: Start URL does not break routing): `/?source=pwa` returns 200 and renders the same heading as `/`
- [ ] T10 (task 6, scenario: Fetch manifest): manifest `name` equals the brand prefix of the page title (`My CookBooks`)
- [ ] T11 (task 6, scenarios: Icons served, Content type): every icon URL returns 200; content type is `application/manifest+json` (enabled once #765 merged, else `test.fixme`)
