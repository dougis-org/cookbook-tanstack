## Purpose

Defines the My CookBooks web app manifest so browsers can identify, install and launch the app standalone with correct name, colors and icons, independent of the production origin.

## ADDED Requirements

This document details *changes* to requirements and is additive to the [`design.md`](../../design.md) document, not a replacement.

### Requirement: Manifest identity and display

The system SHALL serve `public/manifest.webmanifest` as valid JSON with `name` and `short_name` "My CookBooks", `description` "Your Personal Recipe Management System", `display` "standalone", `lang` "en", `dir` "ltr", and no reference to TanStack. `public/manifest.json` SHALL NOT exist.

#### Scenario: Valid branded manifest

- **Given** the repository at the change's merge commit
- **When** `public/manifest.webmanifest` is parsed
- **Then** parsing succeeds, `name`, `short_name`, `start_url`, `display` and `icons` are present, brand strings match exactly, and no value contains "TanStack"

#### Scenario: Template manifest removed

- **Given** the repository at the change's merge commit
- **When** `public/` is listed
- **Then** `manifest.json` is absent and no source file references it

### Requirement: Origin-relative URLs

The manifest SHALL use `id` "/", `scope` "/" and `start_url` "/?source=pwa", and every URL (including icon `src`) SHALL be origin-relative with no `http://` or `https://` value.

#### Scenario: No absolute URLs

- **Given** the parsed manifest
- **When** every string value is scanned
- **Then** none starts with `http://` or `https://`, and every icon `src` starts with `/`

#### Scenario: Start URL does not break routing

- **Given** the app running
- **When** `/?source=pwa` is requested
- **Then** it renders the same page as `/` with HTTP 200 (otherwise `start_url` is changed to `/`)

### Requirement: Theme colors

The manifest SHALL set `theme_color` and `background_color` to the default `dark` theme `--theme-bg` value `#0f172a`, and `docs/pwa.md` SHALL state that these mirror that token.

#### Scenario: Colors match the token

- **Given** `design-system/tokens/colors-and-type.css` and the manifest
- **When** the `dark` theme `--theme-bg` is compared with both manifest colors
- **Then** all three values are equal

### Requirement: Icon entries

The manifest SHALL declare icons `/icons/icon-192.png`, `/icons/icon-512.png` (purpose `any`) and `/icons/icon-maskable-192.png`, `/icons/icon-maskable-512.png` (purpose `maskable`), each present under `public/` and served with HTTP 200.

#### Scenario: Icons resolve on disk

- **Given** the parsed manifest
- **When** each icon `src` is resolved under `public/`
- **Then** every file exists, at least one 192x192 and one 512x512 icon exist, and at least one has purpose `maskable`

#### Scenario: Icons served

- **Given** the running app
- **When** each icon `src` is fetched
- **Then** the response status is 200

### Requirement: Manifest is served

The app SHALL return HTTP 200 for `/manifest.webmanifest` with a JSON body whose `name` matches the brand in the document title, and, once the serving-headers change lands, `Content-Type: application/manifest+json`.

#### Scenario: Fetch manifest

- **Given** the running app
- **When** `GET /manifest.webmanifest` is requested
- **Then** status is 200, body parses as JSON, and `name` equals the brand prefix of `document.title`

#### Scenario: Content type

- **Given** the serving-headers change (#765) is merged
- **When** `GET /manifest.webmanifest` is requested
- **Then** the content type is `application/manifest+json`

## Traceability

- Proposal (replace template, delete json) -> Manifest identity and display -> tasks 2, 3
- Proposal (origin-agnostic) / Decision 2, 3 -> Origin-relative URLs -> tasks 2, 5
- Proposal (hard-coded hex documented) / Decision 4 -> Theme colors -> tasks 2, 4
- Proposal (icons resolve) -> Icon entries -> tasks 2, 6
- Decision 5 -> Manifest is served -> task 6

## Non-Functional Acceptance Criteria

### Requirement: Reliability

#### Scenario: Drift guard

- **Given** a future change to the `dark` theme `--theme-bg`
- **When** the test suite runs
- **Then** the Theme colors scenario fails until the manifest is updated
