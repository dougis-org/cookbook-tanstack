# e2e-test-waits Specification

## Purpose

Defines the suite-wide Playwright E2E wait policy requiring state-based readiness signals instead of `networkidle` or fixed `waitForTimeout` sleeps.

## Requirements

### Requirement: E2E waits use state-based signals, never `networkidle` or fixed sleeps

The E2E suite under `src/e2e/**` SHALL wait on an explicit, state-based readiness signal — the hydration marker (`waitForHydration` / `gotoAndWaitForHydration` / `waitForRouterIdle`) for post-navigation readiness, or a specific locator/text assertion for a post-mutation, same-page state change — instead of `page.waitForLoadState("networkidle")` or `page.waitForTimeout(...)`.

#### Scenario: Post-navigation wait after a client-side route change

- **Given** a test has just triggered a navigation (via `page.waitForURL(...)` resolving, a helper that internally navigates, or an explicit `page.goto`) and no subsequent step in that test yet confirms the destination page has hydrated
- **When** the test needs to interact with or assert against the destination page
- **Then** the test calls `waitForHydration(page)` (or `gotoAndWaitForHydration` for a fresh `goto`) immediately after the navigation resolves, and contains no `page.waitForLoadState("networkidle")` call for that purpose

#### Scenario: Redundant wait removed when an adjacent step already guarantees readiness

- **Given** a `networkidle` or `waitForTimeout` call is immediately preceded or followed by another wait or assertion that already guarantees the same precondition (e.g. an explicit `waitForHydration(page)` call on the next line, a locator's `.waitFor({ state: "visible" | "hidden" })`, or an `expect(...)` assertion that already retries)
- **When** the wait policy is applied to that file
- **Then** the redundant `networkidle`/`waitForTimeout` call is omitted and the test's pass/fail behavior for every existing assertion is unchanged

#### Scenario: Autosave completion is asserted via visible status text, not a sleep

- **Given** a test has just triggered a form change that is autosaved (via `useAutoSave`'s debounce), on either the local-only (new recipe) or server-backed (edit) path
- **When** the test needs to confirm the autosave has completed before proceeding (e.g. before reloading to check draft restoration, or before asserting server-persisted state)
- **Then** the test asserts `expect(page.getByText("Saved")).toBeVisible()` (with an appropriate timeout covering the debounce plus any mutation round-trip) instead of `page.waitForTimeout(...)`

### Requirement: Reliability of state-based E2E waits

State-based E2E waits SHALL NOT increase test flake rates by resolving before their target UI precondition is true.

#### Scenario: No increase in flake rate from the swapped waits

- **Given** the E2E suite uses state-based waits
- **When** the suite is run repeatedly (e.g. 3 consecutive runs)
- **Then** every run passes with no new intermittent failures attributable to a wait that resolves before its precondition is actually true

### Requirement: Performance of state-based E2E waits

State-based E2E waits SHALL NOT regress overall `npm run test:e2e` wall-clock duration compared to `networkidle` and fixed sleeps.

#### Scenario: Suite wall-clock time does not regress

- **Given** a baseline wall-clock duration for `npm run test:e2e`
- **When** the suite runs with state-based waits
- **Then** total duration is equal to or lower than the baseline because fixed sleeps and full-network waits are replaced with targeted marker and locator waits
