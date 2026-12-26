# documentation Specification

## Purpose

Defines the tier-enforcement architecture documentation in `docs/user-tier-feature-sets.md` and inline enforcement contract comments in the tier-entitlements and tRPC helper modules.

## Requirements

### Requirement: docs/user-tier-feature-sets.md contains an Implementation section

The `docs/user-tier-feature-sets.md` document SHALL contain an "Implementation" section with a table mapping each tier enforcement area to the file that implements it.

#### Scenario: Implementation section is present and accurate

- **Given** `docs/user-tier-feature-sets.md` is opened
- **When** a developer scans for implementation references
- **Then** an "Implementation" section exists with a table mapping tier limits (`src/lib/tier-entitlements.ts`), client hook (`src/hooks/useTierEntitlements.ts`), recipe enforcement (`src/server/trpc/routers/recipes.ts`), cookbook enforcement (`src/server/trpc/routers/cookbooks.ts`), visibility filter (`src/server/trpc/routers/_helpers.ts`), reconciliation (`src/lib/reconcile-user-content.ts`), admin tier change (`src/server/trpc/routers/admin.ts`), and tier-wall UI (`src/components/ui/TierWall.tsx`)
- **And** each listed file path resolves to an existing file

### Requirement: src/lib/tier-entitlements.ts contains an enforcement contract comment

The `src/lib/tier-entitlements.ts` file SHALL contain a block comment explaining the three-layer enforcement contract: server routers, client hook (UI only), and reconciliation module.

#### Scenario: Enforcement contract comment is present

- **Given** `src/lib/tier-entitlements.ts` is opened
- **When** a developer reads the file header
- **Then** a comment exists describing that server enforcement lives in tRPC routers and this module, `useTierEntitlements()` is for UI affordances only, and `reconcile-user-content.ts` applies limits retroactively on downgrade

### Requirement: src/server/trpc/routers/_helpers.ts documents race tolerance

The `enforceContentLimit` function in `src/server/trpc/routers/_helpers.ts` SHALL include a comment stating that a +1 over-limit race is an accepted tolerance and no locking is needed.

#### Scenario: Race tolerance comment is present

- **Given** `src/server/trpc/routers/_helpers.ts` is opened
- **When** a developer reads `enforceContentLimit`
- **Then** an inline comment notes that the count-then-create pattern intentionally allows a +1 race window

### Requirement: Operability of Implementation table file paths

Every file path listed in the Implementation table of `docs/user-tier-feature-sets.md` SHALL resolve to an existing file in the repository.

#### Scenario: All file paths in the Implementation table are valid

- **Given** the Implementation table in `docs/user-tier-feature-sets.md`
- **When** each listed file path is checked from the repository root
- **Then** every listed file exists at the stated path
