# pricing-page-display Specification

## Purpose

Define the pricing page's visual and interactive presentation: billing frequency toggle, Prep Cook highlight, ad status labels, Executive Chef import boundary, context-aware per-card CTAs, reassurance trust row, FAQ accordion, and accessibility/maintainability guarantees.

## Requirements

### Requirement: Ad Status Display

The system SHALL display the ad impact for each tier on the pricing page.

#### Scenario: Home Cook tier shows "Ad Supported"

- **Given** a tier card for Home Cook
- **When** the card is rendered
- **Then** the ad status row displays "Ad Supported" using `showUserAds('home-cook') === true`

#### Scenario: Paid tiers show "No Ads"

- **Given** a tier card for any of: Prep Cook, Sous Chef, Executive Chef
- **When** the card is rendered
- **Then** the ad status row displays "No Ads" using `showUserAds(tier) === false`

#### Scenario: Ad status uses text labels (not icons)

- **Given** any tier card
- **When** the ad status is rendered
- **Then** it displays as plain text ("Ad Supported" or "No Ads"), not an icon or symbol

### Requirement: Import Entitlement Boundary

The system SHALL restrict recipe import functionality to Executive Chef tier only.

#### Scenario: Sous Chef user attempts import

- **Given** a user authenticated with Sous Chef tier
- **When** the user calls `canImport(session.user.tier)`
- **Then** the function returns `false`

#### Scenario: Executive Chef user attempts import

- **Given** a user authenticated with Executive Chef tier
- **When** the user calls `canImport(session.user.tier)`
- **Then** the function returns `true`

#### Scenario: Sous Chef tier description updated

- **Given** the `TIER_DESCRIPTIONS` constant in `src/lib/tier-entitlements.ts`
- **When** `TIER_DESCRIPTIONS['sous-chef']` is accessed
- **Then** it does not contain the phrase "import tools" or any reference to import capability

#### Scenario: Feature matrix documentation updated

- **Given** the document at `docs/user-tier-feature-sets.md`
- **When** the Import Policy section is read
- **Then** it states "Recipe import is available only to Executive Chef users" (not Sous Chef)

### Requirement: Billing Frequency Toggle

The system SHALL render an interactive Annual/Monthly toggle at the top of the pricing page, defaulting to Annual billing and showing a "Save 2 months" discount tag.

#### Scenario: Annual Billing Selected by Default

- **Given** an anonymous or authenticated user lands on `/pricing`
- **When** the page renders
- **Then** the billing toggle is in the "Annual" active state, the "Save 2 months" badge is visible, and the paid cards display the annual-equivalent monthly rate (e.g. `$2.33/mo` for Prep Cook) alongside the `"Billed annually · $27.99/yr"` caption.

#### Scenario: User Swaps to Monthly Billing

- **Given** the user is viewing `/pricing` in default Annual mode
- **When** the user clicks the "Monthly" option on the billing toggle
- **Then** the toggle updates its active state, the "Save 2 months" badge is hidden, and all paid cards instantly update their price labels to show the monthly rate directly (e.g. `$2.99/mo` for Prep Cook) with no annual caption underneath.

### Requirement: Cheapest Paid Tier Visual Highlight

The system SHALL visually emphasize the Prep Cook plan as the "Most popular" recommended plan.

#### Scenario: Prep Cook Visual Layout

- **Given** the pricing page renders
- **When** the user views the Prep Cook tier card
- **Then** the card displays a `"Most popular"` text badge at its top-center edge, renders with a distinct accent border and accent-colored ring, and features a solid accent-filled CTA button.

### Requirement: Reassurance Trust Row

The system SHALL display a 3-column reassurance row of trust and safety indicators below the pricing card grid.

#### Scenario: Reassurance Row Rendering

- **Given** the user scrolls below the tier card grid
- **When** the reassurance section renders
- **Then** 3 distinct columns are visible containing Lucide icons and headings: "Cancel anytime" (with `RefreshCw`), "30-day guarantee" (with `ShieldCheck`), and "Export anytime" (with `Download`).

### Requirement: FAQ Accordion

The system SHALL display a collapsible FAQ section containing pre-sales information, with the first question open by default.

#### Scenario: FAQ Default State and Interaction

- **Given** the FAQ section renders on page mount
- **When** the page finishes loading
- **Then** the first accordion item ("Can I cancel my subscription at any time?") is expanded and its answer text is fully visible, while all other answers are collapsed.
- **When** the user clicks on a collapsed FAQ item's header
- **Then** that item expands (revealing its answer), and the previously expanded item collapses automatically.

### Requirement: Context-aware Tier Card CTAs

The system SHALL render interactive, context-aware CTAs inside each tier card to replace the legacy global registration button.

#### Scenario: CTA Action for Non-Active Tier Card

- **Given** a user is logged in with active tier `home-cook`
- **When** the user views the other tier cards (Prep Cook, Sous Chef, Executive Chef)
- **Then** each card renders an active Link button pointing to `/change-tier` with text `"Upgrade"` or `"Get Started"`.

#### Scenario: CTA Action for Active Tier Card

- **Given** a user is logged in with active tier `prep-cook`
- **When** the user views the Prep Cook tier card
- **Then** the card renders a disabled button containing the text `"Current plan"`.

### Requirement: Performance of billing frequency toggle

Switching between Annual and Monthly billing frequencies SHALL update displayed prices synchronously on the client with no network requests.

#### Scenario: Instant State Repaint Latency

- **Given** the user is viewing the pricing page
- **When** the user clicks the billing toggle to swap frequencies
- **Then** the price text and descriptions update instantly (under 50ms) with zero layout thrashing and zero network requests made.

### Requirement: Maintainability of tier pricing data

Tier pricing displayed on `/pricing` SHALL be sourced from `TIER_PRICING` in `src/lib/tier-entitlements.ts` as a single source of truth.

#### Scenario: Pricing update path is clear

- **Given** pricing needs to change in the future
- **When** a developer updates `TIER_PRICING` in `src/lib/tier-entitlements.ts`
- **Then** the pricing page automatically reflects the new values (single source of truth)

### Requirement: Accessibility and operability of pricing page controls

The billing frequency toggle and pricing page sections SHALL provide accessible labels, keyboard navigation, and WCAG AA contrast across themes.

#### Scenario: Access Control & Keyboard Navigation

- **Given** a screen reader user navigates the page
- **When** interacting with the billing toggle
- **Then** all toggle options must have descriptive labels and support standard keyboard tab-selection.
- **When** viewing different themes
- **Then** all visual text elements on cards, reassurance columns, and the FAQ section must maintain a contrast ratio that conforms to WCAG AA guidelines.
