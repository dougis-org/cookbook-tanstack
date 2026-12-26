# landing-page Specification

## Purpose

Defines the public marketing homepage `/` layout, including hero branding, primary and secondary CTAs, pricing teaser, application preview slot, verb-led feature cards, and adblock-safe markup.

## Requirements

### Requirement: Product Value Feature Links

The system SHALL render four distinct, verb-led cards representing key product workflows (Save, Organize, Import, Print) as active clickable links driving users to registration to maximize sign-up conversion.

#### Scenario: Verify features list structure and interactivity

- **Given** an anonymous visitor lands on the public homepage `/`
- **When** they scroll down to the "Features" section
- **Then** they SHALL see exactly four cards with verb titles: Save, Organize, Import, Print
- **And** each card SHALL use its custom brand-approved Lucide icon (Save, BookOpen, ArrowUpRight, Printer)
- **And** clicking any of the four cards SHALL navigate the user to `/auth/register`

### Requirement: Application Screenshot Slot

The system SHALL display an application preview container below the hero section featuring a custom `<image-slot id="landing-screenshot" placeholder="Add a screenshot of /recipes">` element.

#### Scenario: Verify presence of screenshot placeholder slot

- **Given** an anonymous visitor is on the public homepage `/`
- **When** they view the region directly below the hero section CTAs
- **Then** they SHALL see a premium card using a BookOpen icon with "Explore the Cooking Experience" title
- **And** it SHALL render an `<image-slot>` custom HTML tag with ID `landing-screenshot` and placeholder attribute `Add a screenshot of /recipes`

### Requirement: Pricing Teaser Indicator

The system SHALL render a pricing teaser line beneath the CTAs pointing to the subscription plans.

#### Scenario: Verify presence of plans teaser and link

- **Given** an anonymous visitor is on the public homepage `/`
- **When** they look below the main CTA buttons
- **Then** they SHALL see the text "Plans start at $2.99/mo."
- **And** a "View Plans" link next to it SHALL navigate to `/pricing`

### Requirement: Hero Copy and Brand Casing

The system SHALL render the brand name as "My CookBooks" using correct case-sensitive branding and appropriate typography settings (Fraunces 600, Soft 80, Wonk 1) and present an action-led sub-tagline.

#### Scenario: Verify hero brand casing and sub-tagline copy

- **Given** an anonymous visitor lands on the public homepage `/`
- **When** they view the hero banner
- **Then** they SHALL see the title "My CookBooks" utilizing the `brand-wordmark` styling
- **And** the sub-tagline SHALL read "Save every recipe. Build cookbooks. Cook from any device."

### Requirement: Landing Page CTA Target Paths

The system SHALL render primary and secondary call-to-action links in Title Case directing visitors to registration and public recipe browsing.

#### Scenario: Verify CTA text and redirection links

- **Given** an anonymous visitor is on the public homepage `/`
- **When** they click the primary CTA "Start Free — No Credit Card"
- **Then** they SHALL be navigated to `/auth/register`
- **When** they return to `/` and click the secondary CTA "Browse Public Recipes"
- **Then** they SHALL be navigated to `/recipes`

### Requirement: Landing page initial render performance

The system SHALL render above-the-fold content on the public landing page `/` without blocking on heavy client-side JavaScript computation.

#### Scenario: Latency budget on page load

- **Given** standard client network speed (3G/4G network throttling)
- **When** loading the public landing page `/`
- **Then** the page SHALL compile and render above-the-fold content within 300ms without blocking on heavy JavaScript computation

### Requirement: Security / Adblocker Suppression

The system SHALL avoid adblock-targeted class names, IDs, and custom attributes on the landing page screenshot slot, CTA blocks, and feature cards so promotional sections remain visible under standard adblockers.

#### Scenario: No classnames matching adblock lists

- **Given** a visitor with an active adblocker (e.g. uBlock Origin) loaded with standard filter rules
- **When** the page renders the screenshot slot or CTAs
- **Then** no element in the screenshot slot, CTA blocks, or features row SHALL have a class, ID, or custom attribute matching `.ad-*`, `.promo-*`, or `.sponsor-*` so that these areas render completely without hidden regions
