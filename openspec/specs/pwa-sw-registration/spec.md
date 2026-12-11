## Purpose

Defines how the client registers the service worker: gated by environment, non-blocking, and failure-tolerant.

## ADDED Requirements

### Requirement: Gated registration

`registerServiceWorker()` SHALL register `/sw.js` with scope `/` after window `load` only when service workers are supported and either `import.meta.env.PROD` is true or `VITE_ENABLE_SW` is `'1'`.

#### Scenario: Production registers

- **Given** a production build and a browser with service worker support
- **When** the page has loaded
- **Then** `navigator.serviceWorker.register('/sw.js', { scope: '/' })` is called once

#### Scenario: Already-loaded document registers immediately

- **Given** a production build and `document.readyState === 'complete'` when the helper runs
- **When** `registerServiceWorker()` runs
- **Then** `register` is called immediately without waiting for another `load` event

#### Scenario: Dev does not register without flag

- **Given** a dev build and `VITE_ENABLE_SW` unset
- **When** `registerServiceWorker()` runs
- **Then** `register` is not called and no console error is emitted

#### Scenario: Dev opt-in

- **Given** a dev build and `VITE_ENABLE_SW=1`
- **When** the page loads
- **Then** the worker is registered

### Requirement: Non-blocking and failure tolerant

Registration SHALL never block rendering, SHALL be invoked from a client-only effect in the root route, and SHALL catch and log registration errors without throwing.

#### Scenario: Registration rejects

- **Given** `register` rejects
- **When** the helper runs
- **Then** the error is logged and no exception propagates

#### Scenario: Unsupported browser

- **Given** `navigator.serviceWorker` is undefined
- **When** the helper runs
- **Then** it returns without error

## Traceability

- Proposal (registration, update flow) -> requirements above; [Design](../../changes/archive/2026-12-11-pwa-sw/design.md) Decision 5
- Requirement -> Task(s): [tasks.md](../../changes/archive/2026-12-11-pwa-sw/tasks.md) tasks 6-7
