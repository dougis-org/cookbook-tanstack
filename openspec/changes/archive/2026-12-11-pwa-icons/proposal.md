# Proposal

## Why

The web manifest still points at TanStack template icons (`public/logo192.png` is the React atom logo). An installable PWA needs a branded icon set: `any` icons, Android `maskable` icons, an iOS `apple-touch-icon`, and ideally a monochrome icon for Android 13 themed icons. Generating them from the brand mark with a committed, reproducible script keeps them in sync with `design-system/assets/`. Part of epic #759; see issue #760.

## What Changes

- Add `scripts/generate-pwa-icons.mjs` and an `icons:generate` npm script. It renders `design-system/assets/logo-mark.svg` into `public/icons/`:
  - `icon-192.png`, `icon-512.png` (purpose `any`)
  - `icon-maskable-192.png`, `icon-maskable-512.png` (purpose `maskable`, opaque, art inside the safe zone)
  - `apple-touch-icon.png` (180x180, opaque, no alpha, ~10% padding)
  - `icon-monochrome-512.png` (single-colour silhouette for themed icons)
- Also emit `public/apple-touch-icon.png` (same bytes) so iOS's default `/apple-touch-icon.png` lookup works without a head link.
- Commit the generated PNGs; the build never runs the generator.
- Add `sharp` as an exact-pinned devDependency.
- Add a Vitest (node env) test running the generator into a temp dir.
- Existing favicons (`favicon.ico`, `favicon-32/192/512.png`, `favicon.svg`) are left untouched.
- Legacy `public/logo192.png` / `public/logo512.png` removal is NOT done here (see design: sequencing with the manifest change).

## Capabilities

### New Capabilities
- `pwa-icon-set`: the set of branded PWA icon assets, their sizes, masks, opacity guarantees, colour sourcing, and reproducible generation.

### Modified Capabilities
<!-- none -->

## Impact

- New: `scripts/generate-pwa-icons.mjs`, `public/icons/*.png`, `public/apple-touch-icon.png`, generator test (`scripts/__tests__/` or `src/` per vitest include config).
- `package.json` / lockfile: `sharp` devDependency, `icons:generate` script.
- Blocks sibling issues: manifest (consumes `/icons/*`) and head wiring (links `apple-touch-icon`). No runtime code changes.

## GitHub Issues

- Closes #760 (epic: #759)
