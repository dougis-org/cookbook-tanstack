# ci-parallelism Specification

## Purpose

Defines separated unit and integration test scripts, parallel downstream CI job execution, build artifact reuse, and Codacy partial coverage aggregation in `.github/workflows/build-and-test.yml`.

## Requirements

### Requirement: Separated CI test suite filters

The system SHALL provide distinct script targets in `package.json` to filter and execute the unit and integration suites separately.

#### Scenario: Running unit tests only

- **Given** the repository contains both unit and integration test files
- **When** executing the `npm run test:unit` script
- **Then** only fast unit tests are executed and files matching `**/*.integration.test.ts`, `**/*.integration.spec.ts`, or bare `integration.test.ts`/`integration.spec.ts` (e.g., `**/integration.test.ts`) are excluded

#### Scenario: Running integration tests only

- **Given** the repository contains both unit and integration test files
- **When** executing the `npm run test:integration` script
- **Then** only integration test files matching `**/*.integration.{test,spec}.ts` or matching the positional substring filter `integration` (e.g. `src/server/trpc/__tests__/integration.test.ts`) are executed

### Requirement: CI Workflow Execution Order

The CI system SHALL execute the build and unit testing in an initial phase, and run integration and E2E testing in parallel downstream.

#### Scenario: Pull request build succeeds and triggers downstream parallel suites

- **Given** a pull request triggers the `Build and Test` GitHub Actions workflow
- **When** the `build-and-unit` job successfully compiles the code and all unit tests pass
- **Then** the `integration` job and the `e2e` job execute concurrently on separate runner instances

#### Scenario: Pull request build fails and skips downstream suites

- **Given** a pull request triggers the `Build and Test` GitHub Actions workflow
- **When** the `build-and-unit` job fails during compilation or unit testing
- **Then** downstream jobs (`integration`, `e2e`, and `finalize-coverage`) are not executed, failing the CI run immediately

### Requirement: Performance (CI Throughput)

The CI system SHALL upload the `.output/` build artifact from `build-and-unit` and reuse it in the `e2e` job without rebuilding.

#### Scenario: Re-use of built artifacts

- **Given** the `build-and-unit` job successfully runs `npm run build`
- **When** the `e2e` job downloads the resulting artifact
- **Then** E2E server warmup begins using the downloaded `.output/` bundle without performing another compilation step

### Requirement: Reliability (Codacy Coverage Sync)

The CI system SHALL aggregate partial coverage reports from parallel test jobs via the `finalize-coverage` job's `final` hook.

#### Scenario: Merging of parallel coverage runs

- **Given** multiple runners upload partial test coverages concurrently using `--partial`
- **When** the `finalize-coverage` job executes the `final` hook
- **Then** Codacy aggregates the partial reports into a single, unified codebase coverage report
