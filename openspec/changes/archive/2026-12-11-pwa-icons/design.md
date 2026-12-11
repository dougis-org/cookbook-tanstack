# Design

## Context

- Source art: `design-system/assets/logo-mark.svg` (64x64 viewBox, stroke-only, `currentColor`; content bbox ~x6-58, y5-56). `favicon.svg` already shows the brand pairing: `#0f172a` background, `#22d3ee` mark.
- Existing rasters (`favicon-*.png`, `favicon.ico`) are kept as-is. `public/logo192.png` is the React logo; `logo512.png` is a template leftover too (to confirm visually at apply time).
- `public/manifest.json` currently references `logo192.png`/`logo512.png`/`favicon.ico`.
- `sharp` appears only in `allowScripts` in `package.json`; it is not a direct dependency.

## Goals / Non-Goals

**Goals:** deterministic, committed icon set per `specs/pwa-icon-set/spec.md`; single source of colour constants.
**Non-Goals:** splash screens, per-theme icon variants, animated icons, regenerating favicons, editing the manifest or `<head>`.

## Decisions

1. **sharp over `@resvg/resvg-js`.** sharp is already allow-listed, is widely used, and renders SVG via librsvg. It is a devDependency used only by a manual script, so Fly/Docker build never needs it at runtime. Pin the exact version (PNG bytes can vary between libvips releases). Fallback if install is problematic in CI: resvg-js, same SVG composition. Alternative considered: ImageMagick/Inkscape, rejected as non-portable.
2. **Compose SVG in code, not new art.** Read `logo-mark.svg`, replace `currentColor` with the accent constant, and embed it in a wrapper SVG with a background rect and a computed `transform` (scale + translate) centring the mark's bbox. No invented artwork.
3. **Layouts** (fractions of canvas):
   - `any`: rounded-square background (same radius ratio as favicon.svg, 14/64) on transparent corners; mark ~76% wide.
   - `maskable`: full-bleed opaque square; mark bbox fits within 60% of canvas (under the 66% limit, with margin).
   - `apple-touch`: full-bleed opaque square, 10% padding each side (mark bbox 80%), flattened and `removeAlpha`, output without alpha channel.
   - `monochrome`: no background, mark in white, 60% bbox; transparent corners.
4. **Colour constants.** One block at the top of the script: `BRAND_BG = '#0f172a'` (dark `--theme-bg`) and `BRAND_ACCENT = '#22d3ee'` (dark `--theme-accent`), plus white for the monochrome mask. A unit test parses the token file's dark block and asserts equality, so token drift fails CI instead of silently diverging. Icons are theme-independent by design (per-theme variants out of scope).
5. **Determinism.** Fixed density/size per output, `compressionLevel: 9`, no ancillary metadata, no timestamps, single-threaded-independent output. Test compares two runs byte for byte. Cross-machine stability depends on the pinned sharp/libvips; PNGs are committed so CI never regenerates.
6. **Apple icon at root.** The script writes the same bytes to `public/icons/apple-touch-icon.png` and `public/apple-touch-icon.png`, so iOS's default lookup works even if the head link is absent. Cost: one extra 180x180 file.
7. **Favicons untouched.** Regenerating them would churn bytes with no benefit; the PR states this.
8. **Script API for testability.** The script exports `generateIcons(outDir)` and runs it only when executed directly (default `public/`), so Vitest can target a temp dir. Test lives where Vitest's `include` picks up `.test.ts`, node environment.
9. **Legacy icon removal sequencing.** Deleting `logo192.png`/`logo512.png` while `manifest.json` still references them would leave dangling references. This change does not edit the manifest (sibling scope), so deletion is a gated follow-up: done in the manifest change, or here after it merges.

## Dependencies on sibling issues

- **Manifest issue (`pwa-manifest`)**: consumes `/icons/icon-192.png`, `icon-512.png` (`any`), `icon-maskable-*.png` (`maskable`), and optionally `icon-monochrome-512.png` (`monochrome`). It must land after this change, and is the right place to drop the `logo*.png` references. Separate `any` and `maskable` entries are required (not combined purposes).
- **Head issue (`pwa-head`)**: adds `<link rel="apple-touch-icon" href="/icons/apple-touch-icon.png">`. Needs this change merged first.
- **Docs issue**: documents `npm run icons:generate`; this change only adds a script header comment.
- No dependency on the service-worker issue.

## Risks / Trade-offs

- sharp native binary fails in CI/Fly → devDependency only, build never imports it; fallback to resvg-js.
- Byte differences across sharp versions → exact pin; committed PNGs are the source of truth; test checks run-to-run, not vs committed bytes.
- Mark is stroke-only; at 60% in maskable it may look thin at 192px → review visually at apply time, tune scale, not art.
- Monochrome may not reduce cleanly → strokes only, so expected fine; if review disagrees, drop the file and the spec scenario (it is optional per issue).
- Hard-coded hex despite "no hard-coded colours" rule → single named constants plus token-parity test.
