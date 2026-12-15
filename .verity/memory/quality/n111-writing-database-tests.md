---
schema: 1
id: n111-writing-database-tests
kind: quality
title: "Writing database tests"
domains: []
file_globs: []
confidence: 0.6
status: active
source: extractor
created_by: seed
created_at: 2026-12-11T00:24:21.612942+00:00
updated_at: 2026-12-11T00:24:21.612942+00:00
related: []
supersedes: []
superseded_by: null
contradicts: []
caused_by: []
example_of: []
---

# Writing database tests

All test workers share ONE database (`TEST_SHARED_DB_NAME`, default `test_shared`); reference data
(meals, courses, preparations, classifications) is seeded once in global setup. Tests must be
self-contained so they never interfere with each other:

- **Unique data.** Create data with `track.createUser/Recipe/Cookbook/Source/Classification` (`src/test-helpers/cleanup.ts`, `factories.ts`) or `uniqueId/uniqueEmail/uniqueSlug/uniqueName` (`unique.ts`). Never hard-code slugs, emails or names.
- **Scoped cleanup.** `const track = createCleanupTracker(); afterEach(() => track.cleanup())`. Register anything created another way with `track.add(Model | "collection", id)`. The router seeders in `src/server/trpc/routers/__tests__/test-helpers.ts` (`seedUserWithBetterAuth`, `seedLibraryShareGrant`, `seedGrantWith*`, `withSeededUser`, ...) take the tracker as an optional last argument; pass it. Nothing may wipe collections.
- **Assert only on your own data.** Never assert global counts, `find()` with no filter, or an empty collection; filter by your own `userId`/ids.
- **Reference data is read-only.** Meals/courses/preparations/classifications are seeded once; read them, never modify or delete.

Run a file (shuffled, repeat a few times to flush out ordering assumptions):

```bash
export TEST_MONGODB_URI="mongodb://127.0.0.1:27017/?directConnection=true"
npx vitest run --sequence.shuffle path/to/file.test.ts
```

Use a unique `TEST_SHARED_DB_NAME` per run/agent when several runs hit the same Mongo server so they don't share data. Worked example: `src/server/trpc/routers/__tests__/usage.test.ts`.

_Seeded from CLAUDE.md. Edit or archive if outdated._
