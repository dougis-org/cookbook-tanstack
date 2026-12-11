---
name: tests
description: Tests for the change
---

# Tests

Strict TDD per task: failing test first, minimal code to pass, refactor. Map each case to a task in `tasks.md` and a scenario in the specs.

## Test Cases

- [ ] T1 (task 1, scenario: Rules are single-sourced): Vitest asserts `pwaRouteRules` has entries for `/sw.js`, `/manifest.webmanifest`, `/offline.html`, `/icons/**` with the specified values (`/sw.js` no-cache; manifest `max-age=86400`)
- [ ] T2 (task 1, scenario: Rules are single-sourced): Vitest asserts `/sw.js` rule never contains `max-age` greater than 0 or `immutable`
- [ ] T3 (tasks 2, 3, 9, scenario: Service worker revalidates on every navigation): Playwright `request.get('/sw.js', { maxRedirects: 0 })` returns 200, `text/javascript`, no-cache
- [ ] T4 (tasks 2, 3, 9, scenario: Manifest content type and short cache): `/manifest.webmanifest` returns 200, `application/manifest+json`, `max-age=86400`
- [ ] T5 (tasks 2, 3, 9, scenario: Offline page revalidates): `/offline.html` returns 200, `text/html`, revalidating cache-control
- [ ] T6 (tasks 2, 3, 9, scenario: Icons use modest cache when names are stable): each icon in the manifest returns 200, `image/*`, `max-age` at most 86400, no `immutable`
- [ ] T7 (task 4, scenarios: Service worker revalidates on every navigation, Conditional request returns 304): validator present and `If-None-Match` yields 304
- [ ] T8 (task 5, scenario: No redirect or auth for PWA paths): all PWA paths return 200 with no `location` and no `set-cookie` when unauthenticated
- [ ] T9 (task 5, scenario: Worker script is reachable on non-primary host): `/sw.js` with `Host: cookbook-tanstack.fly.dev` returns 200, not 301/308; if the exemption is needed, `src/__tests__/domain-redirect.test.ts` gains a unit case first (red then green)
- [ ] T10 (task 6, scenario: Relative scope survives host change): manifest `start_url` and `scope` start with `/` and contain no host
- [ ] T11 (task 7, scenario: CSP, if present, permits worker and manifest): CSP header on `/` is absent, or allows `'self'` for `worker-src` and `manifest-src`
- [ ] T12 (task 7, scenario: robots and ads unaffected): `/robots.txt` and `/ads.txt` return 200, `text/plain`
- [ ] T13 (task 8, scenario: Unregister path documented): PR body and docs note contain the unregister steps and real `curl -I` output (manual review check)
