# home-page-experience Specification

## Purpose

Define how `/` serves anonymous visitors as a public landing page and how `/home` serves authenticated users as their workspace, including redirects, public browsing, and usage tile navigation.

## Requirements

### Requirement: Authenticated Home Route

The system SHALL provide `/home` as an authenticated route that combines user workflow shortcuts with global
discovery entry points.

#### Scenario: Authenticated user views home workspace

- **Given** a logged-in user with any valid tier
- **When** the user navigates to `/home`
- **Then** the page renders authenticated workflow shortcuts for adding or managing content
- **And** the page renders global discovery links or sections for public recipes, cookbooks, or categories

#### Scenario: Anonymous user is redirected away from home workspace

- **Given** no active session
- **When** the visitor navigates to `/home`
- **Then** the visitor is redirected to the login flow with an auth-required reason

### Requirement: Public Landing Route Redirect

The system SHALL redirect authenticated users from `/` to `/home`.

#### Scenario: Authenticated root navigation

- **Given** an active logged-in session
- **When** the user navigates to `/`
- **Then** the router redirects the user to `/home`

#### Scenario: Anonymous root navigation

- **Given** no active session
- **When** the visitor navigates to `/`
- **Then** the visitor remains on `/`
- **And** the visitor sees the public landing page

### Requirement: Public Landing Content

The system SHALL present `/` as an anonymous-focused product landing page that encourages browsing and sign-up
without exposing protected creation/import actions.

#### Scenario: Anonymous landing page avoids protected actions

- **Given** no active session
- **When** the visitor views `/`
- **Then** the page does not show a `Create Recipe`, `New Recipe`, or `Import Recipe` call to action
- **And** the page includes a path to browse public recipes or cookbooks

#### Scenario: Landing page avoids technology-stack positioning

- **Given** no active session
- **When** the visitor views `/`
- **Then** the visible user-facing page copy does not market the implementation technology stack

### Requirement: Public Browsing Access

The system SHALL continue allowing anonymous visitors to view and navigate public recipes, public cookbooks, and
discovery routes while withholding content-creation actions.

#### Scenario: Anonymous visitor can browse public content

- **Given** no active session
- **When** the visitor navigates from the landing page to public recipe, cookbook, or category browsing
- **Then** the visitor can view public browsing surfaces without being forced to log in

#### Scenario: Anonymous visitor cannot start protected creation workflow

- **Given** no active session
- **When** the visitor reaches a public browsing surface
- **Then** protected creation, import, or edit affordances are not shown

### Requirement: Authenticated Home Route Dashboard Affordances

The system SHALL keep Discovery links while also exposing direct full-tile link navigation for Recipes and Cookbooks usage cards on `/home`.

#### Scenario: Usage tiles navigate to collection routes

- **Given** an authenticated user is on `/home`
- **When** the user activates the Recipes usage tile
- **Then** the app navigates to `/recipes`
- **And** when the user activates the Cookbooks usage tile the app navigates to `/cookbooks`

#### Scenario: Discovery links remain alongside usage tile links

- **Given** an authenticated user is on `/home`
- **When** usage tiles are rendered as full-tile links
- **Then** Discovery links to `/recipes` and `/cookbooks` remain available and usable

#### Scenario: Tile destinations are fixed internal routes

- **Given** an authenticated user is on `/home`
- **When** the usage tiles are rendered
- **Then** their link targets are the fixed routes `/recipes` and `/cookbooks`, with no user-supplied destination values

#### Scenario: Usage tiles are loading

- **Given** an authenticated user is on `/home` and usage data is still loading
- **When** the loading skeleton is rendered
- **Then** it renders without navigation errors
- **And** the tile links replace it once the data loads

### Requirement: Performance

The `/home` route SHALL render its core navigation shortcuts without depending on heavyweight recommendation or analytics queries.

#### Scenario: Home route avoids unnecessary heavy data requirements

- **Given** an authenticated user navigates to `/home`
- **When** the page renders its initial view
- **Then** the route can render core navigation shortcuts without requiring heavyweight recommendation or
  analytics queries

### Requirement: Security

The system SHALL guard create, import, edit, and authenticated home routes against anonymous access.

#### Scenario: Protected workflows remain guarded

- **Given** an anonymous visitor
- **When** the visitor attempts to access protected create, import, edit, or authenticated home routes
- **Then** the visitor is redirected or denied by existing auth guard behavior

### Requirement: Reliability

The system SHALL keep the route contracts of `/` and `/home` when their sections or visual design change.

#### Scenario: Page redesign preserves route contracts

- **Given** future visual redesign work changes landing or home sections
- **When** the route behavior is validated
- **Then** `/` still serves anonymous landing behavior and authenticated redirect behavior
- **And** `/home` remains the authenticated user workspace route
