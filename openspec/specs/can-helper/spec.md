# can-helper Specification

## Purpose

Defines the generic `can()` tier-capability helper exported from `src/lib/tier-entitlements.ts` and its internal use by `useTierEntitlements`.

## Requirements

### Requirement: `can()` generic capability helper

The system SHALL export a `can(capability: keyof typeof CAPABILITY_TIERS, tier: string | null | undefined): boolean` function from `src/lib/tier-entitlements.ts`.

#### Scenario: Returns true when caller's tier meets or exceeds the required tier

- **Given** a capability `'createPrivate'` requires `'sous-chef'`
- **When** `can('createPrivate', 'sous-chef')` is called
- **Then** it returns `true`

#### Scenario: Returns true for tiers above the required tier

- **Given** a capability `'createPrivate'` requires `'sous-chef'`
- **When** `can('createPrivate', 'executive-chef')` is called
- **Then** it returns `true`

#### Scenario: Returns false when caller's tier is below the required tier

- **Given** a capability `'import'` requires `'executive-chef'`
- **When** `can('import', 'sous-chef')` is called
- **Then** it returns `false`

#### Scenario: Returns false for null tier

- **Given** a capability `'privateRecipeNotes'` requires `'sous-chef'`
- **When** `can('privateRecipeNotes', null)` is called
- **Then** it returns `false` (null resolves to `home-cook` rank)

#### Scenario: Returns false for undefined tier

- **Given** a capability `'privateRecipeNotes'` requires `'sous-chef'`
- **When** `can('privateRecipeNotes', undefined)` is called
- **Then** it returns `false`

#### Scenario: TypeScript rejects unknown capability names at compile time

- **Given** `CAPABILITY_TIERS` has keys `'createPrivate' | 'privateRecipeNotes' | 'import'`
- **When** a developer writes `can('nonExistent', 'sous-chef')`
- **Then** TypeScript produces a type error; the code does not compile

### Requirement: hook uses `can()` internally

The system SHALL have `src/hooks/useTierEntitlements.ts` call `can()` directly for boolean capability fields, rather than calling the named wrapper functions.

#### Scenario: Hook return shape is unchanged after internal update

- **Given** `useTierEntitlements` is rendered for a `'sous-chef'` session user
- **When** the hook resolves
- **Then** it returns `{ tier: 'sous-chef', canCreatePrivate: true, canUsePrivateRecipeNotes: true, canImport: false, recipeLimit: 500, cookbookLimit: 25 }` — identical to pre-refactor
