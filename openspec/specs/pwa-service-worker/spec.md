## Purpose

Defines the minimal, safe service worker (`public/sw.js`) that supports installability and a branded offline fallback without caching application content.

## ADDED Requirements

### Requirement: Install precaches only the offline shell

The worker SHALL, on `install`, call `skipWaiting()` and precache only `/offline.html` and its icon into the cache named `cookbook-shell-v1`.

#### Scenario: Install precaches offline assets

- **Given** a fresh browser profile
- **When** the worker installs
- **Then** `caches.keys()` equals `['cookbook-shell-v1']` and its entries are only `/offline.html` and the offline icon

#### Scenario: Missing icon does not abort install

- **Given** the icon request fails during install
- **When** the worker installs
- **Then** install still succeeds with `/offline.html` cached

### Requirement: Activate removes stale caches

The worker SHALL, on `activate`, delete every cache whose name starts with `cookbook-` and is not the current version, then call `clients.claim()`.

#### Scenario: Stale caches removed on activate

- **Given** caches `cookbook-shell-v0` and `other-cache` exist
- **When** the worker activates with current cache `cookbook-shell-v1`
- **Then** `cookbook-shell-v0` is deleted and `other-cache` is kept

### Requirement: Navigation-only network-first handling

The worker SHALL call `respondWith` only for same-origin GET navigation requests (`request.mode === 'navigate'`) outside `/api/*` and `/_server*`, fetching from the network and returning the cached `/offline.html` only when the fetch rejects.

#### Scenario: Navigation falls back offline

- **Given** the network is unavailable
- **When** the user navigates to any app page
- **Then** the response is the cached `/offline.html`

#### Scenario: Online navigation unchanged

- **Given** the network is available
- **When** the user navigates to an app page
- **Then** the network response is returned unmodified

#### Scenario: Server errors pass through

- **Given** the server responds 500 to a navigation
- **When** the worker handles it
- **Then** the 500 response is returned, not the offline page

### Requirement: Everything else falls through untouched

The worker SHALL NOT call `respondWith` for non-GET requests, cross-origin requests (including AdSense and font hosts), `/api/*`, `/_server*`, or non-navigation requests, and SHALL NOT `cache.put` any navigation or API response.

#### Scenario: Non-navigation requests untouched

- **Given** requests: POST navigation form, GET `/api/x`, GET `/_server/y`, a same-origin script, a `fonts.googleapis.com` request, an AdSense script
- **When** `shouldHandle` evaluates each
- **Then** it returns false for all and `respondWith` is not called

#### Scenario: No authenticated content in Cache Storage

- **Given** a logged-in user browses pages and triggers tRPC calls with the worker active
- **When** Cache Storage is inspected
- **Then** it contains only `cookbook-shell-v1` with only offline assets

## Traceability

- Proposal element (SW lifecycle/fetch/exclusions) -> the requirements above
- [Design](../../changes/archive/2026-12-11-pwa-sw/design.md) Decisions 1, 2, 3, 6 -> all requirements
- Requirement -> Task(s): see [tasks.md](../../changes/archive/2026-12-11-pwa-sw/tasks.md) tasks 1-4

## Non-Functional Acceptance Criteria

### Requirement: Security

#### Scenario: Access control

- See functional scenario: No authenticated content in Cache Storage

### Requirement: Reliability

#### Scenario: Recovery behavior

- **Given** a worker misbehaves in production
- **When** the self-unregistering kill-switch `sw.js` is deployed
- **Then** clients unregister and delete all `cookbook-*` caches on next update check
