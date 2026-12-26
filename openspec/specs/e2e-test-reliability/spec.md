# e2e-test-reliability Specification

## Purpose

Defines deterministic Playwright E2E readiness signals (`data-hydrated`), native retrying assertions for post-interaction state changes, and cross-context synchronization helpers in `src/e2e/helpers/app.ts`.

## Requirements

### Requirement: Deterministic navigation-readiness signal

The system SHALL expose a boolean DOM marker (`data-hydrated` on `<html>`) that is present if and only if the current route's React tree has committed and TanStack Router's status is `idle` (no pending navigation, lazy route-chunk load, or loader in flight). `waitForHydration(page)` SHALL wait on this marker instead of a `networkidle` heuristic and a fixed sleep.

#### Scenario: Fresh navigation to a route with lazy-loaded code

- **Given** a Playwright test calls `gotoAndWaitForHydration(page, '/cookbooks/:id/toc')`, a route that loads its module via code-splitting
- **When** the navigation begins
- **Then** `data-hydrated` is absent on `<html>` until the route's lazy chunk resolves and the router status reaches `idle`, and `waitForHydration` does not resolve until that point — even if `#app-shell` became visible earlier via the boot-loader's stylesheet gate

#### Scenario: Client-side navigation after initial hydration

- **Given** a page has already completed initial hydration (`data-hydrated="true"`) and a test triggers an in-app navigation (e.g. clicking a `Link`) to a different route
- **When** the navigation begins
- **Then** `data-hydrated` is removed while the router status is `pending`, and is re-set only once the new route's status reaches `idle`, so a `waitForHydration` call issued after the navigation trigger correctly waits for the new route rather than reading the stale marker from the previous route

#### Scenario: `networkidle` and fixed sleep are no longer part of the wait path

- **Given** a route that keeps a non-blocking background request open (e.g. an analytics beacon) past the point the router reaches `idle`
- **When** `waitForHydration(page)` is called
- **Then** it resolves once `data-hydrated="true"` is present, without waiting on or being affected by outstanding network activity, and without any unconditional sleep

### Requirement: Post-interaction settle assertions use native retrying expectations, not the hydration marker

The system SHALL verify same-page state changes that occur after initial hydration (e.g. a theme selection commit) using Playwright's auto-retrying assertions (`toHaveClass`, `toHaveCSS`, etc.) scoped to the specific state being changed, rather than a fixed sleep or the navigation-readiness marker.

#### Scenario: Theme dropdown commit followed by a computed-style read

- **Given** a test on `/` has already completed initial hydration and selects "Light (cool)" via the theme dropdown with `commit: true`
- **When** the test needs to read `getComputedStyle` on the header background to assert a color change
- **Then** the test first awaits `expect(page.locator('html')).toHaveClass(/light-cool/)`, which retries until the class mutation lands, before reading computed style — no `waitForTimeout` call is used

### Requirement: Fix `networkidle` instance in `cookbooks-collaboration.spec.ts`

The system SHALL NOT use `page.waitForLoadState("networkidle")` in `src/e2e/cookbooks-collaboration.spec.ts`. Its `inviteCollaborator()` helper SHALL use the hydration/readiness helpers in `src/e2e/helpers/app.ts` (or a retrying Playwright expectation scoped to the specific state change being awaited) instead.

#### Scenario: Collaborator invite flow no longer waits on networkidle

- **Given** `cookbooks-collaboration.spec.ts`'s `inviteCollaborator()` helper
- **When** the collaboration test suite runs
- **Then** no call site in that file uses `waitForLoadState("networkidle")`
- **And** the existing collaboration test scenarios (TC-COL-1, TC-COL-2, and others in the file) pass

### Requirement: Cross-context readiness wait for concurrent multi-user tests

The system SHALL provide a reusable Playwright helper in `src/e2e/helpers/app.ts` that waits for a second, concurrently open browser context's page to reflect a state change caused by an action taken in a first context, using a retrying Playwright expectation rather than `networkidle` or a fixed sleep.

#### Scenario: Recipient context observes an owner's action

- **Given** two `Page` objects in two separate `BrowserContext`s, authenticated as the owner and the recipient respectively, both already past initial hydration
- **When** the owner's page performs an action that changes server state visible to the recipient (e.g. granting or revoking a library share)
- **Then** `waitForContextToReflect` resolves once the expected state is observable on the recipient's page using a retrying Playwright expectation rather than `networkidle` or `waitForTimeout`
- **And** the helper first attempts a synthetic focus/visibilitychange dispatch so the client's refetch-on-window-focus behavior can satisfy the assertion without navigation, falling back to reloading the current route only if the state does not appear within the grace period

### Requirement: Reliability of deterministic hydration wait

The `data-hydrated` readiness signal and `waitForHydration` helper SHALL NOT introduce new flaky failures attributable to settling before route content is ready.

#### Scenario: No new flakes introduced by removing `networkidle`

- **Given** the full e2e suite runs with marker-based hydration waits
- **When** Playwright executes the suite
- **Then** no reproducible failures are attributable to the marker settling before route content is ready or to the removal of the `networkidle` check

### Requirement: Performance of hydration and cross-context waits

The marker-based `waitForHydration` and `waitForContextToReflect` helpers SHALL resolve as soon as their target conditions are met without fixed sleep floors or multi-second `networkidle` stalls.

#### Scenario: Wait path is no slower than the previous guess chain

- **Given** `waitForHydration` waits on `html[data-hydrated="true"]` without a `networkidle` attempt or unconditional sleep
- **When** `waitForHydration` is used across the suite
- **Then** aggregate e2e suite wall-clock time does not regress, since the wait resolves as soon as the router is idle

#### Scenario: No new flakes introduced by the cross-context helper

- **Given** the full e2e suite including `library-sharing-account.spec.ts`
- **When** the suite runs with `waitForContextToReflect`
- **Then** no reproducible failures are attributable to the cross-context helper's timing or to the removal of `networkidle` from `cookbooks-collaboration.spec.ts`
