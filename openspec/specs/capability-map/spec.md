# capability-map Specification

## Purpose

Defines the `CAPABILITY_TIERS` mapping constant in `src/lib/tier-entitlements.ts` and requires named boolean capability wrappers to delegate to `can()`.

## Requirements

### Requirement: `CAPABILITY_TIERS` constant

The system SHALL export a `CAPABILITY_TIERS` constant from `src/lib/tier-entitlements.ts` that maps every boolean tier-gated capability name to its minimum required `UserTier`.

#### Scenario: Map contains all three current capabilities with correct tiers

- **Given** the module `src/lib/tier-entitlements.ts` is imported
- **When** `CAPABILITY_TIERS` is read
- **Then** it equals `{ createPrivate: 'sous-chef', privateRecipeNotes: 'sous-chef', import: 'executive-chef' }` (deep equality)

#### Scenario: Map values are valid UserTier strings

- **Given** the `UserTier` union type is `'home-cook' | 'prep-cook' | 'sous-chef' | 'executive-chef'`
- **When** TypeScript compiles the module
- **Then** compilation succeeds without errors (values satisfy `Record<string, UserTier>`)

#### Scenario: Adding a new capability requires only one line

- **Given** a developer wants to gate a new feature `bulkExport` at `'executive-chef'`
- **When** they add `bulkExport: 'executive-chef'` to `CAPABILITY_TIERS`
- **Then** `can('bulkExport', tier)` works correctly with no other changes required

### Requirement: named wrapper exports delegate to `can()`

The system SHALL retain `canCreatePrivate`, `canUsePrivateRecipeNotes`, and `canImport` as exported functions, and each SHALL delegate to `can()` rather than calling `hasAtLeastTier` directly.

#### Scenario: Wrappers produce identical results to before the refactor

- **Given** a caller invokes `canCreatePrivate(tier)` for any tier value including `null` and `undefined`
- **When** the function executes
- **Then** it returns the same boolean as it did before the refactor
