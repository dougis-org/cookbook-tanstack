# Tasks

Process: follow `/opsx:apply` (test-first, pre-commit review, CI-equivalent validation before done).

## 1. Tooling setup

- [x] 1.1 Add `sharp` (exact pin) as devDependency and `"icons:generate": "node scripts/generate-pwa-icons.mjs"`; verify `npm ci` succeeds and `node -e "require('sharp')"` loads
- [x] 1.2 Visually confirm `public/logo192.png`/`logo512.png` are template art (record in PR description)

## 2. Generator (test-first)

- [x] 2.1 Write failing Vitest (node env) tests from `tests.md`; verify they fail for the right reason
- [x] 2.2 Implement `scripts/generate-pwa-icons.mjs` exporting `generateIcons(outDir)` with named colour constants and header comment on usage/regeneration; verify dimension and existence tests pass
- [x] 2.3 Implement maskable, apple (no alpha) and monochrome layouts; verify opacity, safe-zone and single-colour tests pass
- [x] 2.4 Verify determinism and token-parity tests pass

## 3. Generate and commit assets

- [x] 3.1 Run `npm run icons:generate`, commit `public/icons/*.png` and `public/apple-touch-icon.png`; verify second run leaves `git status` clean
- [x] 3.2 Verify `file public/icons/apple-touch-icon.png` shows no alpha; preview maskables in maskable.app (circle, squircle, square) and on light and dark backgrounds; note results in PR
- [x] 3.3 Confirm `npm run build` does not touch sharp or the script, and run `npm run test` plus lint/typecheck as CI does

## Workflow follow-up

- Remove `public/logo192.png` and `public/logo512.png` only after the manifest change no longer references them (grep `public/` and `src/` for `logo192|logo512` first); do this in the manifest PR or a follow-up.
- Manual: Chrome DevTools Application > Manifest shows icons without warnings once the manifest change lands.
- Archive the change after review requirements are satisfied.
