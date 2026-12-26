# github-actions-maintenance Specification

## Purpose

Define which GitHub Actions versions the workflows use and how the build-and-test workflow reports E2E coverage to Codacy.

## Requirements

### Requirement: All GitHub Actions pins use Node-22+ compatible versions
All action version pins in `.github/workflows/` SHALL reference releases that run on Node.js 22 or later. No workflow file SHALL reference a `@v4` (or earlier) pin for `actions/checkout`, `actions/setup-node`, or `actions/upload-artifact`.

#### Scenario: build-and-test uses checkout v6
- **WHEN** the `build-and-test.yml` workflow is inspected
- **THEN** `actions/checkout` SHALL be pinned to `@v6` or later

#### Scenario: build-and-test uses setup-node v6
- **WHEN** the `build-and-test.yml` workflow is inspected
- **THEN** `actions/setup-node` SHALL be pinned to `@v6` or later

#### Scenario: build-and-test uses upload-artifact v6 (test results)
- **WHEN** the `build-and-test.yml` workflow is inspected
- **THEN** the `Upload test results` step SHALL use `actions/upload-artifact@v6` or later

#### Scenario: build-and-test uses upload-artifact v6 (traces)
- **WHEN** the `build-and-test.yml` workflow is inspected
- **THEN** the `Upload test traces` step SHALL use `actions/upload-artifact@v6` or later

### Requirement: CI uploads E2E coverage to Codacy as partial reports

The `build-and-test` workflow SHALL upload `e2e-coverage/lcov.info` to Codacy as additional `--partial` reports (for both JavaScript and TypeScript) after E2E tests complete. A separate `finalize-coverage` job SHALL make the `final` call after the unit, integration and E2E jobs finish.

#### Scenario: E2E LCOV uploaded when present

- **WHEN** E2E tests produce `e2e-coverage/lcov.info`
- **THEN** the `e2e` job's Codacy upload step SHALL call `report --partial -l Javascript -r e2e-coverage/lcov.info` and `report --partial -l TypeScript -r e2e-coverage/lcov.info`

#### Scenario: E2E LCOV upload is skipped gracefully when absent or empty

- **WHEN** `e2e-coverage/lcov.info` does not exist or is empty (e.g. coverage generation failed or production build lacks source maps)
- **THEN** the Codacy upload step SHALL skip the E2E partial uploads without failing the workflow step

#### Scenario: Codacy final called once after all coverage jobs

- **WHEN** the `build-and-unit` job succeeded and the `integration` and `e2e` jobs have finished, whether or not they passed
- **THEN** the `finalize-coverage` job SHALL call `codacy-coverage-reporter.sh final` exactly once

### Requirement: resolve-outdated-comments workflow uses a current checkout action
The `resolve-outdated-comments.yml` workflow SHALL run the shared `dougis-org/cicd-tooling` workflow of the same name, which SHALL use a current, stable, non-deprecated version of `actions/checkout`.

#### Scenario: resolve-outdated-comments checkout is current
- **WHEN** the shared `resolve-outdated-comments.yml` workflow in `dougis-org/cicd-tooling` is inspected
- **THEN** `actions/checkout` SHALL be pinned to `@v6` or later
