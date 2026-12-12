---
name: tests
description: Tests for the change
---

# Tests

Strict TDD per task: failing test first, minimal code to pass, refactor. Map each case to a task in `tasks.md` and a scenario in the specs.

## Test Cases

- [x] T1 (task 1, scenario: General suite blocks service workers): in a non-PWA spec, `navigator.serviceWorker.getRegistrations()` is empty
- [x] T2 (task 1, scenario: General suite blocks service workers): `pwa.spec.ts` is listed only under the PWA project
- [x] T3 (task 2, scenario: Manifest and head tags): manifest link fetchable with required fields and 192/512/maskable icons
- [x] T4 (task 2, scenario: Manifest and head tags): apple-touch-icon and theme-color meta present
- [x] T5 (task 2, scenario: Icons resolve): each manifest icon returns 200 image
- [x] T6 (task 3, scenario: Service worker registers and activates): active worker reaches `activated`
- [x] T7 (task 3, scenario: Offline navigation shows fallback): offline navigation renders the offline page
- [x] T8 (task 3, scenario: Cache holds only shell assets; Offline test stability): cache URLs are all allowlisted, none HTML or `/api/`; spec stable over 3 runs
- [x] T9 (task 4, scenario: Lighthouse installability check is non-blocking): workflow job has `continue-on-error: true`; script exits and reports installability locally
- [x] T10 (task 5, scenario: Required sections present): `docs/pwa.md` has all required headings
- [x] T11 (task 5, scenario: Kill switch procedure is actionable): kill switch section lists unregister, cache clear and header requirements
- [x] T12 (task 6, scenario: Links resolve; Markdown lint): README, CLAUDE.md, docs/README.md links resolve; lint clean
- [x] T13 (task 7, scenario: Existing suites still pass): the four named suites pass with SW shipped
- [ ] T14 (task 8, scenario: Manual checklist recorded): every checklist item has a recorded result
- [ ] T15 (task 8, scenario: Kill switch removes the worker): after the procedure in preview, no registration and empty caches
