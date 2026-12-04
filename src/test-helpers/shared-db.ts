/**
 * Shared-database test mode (issue #732).
 *
 * Default (flag unset): every vitest worker gets its own database
 * `test_worker_<VITEST_POOL_ID>` and tests may wipe it with withCleanDb.
 *
 * TEST_SHARED_DB=1: ALL workers use ONE database (TEST_SHARED_DB_NAME,
 * default `test_shared`). Nothing may wipe it; tests must create unique data
 * and delete only what they created (see cleanup.ts / factories.ts).
 */
export function isSharedDb(): boolean {
  const v = process.env.TEST_SHARED_DB
  return v === "1" || v === "true"
}

/** Name of the shared database (only meaningful when isSharedDb()). */
export function sharedDbName(): string {
  return process.env.TEST_SHARED_DB_NAME || "test_shared"
}

/** Database name a worker must use, given its pool id. */
export function testDbName(workerId: string = process.env.VITEST_POOL_ID ?? "0"): string {
  return isSharedDb() ? sharedDbName() : `test_worker_${workerId}`
}
