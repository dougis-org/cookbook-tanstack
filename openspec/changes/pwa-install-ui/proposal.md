## GitHub Issues

- #766 (epic: #759)

## Why

- Problem statement: Browsers show their own install UI, which is easy to miss. iOS Safari fires no `beforeinstallprompt`, so iOS users have no way to learn they can add My CookBooks to the Home Screen.
- Why now / impact: The sibling PWA work (manifest, service worker, head wiring) makes the app installable; a first-party entry improves discoverability. Optional polish, not required for installability.
- Current vs desired behavior: Today there is no in-app install affordance. Desired: a small, unobtrusive "Install App" entry in the header drawer that triggers the native prompt on Chromium, shows Add to Home Screen steps on iOS Safari, and renders nothing elsewhere or once installed.
- Constraints, assumptions, edge cases:
  - Follow `design-system/CLAUDE.md`: Lucide icons only, no emoji, Title Case CTAs, second person, `--theme-*` tokens only, `transition-colors` only.
  - Class names must avoid EasyList-filtered prefixes (`ad-*`, `promo-*`, `banner-*`, `sponsor-*`, `adv-*`); use `install-*`.
  - Not tier-gated.
  - SSR/hydration: render nothing on the server and on first client render; enable after mount.
  - `beforeinstallprompt` only fires when the manifest + service worker (sibling issues) are in place; without them the entry simply never appears on Chromium (safe degradation).
  - iOS detection includes iPadOS reporting as `MacIntel` with touch points; iOS non-Safari browsers (CriOS/FxiOS) are treated as no-instructions unless they support Add to Home Screen (assumed: show only for Safari).

## Scope

### In Scope

- `src/lib/pwa/useInstallPrompt.ts` hook returning `{ canInstall, isInstalled, isIos, promptInstall() }`.
- `src/components/pwa/InstallAppButton.tsx` (default export, explicit props interface) with Chromium and iOS paths.
- Placement as a passive menu item in the header drawer, below the theme picker.
- Tests: Vitest + RTL (hook, component, class-name grep) and Playwright (Chromium synthetic event, standalone emulation).
- Design-system reference update if a new pattern (dialog) is introduced.

### Out of Scope (non-goals)

- Install analytics, A/B tests on copy, push-permission prompts.
- Manifest, service worker, icons, head wiring (sibling issues).
- Tier gating or upsell behavior.
- First-load banners or modals; dismissal persistence (see design: passive menu item, not required).
- Account-page placement.

## What Changes

- New hook `useInstallPrompt` and component `InstallAppButton`.
- `Header.tsx` drawer renders `<InstallAppButton />` below the theme picker.
- Capabilities:
  - New Capabilities: `pwa-install-prompt`
  - Modified Capabilities: none (header drawer gains an item but no existing spec requirement changes)

## Risks

- Risk: Feature is inert until sibling PWA issues land. Impact: cannot be verified end-to-end on real Chromium. Mitigation: Playwright dispatches a synthetic `beforeinstallprompt`; declare dependency explicitly.
- Risk: Hydration mismatch. Mitigation: initial state all-false, set in `useEffect`.
- Risk: iOS UA sniffing brittleness. Mitigation: isolate in one pure helper with unit tests.
- Risk: Header.tsx is large and shared with other agents' changes. Mitigation: minimal one-line insertion.

## Open Questions

- Dismissal persistence: issue says not required for a passive menu item. Assumed none is built. Needed from: owner; blocker for apply: no.
- Placement: header drawer chosen as primary; account page deferred. Blocker: no.

## Change Control

If scope changes after approval, update `proposal.md`, `design.md`, `specs/**/*.md`, and `tasks.md` before implementation starts.
