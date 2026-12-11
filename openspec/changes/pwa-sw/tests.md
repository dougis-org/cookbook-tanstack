---
name: tests
description: Tests for the change
---

# Tests

Strict TDD per task: failing test first, minimal code to pass, refactor. Vitest files live beside the code (`src/lib/pwa/__tests__/`); Playwright in `src/e2e/`.

## Test Cases

- [x] T1 (task 1, scenario: Non-navigation requests untouched): `shouldHandle` false for POST, `/api/*`, `/_server*`, cross-origin (AdSense, fonts), non-navigate GET
- [x] T2 (task 1, scenario: Online navigation unchanged): `shouldHandle` true for same-origin GET navigate
- [x] T3 (task 1, scenario: Non-navigation requests untouched): navigation to `/api/x` or `/_server/y` returns false
- [x] T4 (task 1, scenario: Install precaches offline assets): `sw.js` has no ESM syntax and exports under `module` guard
- [x] T5 (task 2, scenario: Install precaches offline assets): install calls `skipWaiting` and caches only offline page and icon in `cookbook-shell-v1`
- [x] T6 (task 2, scenario: Missing icon does not abort install): icon fetch failure still resolves install
- [x] T7 (task 3, scenario: Stale caches removed on activate): deletes `cookbook-shell-v0`, keeps `other-cache`, calls `clients.claim`
- [x] T8 (task 4, scenario: Navigation falls back offline): fetch rejection (TypeError) returns cached `/offline.html`
- [x] T9 (task 4, scenario: Online navigation unchanged): successful network response returned as-is
- [x] T10 (task 4, scenario: Server errors pass through): 500 response is returned, not fallback
- [x] T11 (task 4, scenario: No authenticated content in Cache Storage): `cache.put` never called during fetch handling
- [x] T12 (task 5, scenario: Page content and self-containment): contains brand, heading, copy, button, `location.reload()`; no external URLs, no emoji
- [x] T13 (task 5, scenario: Stored theme applied): inline script applies stored theme (jsdom)
- [x] T14 (task 5, scenario: Storage unavailable): throwing localStorage does not break rendering
- [x] T15 (task 6, scenario: Production registers): register called once with `/sw.js`, scope `/` after load
- [x] T16 (task 6, scenario: Dev does not register without flag): no register call, no console error
- [x] T17 (task 6, scenario: Dev opt-in): `VITE_ENABLE_SW=1` registers
- [x] T18 (task 6, scenario: Registration rejects): rejection logged, not thrown
- [x] T19 (task 6, scenario: Unsupported browser): missing `navigator.serviceWorker` returns quietly
- [x] T20 (task 7, scenario: Dev does not register without flag): root route renders in test env without registering
- [x] T21 (task 8, scenario: Navigation falls back offline): Playwright prod server, activate worker, `setOffline(true)`, navigate, offline page visible
- [x] T22 (task 8, scenario: Try Again recovers): go online, click "Try Again", app loads
- [x] T23 (task 8, scenario: No authenticated content in Cache Storage): `caches.keys()` is `['cookbook-shell-v1']`, entries only offline assets after authenticated browsing and tRPC calls
- [x] T24 (task 8, scenario: Non-navigation requests untouched): login/logout POST and AdSense/font requests not served by the worker
- [x] T25 (task 9, scenario: Recovery behavior): `docs/pwa.md` contains kill-switch procedure and markdown lint passes
