# path-resolution Specification

## Purpose

Define native Vite 8 `resolve.tsconfigPaths` path-alias resolution for `@/*` imports across Vite and Vitest, the plugin ordering test without `vite-tsconfig-paths`, and warning-free build/test output.

## Requirements

### Requirement: Native tsconfig path resolution

The system SHALL resolve `@/*` path aliases using Vite 8's native `resolve.tsconfigPaths` option without the `vite-tsconfig-paths` plugin.

#### Scenario: Dev server resolves @/ imports

- **Given** `vite.config.ts` has `resolve: { tsconfigPaths: true }` and no `vite-tsconfig-paths` plugin
- **When** the dev server starts and a route component using `@/` imports is loaded
- **Then** all imports resolve without errors and the page renders correctly

#### Scenario: Vitest resolves @/ imports in unit tests

- **Given** `vitest.config.ts` has `resolve: { tsconfigPaths: true }` and no `vite-tsconfig-paths` plugin
- **When** `npm run test` runs the full unit test suite
- **Then** all tests pass and no module-not-found errors occur for `@/` imports

#### Scenario: Playwright E2E resolves @/ imports through SSR

- **Given** the app is started via `npm run dev -- --mode test` (Playwright's webServer command)
- **When** Playwright runs E2E tests against `http://localhost:3000`
- **Then** all routes load correctly, confirming SSR resolves `@/` imports

### Requirement: Plugin order test accuracy

The system SHALL have a passing `vite.config.test.ts` that accurately reflects the actual plugin chain without referencing the removed plugin.

#### Scenario: Plugin order test passes after removal

- **Given** `vite-tsconfig-paths` has been removed from all configs
- **When** `npx vitest run vite.config.test.ts` runs
- **Then** the test passes with zero assertions referencing `vite-tsconfig-paths`

#### Scenario: Remaining plugin order is still enforced

- **Given** `vite.config.test.ts` retains assertions for `devtools → nitro → tailwindcss → tanstackStart → react`
- **When** the ordering test runs
- **Then** all remaining ordering assertions pass

### Requirement: Operability — clean warning output

Build, test, and E2E runs SHALL NOT emit `vite-tsconfig-paths` deprecation warnings in log output.

#### Scenario: No noise in CI logs

- **Given** the application uses Vite's native `resolve.tsconfigPaths`
- **When** CI runs build, test, and E2E steps
- **Then** no `vite-tsconfig-paths` deprecation warning appears in any log output
