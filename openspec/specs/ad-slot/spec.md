# ad-slot Specification

## Purpose

Defines ad slot eligibility for authenticated page roles, the `right-rail` AdSense slot position, adblock-safe `SponsorSlot` class naming, and the `VITE_ADSENSE_ENABLED` feature flag toggle.

## Requirements

### Requirement: `AD_ENABLED_ROLES` coverage for authenticated pages

The system SHALL render ad slots on authenticated pages for users eligible under `showUserAds(tier)`.

#### Scenario: Home Cook user on `/home` sees ad slot

- **Given** a user is authenticated with `home-cook` tier
- **When** the user navigates to `/home`
- **Then** `isPageAdEligible('authenticated-home', session)` returns `true`

#### Scenario: Home Cook user on authenticated-task page sees ad slot

- **Given** a user is authenticated with `home-cook` tier
- **When** `isPageAdEligible('authenticated-task', session)` is evaluated
- **Then** `isPageAdEligible('authenticated-task', session)` returns `true`

#### Scenario: Prep Cook user on `/home` sees no ad slot

- **Given** a user is authenticated with `prep-cook` tier
- **When** the user navigates to `/home`
- **Then** `isPageAdEligible('authenticated-home', session)` returns `false`

#### Scenario: Admin user on any authenticated page sees no ad slot

- **Given** a user is authenticated with `isAdmin: true`
- **When** the user navigates to any authenticated page
- **Then** `isPageAdEligible` returns `false` for that user

#### Scenario: Anonymous user on `/recipes` sees ad slot

- **Given** no session exists (`session === null`)
- **When** `isPageAdEligible('public-content', null)` is called
- **Then** it returns `true` (anonymous users see ads)

### Requirement: `right-rail` slot position

The system SHALL support a `right-rail` `GoogleAdSenseSlotPosition` for sticky sidebar ad placement.

#### Scenario: Right rail slot ID validation

- **Given** `VITE_GOOGLE_ADSENSE_RIGHT_RAIL_SLOT_ID` is set to a non-numeric string
- **When** `getGoogleAdSenseSlotId('right-rail')` is called
- **Then** it returns `null` (rejected as invalid)

#### Scenario: Right rail slot ID valid

- **Given** `VITE_GOOGLE_ADSENSE_RIGHT_RAIL_SLOT_ID` is set to `"1234567890"`
- **When** `getGoogleAdSenseSlotId('right-rail')` is called
- **Then** it returns `"1234567890"`

### Requirement: Adblock-safe class naming in SponsorSlot

The system SHALL use only adblock-safe `.up-*` class names in `SponsorSlot` markup and SHALL NOT emit blocked ad class families.

#### Scenario: No blocked class families in ad slot markup

- **Given** `SponsorSlot` renders on a home-cook user's page
- **When** the page HTML is inspected for class names
- **Then** no class matches patterns: `.ad-*`, `.sponsor-*`, `.sponsored-*`, `.promo-*`, `.banner-*`, `.adv-*`, `.adsbygoogle`
- **And** all ad container classes use only the `.up-*` prefix family

### Requirement: AdSense feature flag toggle for ad slot rendering

The system SHALL default `VITE_ADSENSE_ENABLED` to off so `SponsorSlot` renders by default, and SHALL render Google AdSense `<ins>` elements when `VITE_ADSENSE_ENABLED` is `"true"` in production with a valid slot ID.

#### Scenario: `VITE_ADSENSE_ENABLED` defaults to off

- **Given** `VITE_ADSENSE_ENABLED` is unset in the deployment environment
- **When** `AdSlot` renders for an eligible user on an authenticated page
- **Then** `SponsorSlot` (static upgrade card) renders, not a real AdSense `<ins>`

#### Scenario: `VITE_ADSENSE_ENABLED=true` enables real ads

- **Given** `VITE_ADSENSE_ENABLED` is set to `"true"` in the deployment environment
- **When** `AdSlot` renders for an eligible user
- **Then** a real Google AdSense `<ins>` element renders with `data-ad-slot` pointing to the validated slot ID
