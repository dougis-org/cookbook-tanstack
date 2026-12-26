# dependency-upgrade-compat Specification

## Purpose

Defines version-pinning, alignment, determinism, and vulnerability constraints for core TanStack and tRPC dependencies in `package.json` and `package-lock.json`.

## Requirements

### Requirement: TanStack package version alignment

The system SHALL pin all `@tanstack/react-router`, `@tanstack/react-start`, `@tanstack/react-router-ssr-query`, `@tanstack/react-router-devtools`, and `@tanstack/router-plugin` packages to a consistent, mutually-compatible minor version.

#### Scenario: No peer dependency warnings on install

- **Given** the updated `package.json` with aligned TanStack versions
- **When** `npm install` is run on Node 24
- **Then** the output contains zero peer dependency warnings for `@tanstack/*` packages

#### Scenario: TanStack packages resolve from a single version

- **Given** the regenerated `package-lock.json`
- **When** `npm ls @tanstack/react-router` is run
- **Then** a single version of `@tanstack/react-router` is listed (no deduplication failures or version conflicts)

### Requirement: tRPC exact version pinning

The system SHALL pin `@trpc/client`, `@trpc/server`, and `@trpc/tanstack-react-query` to exact versions in `package.json` (no `^` range prefix).

#### Scenario: tRPC packages are exact-pinned in package.json

- **Given** the updated `package.json`
- **When** `grep '@trpc' package.json` is run
- **Then** all `@trpc/*` entries show an exact version string (e.g., `"11.17.0"`) with no leading `^` or `~`

#### Scenario: npm install does not advance tRPC versions

- **Given** exact-pinned tRPC versions in `package.json`
- **When** `npm install` is run after a new tRPC release is published
- **Then** the lockfile retains the pinned exact version; no auto-upgrade occurs

### Requirement: Reliability of deterministic builds

The system SHALL produce deterministic production build outputs across repeated builds with the aligned dependency versions.

#### Scenario: Build output is deterministic after upgrade

- **Given** the aligned dependency versions in `package.json` and regenerated `package-lock.json`
- **When** `npm run build` is run twice in sequence
- **Then** both builds succeed and produce identical `.output/` artifacts (no non-determinism introduced by the version changes)

### Requirement: Security of dependency upgrades

The system SHALL NOT introduce new high or critical severity vulnerabilities when upgrading dependencies.

#### Scenario: No new high/critical vulnerabilities introduced

- **Given** the upgraded dependency versions
- **When** `npm audit` is run after `npm install`
- **Then** no new high or critical severity vulnerabilities are reported that were not present before the upgrade
