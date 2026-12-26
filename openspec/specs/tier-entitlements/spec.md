# tier-entitlements Specification

## Purpose

Define the `EntitlementTier` type, tier content limits, and pure capability helper functions in `src/lib/tier-entitlements.ts`, along with ad-eligibility delegation in `src/lib/ad-policy.ts`. These helpers serve as the shared entitlement contract between server enforcement and client UI affordances.

## Requirements

### Requirement: EntitlementTier type

The system SHALL export an `EntitlementTier` type from `src/lib/tier-entitlements.ts` that is `UserTier | 'anonymous'`.

#### Scenario: anonymous is a valid entitlement tier

- **Given** `EntitlementTier` is imported from `src/lib/tier-entitlements.ts`
- **When** the value `'anonymous'` is used as an `EntitlementTier`
- **Then** TypeScript accepts the value without error

#### Scenario: invalid tier string is rejected

- **Given** `EntitlementTier` is imported from `src/lib/tier-entitlements.ts`
- **When** the value `'super-admin'` is used as an `EntitlementTier`
- **Then** TypeScript rejects the value at compile time

### Requirement: TIER_LIMITS constant

The system SHALL export `TIER_LIMITS` keyed on `EntitlementTier` with `recipes` and `cookbooks` counts matching `docs/user-tier-feature-sets.md`.

#### Scenario: all tier limits match the feature matrix

- **Given** `TIER_LIMITS` is imported
- **When** each tier key is accessed
- **Then** `TIER_LIMITS['anonymous']` is `{ recipes: 0, cookbooks: 0 }`, `TIER_LIMITS['home-cook']` is `{ recipes: 10, cookbooks: 1 }`, `TIER_LIMITS['prep-cook']` is `{ recipes: 100, cookbooks: 10 }`, `TIER_LIMITS['sous-chef']` is `{ recipes: 500, cookbooks: 25 }`, `TIER_LIMITS['executive-chef']` is `{ recipes: 2500, cookbooks: 200 }`

### Requirement: getRecipeLimit helper

The system SHALL export `getRecipeLimit(tier: EntitlementTier): number` returning the recipe count for that tier.

#### Scenario: returns correct limit per tier

- **Given** `getRecipeLimit` is imported
- **When** called with each valid `EntitlementTier` value
- **Then** returns the same value as `TIER_LIMITS[tier].recipes`

### Requirement: getCookbookLimit helper

The system SHALL export `getCookbookLimit(tier: EntitlementTier): number` returning the cookbook count for that tier.

#### Scenario: returns correct limit per tier

- **Given** `getCookbookLimit` is imported
- **When** called with each valid `EntitlementTier` value
- **Then** returns the same value as `TIER_LIMITS[tier].cookbooks`

### Requirement: showUserAds helper

The system SHALL export `showUserAds(tier: EntitlementTier): boolean` returning `true` only for `anonymous` and `home-cook`.

#### Scenario: anonymous sees ads

- **Given** `showUserAds` is imported
- **When** called with `'anonymous'`
- **Then** returns `true`

#### Scenario: home-cook sees ads

- **Given** `showUserAds` is imported
- **When** called with `'home-cook'`
- **Then** returns `true`

#### Scenario: paid tiers do not see ads

- **Given** `showUserAds` is imported
- **When** called with `'prep-cook'`, `'sous-chef'`, or `'executive-chef'`
- **Then** returns `false` for each

### Requirement: canCreatePrivate helper

The system SHALL export `canCreatePrivate(tier: EntitlementTier): boolean` returning `true` for `sous-chef` and above.

#### Scenario: sous-chef can create private content

- **Given** `canCreatePrivate` is imported
- **When** called with `'sous-chef'`
- **Then** returns `true`

#### Scenario: executive-chef can create private content

- **Given** `canCreatePrivate` is imported
- **When** called with `'executive-chef'`
- **Then** returns `true`

#### Scenario: tiers below sous-chef cannot create private content

- **Given** `canCreatePrivate` is imported
- **When** called with `'anonymous'`, `'home-cook'`, or `'prep-cook'`
- **Then** returns `false` for each

### Requirement: canImport helper

The system SHALL export `canImport(tier: EntitlementTier): boolean` returning `true` for `executive-chef` only.

#### Scenario: executive-chef can import recipes

