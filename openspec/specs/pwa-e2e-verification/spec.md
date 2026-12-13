## Purpose

Defines the automated and manual verification that keeps My CookBooks installable as a PWA and prevents regressions from the service worker in other suites.

## ADDED Requirements

### Requirement: PWA e2e spec coverage

The system SHALL provide `src/e2e/pwa.spec.ts` that verifies manifest, icons, head tags, service worker lifecycle, offline fallback and cache contents in Chromium against a production build.

#### Scenario: Manifest and head tags

- **Given** the production app is served
- **When** the home page is loaded
- **Then** a `link[rel=manifest]` exists, its URL returns 200 with a manifest containing `name`, `short_name`, `start_url`, `scope`, `display`, `theme_color`, `background_color` and icons including 192, 512 and a maskable entry, and `apple-touch-icon` and `meta[name=theme-color]` are present

#### Scenario: Icons resolve

- **Given** the fetched manifest
- **When** each icon `src` is requested
- **Then** every response is 200 with an image content type

#### Scenario: Service worker registers and activates

- **Given** a production build and service workers allowed
- **When** the page loads and `navigator.serviceWorker.ready` resolves
- **Then** the registration's active worker state is `activated`

#### Scenario: Offline navigation shows fallback

- **Given** the worker is active and controlling the page
- **When** the context goes offline and a document navigation is made
- **Then** the branded offline fallback page content is shown

#### Scenario: Cache holds only shell assets

- **Given** the worker has activated and pages were visited
- **When** all Cache Storage entries are enumerated
- **Then** every cached URL is in the shell-asset allowlist and none is an HTML page or `/api/` response

### Requirement: Service worker isolation in the general suite

The system SHALL configure Playwright so service workers are blocked for every spec except `pwa.spec.ts`.

#### Scenario: General suite blocks service workers

- **Given** `playwright.config.ts`
- **When** a non-PWA spec runs
- **Then** `navigator.serviceWorker.getRegistrations()` returns an empty list

#### Scenario: Existing suites still pass

- **Given** the SW is shipped
- **When** `fouc-prevention`, `hydration-marker`, `header-sidebar` and `dark-theme` specs run
- **Then** all pass

### Requirement: Optional Lighthouse installability check

The system SHALL offer a Lighthouse script asserting installability that, if run in GitHub Actions, is non-blocking and follows `docs/standards/ci-cd.md`.

#### Scenario: Lighthouse installability check is non-blocking

- **Given** the optional job exists
- **When** it fails
- **Then** required PR checks still pass and the failure is visible in the job log

### Requirement: Manual device verification and kill switch

The system SHALL record results of a manual checklist and one preview-environment kill-switch test before this change is considered done.

#### Scenario: Manual checklist recorded

- **Given** the checklist in `docs/pwa.md`
- **When** verification is complete
- **Then** the PR or issue lists a result for each item (Android Chrome, iOS Safari, desktop Chrome/Edge, four themes standalone, auth flow, ads/tier surfaces/print, Lighthouse on production), with device limitations noted

#### Scenario: Kill switch removes the worker

- **Given** an installed or visited preview deployment with an active worker
- **When** the documented kill-switch procedure is applied
- **Then** the worker is unregistered, caches are cleared, and the next load is served without the worker

### Requirement: Offline test reliability

The PWA spec SHALL be deterministic under CI retries.

#### Scenario: Offline test stability

- **Given** CI retries set to 2
- **When** the PWA spec runs
- **Then** it passes without relying on fixed sleeps (web-first assertions and `serviceWorker.ready` only)

## Traceability

- Proposal element (pwa.spec.ts) -> PWA e2e spec coverage; Decision 2, 3
- Proposal element (Playwright config) -> Service worker isolation; Decision 1
- Proposal element (Lighthouse) -> Optional Lighthouse installability check; Decision 4
- Proposal element (manual, kill switch) -> Manual device verification and kill switch; Decision 6
- Requirement -> Task(s): PWA e2e spec coverage -> tasks 2-3; isolation -> task 1; Lighthouse -> task 4; manual -> tasks 7-8
