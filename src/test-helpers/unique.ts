/**
 * Collision-free value generators for shared-database tests.
 * Every call returns a new value; values never repeat across parallel workers
 * (random suffix) or within a worker (counter), so unique indexes never clash.
 */
import { randomBytes } from "node:crypto"

let seq = 0

/** Short unique token, e.g. "3f9a1c2b7d41-7". Safe in slugs, emails and names. */
export function uniqueId(): string {
  return `${randomBytes(6).toString("hex")}-${++seq}`
}

/** Unique email, e.g. "user-3f9a…-7@recipe.test". */
export function uniqueEmail(prefix = "user"): string {
  return `${prefix}-${uniqueId()}@recipe.test`
}

/** Unique lowercase-hyphenated slug, e.g. "source-3f9a…-7". */
export function uniqueSlug(prefix = "slug"): string {
  return `${prefix}-${uniqueId()}`.toLowerCase()
}

/** Unique display name, e.g. "Recipe 3f9a…-7". */
export function uniqueName(prefix = "Name"): string {
  return `${prefix} ${uniqueId()}`
}
