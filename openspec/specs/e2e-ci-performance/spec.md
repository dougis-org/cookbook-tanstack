# e2e-ci-performance Specification

## Purpose

Defines Playwright E2E CI execution efficiency, runtime observability, concurrency reliability, and budget enforcement in `.github/workflows/build-and-test.yml` and `playwright.config.ts`.

## Requirements

### Requirement: Measured Playwright CI runtime visibility

The system SHALL provide maintainers with enough observable runtime information to identify whether Playwright CI minutes are dominated by worker configuration, spec-file skew, or retry-driven instability.

#### Scenario: runtime visibility is available during optimization

- **Given** a pull request run of `.github/workflows/build-and-test.yml`
- **When** the Playwright segment completes
- **Then** maintainers can determine which parts of the E2E segment are the main runtime bottlenecks using workflow output and generated JSON runtime report artifacts

#### Scenario: lightweight observability does not become the primary source of cost

- **Given** runtime visibility is added for the Playwright segment
- **When** the workflow is executed on pull requests
- **Then** the added observability remains lightweight enough that it does not negate CI-minute savings

### Requirement: Full-suite pull request E2E execution efficiency

The system SHALL continue to run the full Playwright suite with E2E coverage on every pull request while using a deterministic CI execution model that is more efficient than a serialized single-worker baseline.

#### Scenario: full-suite validation is preserved

- **Given** a pull request triggers `.github/workflows/build-and-test.yml`
- **When** the E2E stage runs
- **Then** the workflow executes the full Playwright suite rather than a filtered subset and produces the expected E2E coverage output path

#### Scenario: worker configuration is no longer hard-pinned to serialized CI execution

- **Given** the repository is running Playwright in CI
- **When** the E2E job executes
- **Then** the CI path uses a validated worker configuration above the previous `workers: 1` baseline (configured via `PLAYWRIGHT_CI_WORKERS`)

#### Scenario: heavy skew is addressed when it blocks concurrency gains

- **Given** one or more Playwright spec files dominate runtime or retries under increased concurrency
- **When** concurrency is tuned
- **Then** the high-skew specs or shared setup patterns are rebalanced, split, or isolated enough for the chosen worker configuration to remain deterministic

### Requirement: Performance of Playwright CI runtime

The system SHALL maintain measurable Playwright CI runtime efficiency through configurable multi-worker execution and runtime reporting.

#### Scenario: CI-minute reduction is demonstrated against baseline

- **Given** a baseline measurement of the Playwright segment
- **When** the worker configuration and test-balance settings are applied
- **Then** maintainers can compare CI-minute usage via the runtime summary report and verify that concurrency yields a measurable reduction

### Requirement: Security of PR E2E validation coverage

The CI E2E configuration SHALL NOT weaken pull request validation by skipping the full E2E suite or suppressing failure signals.

#### Scenario: PR validation coverage is not weakened

- **Given** Playwright and workflow configuration in `.github/workflows/build-and-test.yml`
- **When** the CI path runs on a pull request
- **Then** it does not bypass required pull request validation by skipping the full E2E suite or suppressing failure signals

### Requirement: Reliability of concurrent Playwright CI execution

The system SHALL keep concurrent Playwright CI execution deterministic and free of shared-state contention.

#### Scenario: unstable concurrency changes are rejected or rolled back

- **Given** higher Playwright concurrency introduces repeated flaky failures, elevated retries, or shared-state contention
- **When** the configuration is validated
- **Then** the change either includes the fixes needed to restore deterministic behavior or reverts to a stable worker configuration before merge

### Requirement: Operability of Playwright worker configuration

Playwright CI worker configuration SHALL remain isolated to environment variables and workflow config so maintainers can adjust or revert concurrency without modifying unrelated CI jobs.

#### Scenario: maintainers can revert quickly

- **Given** the CI worker configuration proves unreliable
- **When** maintainers need to recover quickly
- **Then** adjusting `PLAYWRIGHT_CI_WORKERS` or `playwright.config.ts` restores the prior baseline without affecting unrelated CI capabilities

### Requirement: E2E test suite completes within CI budget

The system SHALL execute the full Playwright E2E test suite to completion within the 10-minute `Run E2E tests` step budget on every CI run, including main-branch pushes.

#### Scenario: all tests complete on a main-branch push

- **Given** a push to the `main` branch triggers the `build-and-test` workflow
- **When** the `Run E2E tests` step executes
- **Then** the step completes within the 10-minute timeout, the `playwright-report` artifact is uploaded, and the step exits with status `success`

#### Scenario: auth-related tests pass without retries

- **Given** the CI E2E run is underway with 2 workers
- **When** tests from `admin/admin-users.spec.ts`, `auth-session.spec.ts`, and `cookbooks-auth.spec.ts` execute
- **Then** they complete successfully on their first attempt without hitting cold-start timeouts

#### Scenario: pre-heating state does not block test navigation

- **Given** the production server is running and warmed up
- **When** any test calls `page.goto("/")` as its first step
- **Then** `#app-shell` becomes visible within 10 seconds, and the test proceeds without hitting the 30-second test timeout

### Requirement: `continue-on-error` is not required as a permanent workaround

The system SHALL NOT rely on `continue-on-error: true` to mask E2E failures on pull request builds.

#### Scenario: E2E failure is visible and blocking on PRs

- **Given** `.github/workflows/build-and-test.yml` is active on pull requests
- **When** a pull request CI run encounters an E2E failure
- **Then** the `Run E2E tests` step reports failure and the PR check fails
