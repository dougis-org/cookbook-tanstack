## Context

- Files touched: `public/manifest.webmanifest` (new), `public/manifest.json` (deleted), `docs/pwa.md`, tests. Theme token source: `design-system/tokens/colors-and-type.css` (`--theme-bg` of `dark`). Document title brand lives in `src/routes/__root.tsx` (`My CookBooks - Recipe Management`).
- Sibling dependencies (explicit):
  - #760 icons: must provide `public/icons/icon-192.png`, `icon-512.png`, `icon-maskable-192.png`, `icon-maskable-512.png`. This change is blocked on it for the file-existence test.
  - #762 head wiring: adds `<link rel="manifest" href="/manifest.webmanifest">`; this change does not touch `__root.tsx`.
  - #765 serving headers: owns `Content-Type: application/manifest+json`; this change only asserts it once #765 is merged.
  - #764 service worker: needed for DevTools installability "OK"; not verifiable in this PR alone.
  - #767 owns the full `docs/pwa.md`; this change seeds the file with a manifest section only.

## Goals / Non-Goals

- Goals: static, origin-agnostic, valid manifest; machine-checked invariants.
- Non-goals: see proposal.

## Decisions

### Decision 1: Hand-written static `public/manifest.webmanifest`

- Chosen: static JSON in `public/` exactly as specified in #761. Alternatives: generated at build, or a server route per user. Rejected: no dynamic data needed (epic decision: no vite-plugin-pwa).
- Proposal element: new manifest file, delete template.
- Requirements/testability: valid JSON, required fields, no "TanStack". Spec: "Manifest identity and display".

### Decision 2: Origin-relative URLs only

- Chosen: `id: "/"`, `start_url: "/?source=pwa"`, `scope: "/"`, icon `src` starting with `/`. Rationale: survives domain migration. Non-functional: no `http(s)://` string anywhere.
- Proposal element: constraints. Spec: "Origin-relative URLs".

### Decision 3: Keep `?source=pwa`, with defined fallback

- Chosen: keep; verify the index route ignores unknown search params (TanStack Router does not reject unknown search by default), no canonical/caching impact. Fallback to `/` if verification fails (spec changes accordingly). Spec: "Start URL".

### Decision 4: Hard-coded colors mirrored from the token, guarded by a test

- Chosen: `#0f172a` for both colors; a Vitest case reads the `dark` theme `--theme-bg` from the tokens CSS and asserts equality, so drift fails CI. Documented in `docs/pwa.md`. Spec: "Theme colors".

### Decision 5: Test layers

- Vitest (`src/lib/__tests__/pwa-manifest.test.ts`) reads the file from disk: fields, icon existence, 192/512/maskable coverage, no absolute URLs. Playwright (`src/e2e/pwa-manifest.spec.ts`) fetches `/manifest.webmanifest`: status 200, JSON parse, name parity with title brand; content-type assertion included once #765 is merged (otherwise `test.fixme` referencing #765, removed by whichever PR lands second).

## Risks / Trade-offs

- See proposal. Trade-off: a static manifest cannot vary per theme; runtime theme-color is #763.

## Rollback / Mitigation

- Trigger: install or launch regression. Steps: revert the PR (restores `manifest.json`, harmless because it is unlinked). No data migration. Verify: app loads, no references to the manifest path 404.

## Operational Blocking Policy

- If CI checks (including quality gates and coverage) fail: fix in code, never waive or lower; re-run locally then push.
- If security checks fail: fix the finding; do not waive without explicit user agreement.
- If required reviews are blocked/stale: re-request review; escalate to the user after one working day.
- Escalation path and timeout: after two fix iterations, escalate to the user.

## Open Questions

- Playwright content-type assertion gating on #765 ordering (see proposal).
