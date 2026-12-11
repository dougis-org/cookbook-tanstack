## Context

- Touches: new `src/lib/pwa/useInstallPrompt.ts`, new `src/components/pwa/InstallAppButton.tsx`, one insertion in `src/components/Header.tsx` (drawer, below theme picker). Reference dialog pattern: `src/components/ui/ConfirmDialog.tsx` (Escape handling, `role="dialog"`, `aria-modal`).
- Sibling dependencies (explicit):
  - **Manifest + icons + head wiring** (`pwa-manifest`, `pwa-icons`, `pwa-head`): Chromium requires a valid manifest to fire `beforeinstallprompt`.
  - **Service worker** (`pwa-sw`): also required for installability on Chromium.
  - Neither blocks implementation or merging; without them the Chromium entry never shows (safe). iOS instructions show independent of them, but are only meaningful once the manifest/head tags exist, so end-to-end verification waits on those siblings.
  - `pwa-themecolor`, `pwa-headers`, `pwa-e2e-docs`: no coupling; `pwa-e2e-docs` may later reference this feature.

## Goals / Non-Goals

- Goals: see proposal. Additional: hook is independently testable with no DOM component; pure helper for iOS detection.
- Non-Goals: see proposal.

## Decisions

### Decision 1: `useInstallPrompt` hook with mount-gated state

- Chosen: `useState` initial `{ canInstall:false, isInstalled:false, isIos:false }`; a single `useEffect` reads `matchMedia('(display-mode: standalone)')`, `navigator.standalone`, UA; registers `beforeinstallprompt` (preventDefault, stash in a `useRef`, set `canInstall`) and `appinstalled` (clear stash, `isInstalled=true`, `canInstall=false`); cleans up listeners. `promptInstall()` calls `prompt()` on the stashed event, awaits `userChoice`, clears the stash (an event can be used once), sets `canInstall=false`; resolves to the outcome (`'accepted' | 'dismissed' | 'unavailable'`). Also subscribes to the `matchMedia` change event so installing in-session hides the entry.
- Alternatives: module-level event capture (catches events fired before mount, but adds global state and SSR hazards). Rejected for simplicity; the app shell mounts the header early. Revisit if the event is observed to fire before hydration.
- Proposal element: hook, SSR-safe, no hydration mismatch.
- Requirements: no `window` access during render; listeners removed on unmount. Spec: "Hook exposes install state", "Server render and first client render are empty".

### Decision 2: iOS detection as a pure helper

- Chosen: `isIosSafari(ua, platform, maxTouchPoints)` in the hook file: iPhone/iPad/iPod UA, or `MacIntel` with `maxTouchPoints > 1` (iPadOS); exclude `CriOS|FxiOS|EdgiOS|OPiOS`. `isIos` reflects "iOS Safari"; the entry shows when `isIos && !isInstalled`.
- Alternatives: feature detection (no reliable signal exists on iOS).
- Requirements: unit-testable with injected values. Spec: "iOS Safari shows instructions", "iOS standalone shows nothing".

### Decision 3: `InstallAppButton` renders per state, nothing otherwise

- Chosen: returns `null` unless `canInstall` (Chromium path) or `isIos && !isInstalled` (iOS path). Button label "Install App", Lucide `Download` icon, `aria-label="Install App"`, classes prefixed `install-*`, theme tokens, `transition-colors`, visible focus ring (`focus-visible:ring-2` with `--theme-accent`). Chromium click calls `promptInstall()`. iOS click opens a dialog (modeled on `ConfirmDialog`): `role="dialog"`, `aria-modal`, labelled heading, copy "Tap Share, then Add to Home Screen." (second person; reviewed against voice rules), single "Got It" button (Title Case) that receives initial focus; Escape and backdrop click close; focus returns to the trigger on close.
- Props: `{ className?: string; onNavigate?: () => void }` (`onNavigate` lets the drawer close after activation if desired).
- Requirements: keyboard accessible, four-theme contrast. Spec: "Chromium entry", "iOS dialog accessibility".

### Decision 4: Placement in header drawer, passive item; no dismissal persistence

- Chosen: drawer below theme picker only; no banner/modal on load; no `localStorage` dismissal since the entry is passive (issue allows this). Account page deferred.
- Proposal element: placement + dismissal.
- Testability: Header render test asserts the item appears after the theme picker when installable.

### Decision 5: Class-name safety check as a test

- Chosen: a Vitest test renders every state and asserts no `class`, `id`, or `data-*` attribute value matches `/(^|[\s-_])(ad|ads|adv|sponsor|sponsored|promo|promotion|banner)([\s-_]|$)/` or contains `adsbygoogle`. Spec: "No filtered class names".

## Risks / Trade-offs

- Event fires before hook mounts: low likelihood (header is in root layout); mitigated per Decision 1 note.
- `beforeinstallprompt` is non-standard (Chromium only): intentional; other browsers render nothing.

## Rollback / Mitigation

- Trigger: install entry misbehaves in production. Steps: remove the `<InstallAppButton />` line from `src/components/Header.tsx` (hook and component are otherwise unreferenced). No data migration. Verify the drawer renders without the item.

## Operational Blocking Policy

- CI (including quality gates and coverage) failure: fix in code, re-run locally, push; never waive or lower a gate. Max two fix iterations, then escalate to the user.
- Security check failure: treat as blocking; fix or escalate.
- Blocked/stale review: ping reviewer after 24h; escalate to the user after 48h.

## Open Questions

- None technical beyond the proposal's; no unresolved ambiguity blocks apply.