- **Given** `canImport` is imported
- **When** called with `'executive-chef'`
- **Then** returns `true`

#### Scenario: tiers below executive-chef cannot import

- **Given** `canImport` is imported
- **When** called with `'anonymous'`, `'home-cook'`, `'prep-cook'`, or `'sous-chef'`
- **Then** returns `false` for each

### Requirement: canUsePrivateRecipeNotes helper

The system SHALL export a `canUsePrivateRecipeNotes(tier: string | null | undefined): boolean`
function from `src/lib/tier-entitlements.ts` that returns `true` if and only if the tier is
`sous-chef` or `executive-chef`.

#### Scenario: Returns false for tiers below sous-chef

- **Given** a caller passes a tier string of `'anonymous'`, `'home-cook'`, or `'prep-cook'`
- **When** `canUsePrivateRecipeNotes(tier)` is called
- **Then** it returns `false`

#### Scenario: Returns true for sous-chef

- **Given** a caller passes `'sous-chef'`
- **When** `canUsePrivateRecipeNotes('sous-chef')` is called
- **Then** it returns `true`

#### Scenario: Returns true for executive-chef

- **Given** a caller passes `'executive-chef'`
- **When** `canUsePrivateRecipeNotes('executive-chef')` is called
- **Then** it returns `true`

#### Scenario: Returns false for null tier

- **Given** a caller passes `null` (e.g., unauthenticated user with no tier set)
- **When** `canUsePrivateRecipeNotes(null)` is called
- **Then** it returns `false`

#### Scenario: Returns false for undefined tier

- **Given** a caller passes `undefined`
- **When** `canUsePrivateRecipeNotes(undefined)` is called
- **Then** it returns `false`

### Requirement: ad-policy exports

The system SHALL export `isPageAdEligible` (renamed from `isAdEligible`) from `src/lib/ad-policy.ts` with identical behavior.

#### Scenario: isPageAdEligible replicates old isAdEligible behavior

- **Given** `isPageAdEligible` is imported from `src/lib/ad-policy.ts`
- **When** called with any previously-tested `(role, session)` combination
- **Then** returns the same boolean as the old `isAdEligible` did for the same inputs

#### Scenario: isPageAdEligible delegates tier check to showUserAds

- **Given** `isPageAdEligible` is called with a `public-content` page role
- **When** session has a `home-cook` user
- **Then** `showUserAds('home-cook')` is the mechanism that returns `true` for the tier gate

### Requirement: Reliability

The entitlement helper functions in `src/lib/tier-entitlements.ts` SHALL be pure, synchronous, deterministic functions with no side effects.

#### Scenario: pure functions, no side effects

- **Given** any helper in `tier-entitlements.ts` is called
- **When** called with a valid `EntitlementTier`
- **Then** returns a deterministic value with no I/O, no async, no mutation of external state

### Requirement: Operability

`src/lib/tier-entitlements.ts` SHALL include a file-header comment referencing `docs/user-tier-feature-sets.md` as the authoritative source of tier limit values.

#### Scenario: source of truth comment present

- **Given** `src/lib/tier-entitlements.ts` is read
- **When** reviewing the file header
- **Then** a comment references `docs/user-tier-feature-sets.md` as the authoritative source

### Requirement: Performance (canUsePrivateRecipeNotes)

`canUsePrivateRecipeNotes` SHALL complete synchronously in constant time with no I/O.

#### Scenario: Latency budget

- **Given** the function is called in a hot request path
- **When** `canUsePrivateRecipeNotes` is invoked
- **Then** it completes synchronously with no I/O and negligible CPU overhead (constant-time
  `TIER_RANK` Record lookup and a single numeric comparison via `hasAtLeastTier`)

### Requirement: Reliability (canUsePrivateRecipeNotes)

`canUsePrivateRecipeNotes` SHALL safely deny unrecognized tier strings by defaulting them to `home-cook` rank.

#### Scenario: Recovery behavior for unrecognised tier

- **Given** the function receives an unrecognised tier string (e.g., a future tier not yet in
  `TIER_RANK`)
- **When** `canUsePrivateRecipeNotes(unknownTier)` is called
- **Then** `hasAtLeastTier` defaults the unknown value to `home-cook` rank, so the function
  returns `false` (safe default — deny rather than grant)
