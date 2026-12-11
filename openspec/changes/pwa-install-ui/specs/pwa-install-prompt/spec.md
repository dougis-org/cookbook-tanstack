## Purpose

Defines the optional in-app "Install App" entry point: native install prompt capture on Chromium and Add to Home Screen guidance on iOS Safari.

## ADDED Requirements

This document details *changes* to requirements and is additive to the [`design.md`](../../design.md) document, not a replacement.

### Requirement: Install state hook

The system SHALL provide `useInstallPrompt` returning `{ canInstall, isInstalled, isIos, promptInstall }`, listening for `beforeinstallprompt` (calling `preventDefault` and stashing the event) and `appinstalled`, without accessing `window` during render.

#### Scenario: Installable on Chromium

- **Given** a mounted consumer of the hook and no prior install
- **When** a `beforeinstallprompt` event is dispatched on `window`
- **Then** `canInstall` is `true` and the event's default was prevented

#### Scenario: Prompt accepted

- **Given** `canInstall` is `true`
- **When** `promptInstall()` is called and `userChoice` resolves `accepted`
- **Then** the stashed event's `prompt()` was called once and `canInstall` becomes `false`

#### Scenario: Prompt dismissed

- **Given** `canInstall` is `true`
- **When** `promptInstall()` is called and `userChoice` resolves `dismissed`
- **Then** `canInstall` becomes `false` and no error is thrown

#### Scenario: App installed event

- **Given** `canInstall` is `true`
- **When** `appinstalled` is dispatched
- **Then** `isInstalled` is `true` and `canInstall` is `false`

#### Scenario: Standalone detection

- **Given** `matchMedia('(display-mode: standalone)')` matches, or `navigator.standalone` is `true`
- **When** the hook mounts
- **Then** `isInstalled` is `true`

#### Scenario: Listener cleanup

- **Given** a mounted hook
- **When** it unmounts
- **Then** the `beforeinstallprompt` and `appinstalled` listeners are removed

### Requirement: Install entry visibility

The system SHALL render the Install App entry only when the app is installable on Chromium, or when running in iOS Safari outside standalone mode; in all other cases it SHALL render nothing.

#### Scenario: Chromium installable

- **Given** `canInstall` is `true` and the app is not installed
- **When** the entry renders
- **Then** a button labelled "Install App" is visible and clicking it calls `promptInstall()`

#### Scenario: Hidden after install or accept

- **Given** the entry is visible on Chromium
- **When** the user accepts the prompt or `appinstalled` fires
- **Then** the entry is removed from the DOM

#### Scenario: Standalone mode

- **Given** the app runs in standalone display mode
- **When** the entry renders
- **Then** nothing is rendered

#### Scenario: iOS Safari

- **Given** an iOS Safari user agent, not standalone
- **When** the entry renders
- **Then** an "Install App" button is visible

#### Scenario: iOS standalone

- **Given** an iOS user agent with `navigator.standalone === true`
- **When** the entry renders
- **Then** nothing is rendered

#### Scenario: Unsupported browser

- **Given** desktop Firefox (no install event, not iOS)
- **When** the entry renders
- **Then** nothing is rendered

#### Scenario: iPadOS desktop-class user agent

- **Given** platform `MacIntel` with `maxTouchPoints > 1` in Safari
- **When** the hook mounts
- **Then** `isIos` is `true`

#### Scenario: iOS non-Safari browser

- **Given** an iOS user agent containing `CriOS` or `FxiOS`
- **When** the hook mounts
- **Then** `isIos` is `false`

### Requirement: iOS instructions dialog

The system SHALL open an accessible dialog on the iOS path stating "Tap Share, then Add to Home Screen." when the entry is activated.

#### Scenario: Open and focus

- **Given** the iOS entry is visible
- **When** the user activates it by click or keyboard
- **Then** a `role="dialog"` with `aria-modal="true"` and an accessible name appears and focus moves into it

#### Scenario: Close and restore focus

- **Given** the dialog is open
- **When** the user presses Escape or activates "Got It"
- **Then** the dialog closes and focus returns to the trigger

### Requirement: SSR safety

The system SHALL render nothing on the server and on the first client render, enabling the entry only after mount.

#### Scenario: No hydration mismatch

- **Given** server-rendered markup
- **When** the client hydrates with an installable environment
- **Then** no hydration warning is logged and the entry appears after mount

### Requirement: Placement and unobtrusiveness

The system SHALL place the entry in the header drawer below the theme picker as a passive item, with no banner or modal on page load, and without tier gating.

#### Scenario: Drawer placement

- **Given** an installable environment and the drawer open
- **When** the drawer renders
- **Then** the Install App item follows the theme picker

#### Scenario: Not tier-gated

- **Given** users of any tier or anonymous
- **When** the environment is installable
- **Then** the entry renders identically

### Requirement: Design-system and filter-safe markup

The system SHALL use Lucide icons, no emoji, `--theme-*` tokens, `transition-colors`, a visible focus ring, and class names/ids/data attributes free of EasyList-filtered prefixes (`ad-`, `sponsor-`, `promo-`, `banner-`, `adv-`, `adsbygoogle`), using an `install-` prefix.

#### Scenario: No filtered class names

- **Given** every renderable state of the entry and dialog
- **When** all `class`, `id`, and `data-*` values are collected
- **Then** none match a filtered prefix

#### Scenario: Four-theme legibility

- **Given** each of `dark`, `dark-greens`, `light-cool`, `light-warm`
- **When** the entry and dialog are viewed
- **Then** text and focus ring meet WCAG AA contrast

### Requirement: Accessibility

The system SHALL make the entry operable by keyboard alone, with an `aria-label` and a visible focus ring.

#### Scenario: Keyboard and labels

- **Given** the entry is visible
- **When** navigating by keyboard only
- **Then** it is reachable, has `aria-label`, and shows a visible focus ring; dialog focus behavior: see functional scenarios "Open and focus" and "Close and restore focus"

## Traceability

- Hook/SSR -> Install state hook, SSR safety -> tasks 1, 2
- Component/iOS -> Install entry visibility, iOS instructions dialog -> tasks 3, 4
- Placement -> Placement and unobtrusiveness -> task 5
- Markup rules -> Design-system and filter-safe markup -> tasks 3, 6
- Design decisions 1-5 -> respective requirements above
