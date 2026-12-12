## Purpose

Define how the PWA files (service worker, manifest, offline page, icons) are delivered over HTTP by the production Nitro server so browsers install and update them reliably, without authentication or redirects.

This document details *changes* to requirements and is additive to the [`design.md`](../../changes/archive/2026-12-12-pwa-headers/design.md) document, not a replacement.

## ADDED Requirements

### Requirement: Service worker header contract

The system SHALL serve `/sw.js` with HTTP 200, `Content-Type: text/javascript` (charset allowed), and `Cache-Control` of `no-cache` or `max-age=0, must-revalidate`, from the site root so its scope is `/`, with no redirect.

#### Scenario: Service worker revalidates on every navigation

- **Given** a production build served by `node .output/server/index.mjs`
- **When** an unauthenticated client requests `/sw.js` with redirects disabled
- **Then** the status is 200, content-type starts with `text/javascript`, cache-control contains `no-cache` (or `max-age=0` and `must-revalidate`), and a validator (`etag` or `last-modified`) is present

#### Scenario: Conditional request returns 304

- **Given** the response headers from a first `/sw.js` request
- **When** the client repeats it with `If-None-Match` set to the returned etag (or `If-Modified-Since` set to `last-modified` when no etag is present)
- **Then** the status is 304

#### Scenario: Worker scope is root

- **Given** the served worker
- **When** it is requested
- **Then** the URL path is exactly `/sw.js` and no `Service-Worker-Allowed` header is needed, so default scope is `/`

### Requirement: Manifest header contract

The system SHALL serve `/manifest.webmanifest` with HTTP 200, `Content-Type: application/manifest+json`, and a short public cache (`max-age` of 86400 seconds), reachable without authentication and without redirect.

#### Scenario: Manifest content type and short cache

- **Given** a production build
- **When** an unauthenticated client requests `/manifest.webmanifest` with redirects disabled
- **Then** the status is 200, content-type starts with `application/manifest+json`, and cache-control contains `max-age=86400`

#### Scenario: Relative scope survives host change

- **Given** the served manifest JSON
- **When** `start_url` and `scope` are read
- **Then** both are relative (start with `/` and contain no host), so they remain valid on `recipe.dougis.com` and `www.mycookbooks.us`

### Requirement: Offline page header contract

The system SHALL serve `/offline.html` with HTTP 200, unauthenticated, without redirect, and with revalidation (`no-cache` or `max-age=0, must-revalidate`).

#### Scenario: Offline page revalidates

- **Given** a production build and no session cookie
- **When** the client requests `/offline.html` with redirects disabled
- **Then** the status is 200, content-type starts with `text/html`, and cache-control contains `no-cache` (or `max-age=0` with `must-revalidate`)

### Requirement: Icon cache policy

The system SHALL serve `/icons/*` with HTTP 200 without authentication; it MUST use `immutable` long-lived caching only when filenames are content-hashed, otherwise a modest `max-age` of at most one day.

#### Scenario: Icons use modest cache when names are stable

- **Given** icon files with non-hashed names (for example `/icons/icon-192.png`)
- **When** an unauthenticated client requests each icon listed in the manifest
- **Then** each returns 200, an `image/*` content-type, and cache-control with `max-age` at most 86400 and no `immutable`

### Requirement: PWA paths bypass auth, redirects and 404 handling

The system SHALL NOT subject the PWA paths (`/sw.js`, `/manifest.webmanifest`, `/offline.html`, `/icons/*`) to auth redirects, the app's not-found page, or a domain redirect that prevents the worker script from loading.

#### Scenario: No redirect or auth for PWA paths

- **Given** no cookies and redirects disabled
- **When** each PWA path is requested
- **Then** every response is 200 with no `location` header and no HTML login or not-found body for non-HTML assets

#### Scenario: Worker script is reachable on non-primary host

- **Given** `APP_PRIMARY_URL` points at a different host and the request `Host` is a non-primary named host
- **When** `/sw.js` is requested with redirects disabled
- **Then** the response is 200 (not 301/308) so a worker registered under the old host can fetch updates; if static files bypass the middleware this holds without code changes, otherwise a narrow exemption for `/sw.js` is added (design Decision 4)

### Requirement: Transport and policy posture

The system SHALL be served over HTTPS in production (`force_https` in `fly.toml`), and any Content-Security-Policy present MUST allow `worker-src 'self'` and `manifest-src 'self'`; `robots.txt` and `ads.txt` SHALL remain served unchanged.

#### Scenario: CSP, if present, permits worker and manifest

- **Given** the HTML response for `/`
- **When** a `content-security-policy` header exists
- **Then** the effective `worker-src` (falling back through `child-src`, `script-src`, then `default-src`) and `manifest-src` (falling back to `default-src`) include `'self'`; if absent, the test asserts absence explicitly

#### Scenario: robots and ads unaffected

- **Given** the production build
- **When** `/robots.txt` and `/ads.txt` are requested
- **Then** both return 200 with `text/plain` content-type

### Requirement: Rules are single-sourced and unit-testable

The system SHALL define the PWA header rules in one importable module consumed by the Nitro configuration.

#### Scenario: Rules are single-sourced

- **Given** the module `src/lib/pwa-headers.ts`
- **When** a Vitest test imports it
- **Then** it exposes rules for `/sw.js`, `/manifest.webmanifest`, `/offline.html`, `/icons/**` matching the values above, and `vite.config.ts` passes the same object to `nitro({ routeRules })`

### Requirement: Old-host worker unregister path is documented

The system SHALL document how users and support unregister a worker registered under the old host after the primary-domain migration.

#### Scenario: Unregister path documented

- **Given** the merged change
- **When** a reader opens the PR description or the docs note
- **Then** it lists the DevTools steps and the `getRegistrations().then(...unregister())` snippet

### Requirement: PWA assets are public and leak no session state

The system SHALL serve PWA assets without setting cookies or requiring a session.

#### Scenario: PWA assets are public and leak nothing

- **Given** unauthenticated access
- **When** the PWA paths are requested
- **Then** they are readable by design (see functional scenario: No redirect or auth for PWA paths) and no `set-cookie` header is returned

### Requirement: Updated worker is never pinned by caching

The system SHALL serve `/sw.js` so that whenever the browser checks for a worker update (including on navigation) it revalidates against the server instead of using a cached copy, so a new worker version is discovered. The update-check trigger itself belongs to the browser and the service-worker change.

#### Scenario: Stale worker cannot be pinned by caching

- **Given** an updated `/sw.js` deployed
- **When** a returning client navigates
- **Then** see functional scenario: Service worker revalidates on every navigation

## Traceability

- Proposal "header contract" -> Requirements: Service worker, Manifest, Offline page, Icon cache policy -> Tasks 2-6
- Proposal "not intercepted by auth/404/redirect" -> Requirement: PWA paths bypass auth, redirects and 404 handling -> Task 7
- Proposal "CSP/HTTPS/robots/ads" -> Requirement: Transport and policy posture -> Task 8
- Proposal "automated test" / Design Decision 2 -> Requirement: Rules are single-sourced -> Tasks 1, 2
- Proposal "domain migration / unregister path" / Design Decision 4 -> Requirements: Manifest relative scope, Unregister path documented -> Tasks 7, 9
