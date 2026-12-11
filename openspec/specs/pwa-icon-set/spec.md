# pwa-icon-set Specification

## Purpose

Defines the branded icon assets an installed My CookBooks PWA presents on home screens and launchers, and the guarantees that keep them consistent, accessible to every platform mask, and reproducible from the brand mark.

## Requirements

### Requirement: Icon files and dimensions
The repository SHALL contain PNG icons under `public/icons/` with exact pixel sizes: `icon-192.png` (192x192), `icon-512.png` (512x512), `icon-maskable-192.png` (192x192), `icon-maskable-512.png` (512x512), `apple-touch-icon.png` (180x180), and `icon-monochrome-512.png` (512x512).

#### Scenario: All icons present with exact dimensions
- **WHEN** the icon generator has been run
- **THEN** each listed file exists and its decoded width and height equal the listed size

### Requirement: Maskable icons are opaque and safe-zone safe
Maskable icons SHALL be fully opaque with a full-bleed brand background, and all artwork SHALL lie within the central safe zone (inner circle of 80% of the canvas, artwork within the inner ~66%).

#### Scenario: Corners are opaque
- **WHEN** a maskable icon is decoded
- **THEN** every corner pixel has alpha 255 and the background colour

#### Scenario: No artwork outside the safe zone
- **WHEN** a maskable icon is decoded
- **THEN** all pixels outside the central 66% square, and all pixels outside the central circle of 80% of the canvas diameter, match the background colour

#### Scenario: Not clipped by common masks
- **WHEN** the icon is previewed with circle, squircle and square masks
- **THEN** no part of the mark is clipped

### Requirement: Apple touch icon has no transparency
`apple-touch-icon.png` SHALL have no alpha channel, an opaque brand background, and about 10% padding around the mark. The same image SHALL be available at `/apple-touch-icon.png` and `/icons/apple-touch-icon.png`.

#### Scenario: No alpha channel
- **WHEN** the image metadata is read
- **THEN** it reports no alpha channel

#### Scenario: Root path serves default iOS lookup
- **WHEN** a client requests `/apple-touch-icon.png`
- **THEN** it receives the same bytes as `/icons/apple-touch-icon.png`

### Requirement: Monochrome icon is a single-colour silhouette
`icon-monochrome-512.png` SHALL contain the mark in one colour on a transparent background, within the safe zone, so Android 13+ can tint it.

#### Scenario: Single colour on transparency
- **WHEN** the monochrome icon is decoded
- **THEN** all non-transparent pixels share one RGB value and corners have alpha 0

### Requirement: Icons render the brand mark with token colours
Icons SHALL be rendered from `design-system/assets/logo-mark.svg`, using the dark-theme `--theme-bg` value for backgrounds and `--theme-accent` for the mark. Each colour SHALL be defined once as a named constant that matches `design-system/tokens/colors-and-type.css`.

#### Scenario: Constants match tokens
- **WHEN** the generator's colour constants are compared with the dark-theme tokens
- **THEN** background equals `--theme-bg` and mark colour equals `--theme-accent`

### Requirement: Reproducible, committed generation
`npm run icons:generate` SHALL regenerate every icon deterministically, so repeated runs produce byte-identical files. Generated PNGs SHALL be committed and the production build SHALL NOT depend on the generator.

#### Scenario: Repeat run is byte-stable
- **WHEN** the generator runs twice into separate directories
- **THEN** each file's bytes are identical between runs

#### Scenario: Build does not run the generator
- **WHEN** `npm run build` runs
- **THEN** it does not invoke the generator or require `sharp`

### Requirement: Template icons not referenced by new assets
The icon set SHALL NOT include or reference TanStack/React template imagery. Removal of `public/logo192.png` and `public/logo512.png` SHALL leave no dangling references.

#### Scenario: Legacy files removed safely
- **WHEN** `logo192.png` and `logo512.png` are deleted
- **THEN** no file in `public/` or `src/` references them
