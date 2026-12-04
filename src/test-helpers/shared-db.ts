/**
 * Shared test database (issue #732).
 *
 * ALL vitest workers use ONE database, TEST_SHARED_DB_NAME (default
 * `test_shared`). Nothing may wipe it; tests create unique data and delete only
 * what they created (see cleanup.ts / factories.ts / unique.ts).
 *
 * Use a distinct TEST_SHARED_DB_NAME per concurrent run against the same server.
 */
export function sharedDbName(): string {
  return process.env.TEST_SHARED_DB_NAME || "test_shared"
}
