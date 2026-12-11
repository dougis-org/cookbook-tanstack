# Tests

Vitest, node environment, generator run into a temp dir (`os.tmpdir()`), cleaned in `afterAll`. Write these first.

## Generator output (spec: Icon files and dimensions)
- All six `icons/*.png` files exist; sharp metadata gives exact widths/heights.
- Root `apple-touch-icon.png` is byte-identical to `icons/apple-touch-icon.png`.

## Maskable (spec: Maskable icons are opaque and safe-zone safe)
- Alpha is 255 at all four corners of both maskable sizes; corner RGB equals `BRAND_BG`.
- Raw pixels outside the central 66% square all equal background.
- Mark exists: at least some pixels differ from background (guards blank render).

## Apple touch (spec: Apple touch icon has no transparency)
- `metadata().hasAlpha === false` and channels is 3.
- Padding: pixels in the outer 10% band equal background.

## Monochrome (spec: single-colour silhouette)
- Corner alpha 0; all pixels with alpha > 0 share one RGB value.

## Colour constants (spec: token colours)
- Parse the dark-theme block of `design-system/tokens/colors-and-type.css`; `--theme-bg` equals `BRAND_BG`, `--theme-accent` equals `BRAND_ACCENT` (case-insensitive).

## Determinism (spec: Reproducible generation)
- Run `generateIcons` into two temp dirs; every file's bytes equal.

## Legacy references (spec: Template icons)
- After manifest change lands: grep of `public/` and `src/` finds no `logo192`/`logo512` (verified manually in this change's follow-up).

## Manual
- maskable.app preview; DevTools Manifest panel; light and dark home-screen backgrounds.
