# deploy-lockfile-compat Specification

## Purpose

Defines Node 24 / npm 11 lockfile compatibility between CI and Docker builds so that `npm ci` succeeds deterministically during deployment.

## Requirements

### Requirement: Docker npm ci lockfile compatibility

The system SHALL produce a `package-lock.json` that passes `npm ci` validation inside `node:24-alpine` (npm 11) without error.

#### Scenario: Clean Docker npm ci succeeds

- **Given** the committed `package-lock.json` on the main branch
- **When** `npm ci` is executed inside `node:24-alpine` with no pre-existing `node_modules`
- **Then** `npm ci` exits with code 0 and installs all dependencies without error

#### Scenario: Lockfile drift is caught at PR time, not deploy time

- **Given** a PR branch where a developer added a dependency and ran `npm install` locally on Node 22
- **When** the `build-and-test.yml` CI pipeline runs `npm install` on Node 24 and detects a lockfile change
- **Then** CI auto-commits the corrected lockfile to the PR branch, and the subsequent `npm ci` in Docker succeeds

### Requirement: @tanstack/query-core top-level hoisting

The system SHALL include `@tanstack/query-core` as a top-level entry in `package-lock.json`, not only nested under `@tanstack/react-query`.

#### Scenario: query-core is resolvable at top level

- **Given** the committed `package-lock.json`
- **When** `npm ls @tanstack/query-core` is run with Node 24 / npm 11
- **Then** the output shows `@tanstack/query-core` at the top level of the dependency tree (not nested-only)

#### Scenario: peer dep resolution is satisfied

- **Given** `@tanstack/react-router-ssr-query` with its `@tanstack/query-core` peer dependency
- **When** `npm ci` resolves the peer dep
- **Then** it finds `@tanstack/query-core` at top level and does not attempt to install a conflicting version

### Requirement: CI lockfile auto-update uses Node 24

The system SHALL use Node 24 (npm 11) in the `build-and-test.yml` CI pipeline for all `npm` operations, replacing the previous Node 22 (npm 10).

#### Scenario: Auto-committed lockfile is Docker-compatible

- **Given** a PR with an out-of-sync lockfile (e.g., a new dependency was added)
- **When** CI runs `npm install` on Node 24 and auto-commits the updated lockfile
- **Then** the resulting `package-lock.json` passes `npm ci` in `node:24-alpine` Docker without error

### Requirement: Reliability of lockfile-pinned deploys

The system SHALL install identical dependency versions across sequential Docker builds and prevent lockfile drift from reaching production.

#### Scenario: Consecutive deploys produce identical installs

- **Given** the same `package-lock.json` committed to main
- **When** two sequential Docker builds run `npm ci` on different days
- **Then** both builds install identical package versions (lockfile is the single source of truth, no range resolution)

#### Scenario: Lockfile drift does not reach production

- **Given** a PR where `package.json` has a new range dependency that resolves differently on npm 10 vs npm 11
- **When** CI (Node 24 / npm 11) runs `npm install` and detects the drift
- **Then** CI auto-commits the npm-11-generated lockfile before the PR can merge, ensuring Docker `npm ci` will pass on deploy

### Requirement: Operability of lockfile drift detection in CI

The system SHALL surface lockfile incompatibilities on pull requests rather than failing silently until deployment.

#### Scenario: Build failure is visible before merge

- **Given** a PR branch with a lockfile that would fail `npm ci` in Docker
- **When** the `build-and-test.yml` pipeline runs
- **Then** the pipeline either auto-fixes and commits the lockfile, or fails with a clear error — the failure is surfaced on the PR, not silently at deploy time
