## GitHub Issues

#767 (epic: #759; closing issue of phase 1)

## Why

- Problem statement: Phase 1 PWA issues (#760-#766) ship icons, manifest, head/meta, theme-color, service worker, headers and an install entry point, each with its own narrow tests. Nothing consolidates them into one stable regression suite, documents the architecture and the kill switch, or records real-device verification.
- Why now / impact: This is the closing issue for phase 1. Without it, installability can silently regress, the next contributor has no extension guide, and the epic's definition of done (Lighthouse pass, device checks, docs) cannot be signed off.
- Current vs desired behavior: Today there is no `src/e2e/pwa.spec.ts`, no `docs/pwa.md`, no Lighthouse check, and `playwright.config.ts` does not set `serviceWorkers`, so Playwright's default (allow) would let the SW from #764 intercept every spec. Desired: one PWA e2e spec runs with the SW enabled, every other spec runs with it blocked, docs exist and are linked, and a manual checklist is completed.
- Constraints, assumptions, edge cases:
  - Depends on all phase 1 issues (#760-#766) being merged; the spec and docs reference their real file names and may need path adjustments at apply time.
  - The SW only registers in a production build; e2e in CI already uses the Nitro production server, locally `npm run dev` does not register it, so the PWA spec must be runnable against a production build locally.
  - Manual device checks (Android, iOS, desktop) cannot be automated; results are recorded in the PR or issue and device limitations noted.
  - Assumption: the final names from siblings are `public/manifest.webmanifest` (or equivalent), `public/sw.js`, `public/offline.html`, `npm run icons:generate`, a registration module and a theme-color map, as listed in the issue.

## Scope

### In Scope

- `src/e2e/pwa.spec.ts` (Playwright, Chromium): manifest link present and fetchable; required fields; icons resolve; apple-touch-icon; theme-color; SW registers and activates in production build; offline navigation shows fallback; Cache Storage holds only shell assets.
- Playwright config: `serviceWorkers: 'block'` for the general suite, enabled only for the PWA spec.
- Confirm existing suites (`fouc-prevention`, `hydration-marker`, `header-sidebar`, `dark-theme`) pass with the SW shipped.
- Optional, non-blocking Lighthouse installability script/CI job, following `docs/standards/ci-cd.md`.
- `docs/pwa.md` (architecture and decisions, file map, icon regeneration, manifest-vs-token color mirroring, SW cache version bump, kill switch, header requirements, extension guide), linked briefly from `README.md` and the `CLAUDE.md` Architecture section.
- Manual verification checklist (Android Chrome, iOS Safari, desktop Chrome/Edge, four themes standalone, auth flow, ads/tier surfaces/print, Lighthouse on production) with recorded results.
- Kill-switch procedure tested once in a preview environment.
- `.verity` reflection after completion naming key files.

### Out of Scope (non-goals)

- Performance budgeting, store listings (TWA/Play Store), push infrastructure.
- Changes to the manifest, SW, icons or headers themselves (owned by sibling issues); defects found here are filed against those issues.
- Application code changes beyond test config and an npm script.

## What Changes

- Add `src/e2e/pwa.spec.ts` and a small helper if needed under `src/e2e/helpers/`.
- Edit `playwright.config.ts` to block service workers by default and enable them for the PWA spec only.
- Add an optional Lighthouse script (`package.json`) and, if added to Actions, a non-blocking job in `.github/workflows/build-and-test.yml`.
- Add `docs/pwa.md`; edit `README.md`, `CLAUDE.md`, `docs/README.md` with links.
- Add the manual checklist and kill-switch test record (in `docs/pwa.md` template plus results in the PR/issue).

### Capabilities

#### New Capabilities

- `pwa-e2e-verification`: automated PWA regression suite, Playwright SW isolation, optional Lighthouse installability check, manual device verification and kill-switch test.
- `pwa-documentation`: `docs/pwa.md` content requirements and README/CLAUDE.md links.

#### Modified Capabilities

- None.

## Risks

- Risk: SW enabled in the general suite causes cross-test flakiness / stale caches. Impact: flaky CI. Mitigation: `serviceWorkers: 'block'` default plus an explicit PWA-only override; verify the four named suites.
- Risk: Offline assertions are flaky in Playwright. Impact: false failures. Mitigation: wait on SW `ready`/activation, use `context.setOffline(true)`, web-first assertions.
- Risk: Lighthouse variance on CI runners. Impact: blocked PRs. Mitigation: non-blocking (`continue-on-error`) at first.
- Risk: Sibling paths/names drift. Impact: spec breakage. Mitigation: read real files at apply, centralize constants in the spec.
- Risk: Device checks unavailable (e.g. no iOS device). Impact: gap in verification. Mitigation: record the limitation explicitly in the checklist notes.

## Open Questions

- Should the Lighthouse job run on PRs or only against the deployed production URL post-deploy? Default: local script plus optional non-blocking PR job (needed from: owner, blocker for apply: no).
- Is the kill-switch preview environment a Fly preview app or a local production build? (needed from: owner, blocker for apply: no; default: whichever `docs/standards/ci-cd.md` / `fly-deployment` supports.)

## Change Control

If scope changes after approval, update `proposal.md`, `design.md`, `specs/**/*.md`, and `tasks.md` before implementation starts.
