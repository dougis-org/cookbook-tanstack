---
name: tests
description: Tests for the change
---

# Tests

Strict TDD per task: failing test first, minimal code to pass, refactor.

## Test Cases

- [ ] T1 (task 1, Installable on Chromium): `beforeinstallprompt` dispatch sets `canInstall` and calls `preventDefault`
- [ ] T2 (task 1, Prompt accepted): `promptInstall()` calls `prompt()` once, awaits `userChoice` accepted, `canInstall` false
- [ ] T3 (task 1, Prompt dismissed): dismissed outcome clears `canInstall`, no throw
- [ ] T4 (task 1, App installed event): `appinstalled` sets `isInstalled`, clears `canInstall`
- [ ] T5 (task 1, Standalone detection): matchMedia standalone match yields `isInstalled`
- [ ] T6 (task 1, Standalone detection): `navigator.standalone === true` yields `isInstalled`
- [ ] T7 (task 1, iPadOS desktop-class user agent): `MacIntel` + touch points yields `isIos`
- [ ] T8 (task 1, iOS non-Safari browser): `CriOS`/`FxiOS` yields `isIos` false
- [ ] T9 (task 1, Listener cleanup): unmount removes both listeners
- [ ] T10 (task 2, No hydration mismatch): `renderToString` output empty; hydrate with installable env logs no warning
- [ ] T11 (task 3, Chromium installable): button "Install App" renders and click calls `promptInstall`
- [ ] T12 (task 3, Hidden after install or accept): entry removed after accept / `appinstalled`
- [ ] T13 (task 3, Standalone mode): renders nothing
- [ ] T14 (task 3, iOS Safari): iOS button renders
- [ ] T15 (task 3, iOS standalone): renders nothing
- [ ] T16 (task 3, Unsupported browser): renders nothing
- [ ] T17 (task 4, Open and focus): activation (click and Enter) opens dialog with role, `aria-modal`, name; focus inside; copy "Tap Share, then Add to Home Screen."
- [ ] T18 (task 4, Close and restore focus): Escape closes and restores focus to trigger
- [ ] T19 (task 4, Close and restore focus): "Got It" closes dialog
- [ ] T20 (task 5, Drawer placement / Not tier-gated): Header drawer shows item after theme picker; same for anonymous and signed-in users
- [ ] T21 (task 3, No filtered class names): all states' class/id/data values match no filtered prefix; also asserts no emoji
- [ ] T22 (task 6, Chromium installable): Playwright dispatches synthetic `beforeinstallprompt`, button shows, click calls through to `prompt()`
- [ ] T23 (task 6, Standalone mode): emulated standalone hides entry
- [ ] T24 (task 7, Four-theme legibility): manual check of entry and dialog in all four themes
