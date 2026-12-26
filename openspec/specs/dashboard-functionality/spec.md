# dashboard-functionality Specification

## Purpose

Defines the authenticated `/home` dashboard view, including personalized greeting, usage metrics, quick actions, recently saved recipes, and contextual upgrade nudges.

## Requirements

### Requirement: Authed Home Dashboard Conversion

The system SHALL render a personalized dashboard for authenticated users loading `/home` that displays their greeting, usage metrics, quick actions, and recent activity.

#### Scenario: Rendering the full dashboard with usage statistics and activity date

- **Given** a logged-in user with `7` recipes and `1` cookbook on a `home-cook` plan
- **When** the user loads their homepage `/home`
- **Then** the page displays the greeting `"Welcome back, {firstName}"` where `{firstName}` is derived from the user's name
- **And** the sub-greeting displays the formatted today's date (e.g. `"Sunday, May 24, 2026"`)
- **And** the usage card renders two horizontal blocks showing Recipes (`"7 of 10"`, progress bar at `70%`, plan caption `"Home Cook"`) and Cookbooks (`"1 of 1"`, progress bar at `100%`, plan caption `"Home Cook"`)
- **And** the third block for `"This Month"` displays the number of user recipes saved in the current month with no progress bar

#### Scenario: Displaying Quick Actions and restricting Import Recipe by tier

- **Given** a logged-in user on a `home-cook` tier
- **When** they view the Quick Actions section on `/home`
- **Then** the `"Create Recipe"` button is active and links to `/recipes/new`
- **And** the `"Import Recipe"` button is disabled, displays a lock icon and an `"Executive Chef"` tier badge, and prevents navigation to `/import` when clicked

#### Scenario: Recently Saved Recipes list and zero-state handling

- **Given** a logged-in user who has saved `3` recipes
- **When** they view the Recently Saved section on `/home`
- **Then** the section displays a grid containing `3` recipe preview cards fetched using `trpc.recipes.list` sorted by newest first
- **And** each card links to its respective recipe details page at `/recipes/$recipeId`
- **And** a `"View all"` link routes the user to `/recipes`

#### Scenario: Empty state for recently saved section

- **Given** a logged-in user who has saved `0` recipes
- **When** they load the homepage `/home`
- **Then** the Recently Saved section renders an empty state prompt reading `"No recipes saved yet"` and `"Create or import your first recipe to get started!"`

### Requirement: Smart Contextual Upgrade Nudges

The system SHALL evaluate a `home-cook` user's current counts and attempt timestamps to conditionally display an upgrade nudge banner at the bottom of the dashboard.

#### Scenario: Cookbook limit reached triggers upgrade nudge

- **Given** a logged-in `home-cook` user with `1` cookbook (equal to the plan limit of `1`)
- **When** the user loads `/home`
- **Then** the page displays an upgrade nudge banner at the bottom containing copy `"Ready to build a second cookbook? Upgrade to Prep Cook."` and a CTA button `"Upgrade — $2.99/mo"` linking to `/pricing`

#### Scenario: Recipe limit approaching triggers upgrade nudge

- **Given** a logged-in `home-cook` user with `8` recipes (80% of the plan limit of `10`)
- **When** the user loads `/home`
- **Then** the page displays an upgrade nudge banner at the bottom containing copy `"Running out of room? Upgrade to Prep Cook to save up to 100 recipes."` and a CTA button `"Upgrade — $2.99/mo"` linking to `/pricing`

#### Scenario: Recent paid action attempt triggers upgrade nudge

- **Given** a logged-in `home-cook` user who attempted a paid action `3` days ago (recorded as an ISO string under localStorage `last_paid_action_attempt`) and currently has `4` recipes and `0` cookbooks
- **When** the user loads `/home`
- **Then** the page displays an upgrade nudge banner at the bottom containing copy `"Unlock premium capabilities with Prep Cook."` and a CTA button `"Upgrade — $2.99/mo"` linking to `/pricing`

#### Scenario: No warning thresholds met hides upgrade nudge

- **Given** a logged-in `home-cook` user with `4` recipes and `0` cookbooks and no `last_paid_action_attempt` recorded in localStorage in the last 7 days
- **When** the user loads `/home`
- **Then** the upgrade nudge banner is not rendered

### Requirement: /home Route View Layout

The system SHALL render the `/home` route as a dynamic personalized dashboard while preserving its `"Welcome Home"` page title and `role="authenticated-home"` layout attribute.

#### Scenario: Dashboard route presentation

- **Given** an authenticated user loading `/home`
- **When** the page renders
- **Then** the page title remains `"Welcome Home"` and preserves its `role="authenticated-home"` attribute

### Requirement: Performance of dashboard loading

The system SHALL render skeleton loader cards matching the usage card and recently saved grid dimensions while dashboard queries are loading.

#### Scenario: Latency budget

- **Given** a logged-in user loading `/home`
- **When** data is requested from `trpc` routers
- **Then** skeleton loader cards matching the usage card and recently saved grid dimensions render immediately and resolve without layout thrashing once queries complete

### Requirement: Security of Import Recipe quick action

The system SHALL disable the Import Recipe quick action in the UI for users below the Executive Chef tier and reject direct import requests on the server with `PAYMENT_REQUIRED`.

#### Scenario: Access control

- **Given** a user below the Executive Chef tier
- **When** they interact with the "Import Recipe" quick action or invoke the import tRPC handler directly
- **Then** the UI locks navigation and disables interaction, and the tRPC handler rejects direct queries with a `PAYMENT_REQUIRED` error
