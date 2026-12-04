/**
 * Shared-database-safe fixtures for the sharing test suites (issue #732).
 * Thin tracker-bound wrappers over the seeders in test-helpers.ts: everything
 * is unique data registered with the caller's cleanup tracker.
 */
import { LibraryShare } from "@/db/models"
import type { CleanupTracker } from "@/test-helpers/cleanup"
import {
  seedLibraryShareGrant,
  seedGrantWithPrivateRecipe,
  seedGrantWithPrivateCookbook,
  seedGrantWithCookbookEntry,
} from "./test-helpers"

export function createSharingFixtures(track: CleanupTracker) {
  /** Owner (executive-chef by default) + recipient with an active LibraryShare grant. */
  const grant = (opts: { ownerTier?: string } = {}) => seedLibraryShareGrant(opts, track)
  const grantWithPrivateRecipe = (fields: Record<string, unknown> = {}) => seedGrantWithPrivateRecipe(fields, track)
  const grantWithPrivateCookbook = (fields: Record<string, unknown> = {}) => seedGrantWithPrivateCookbook(fields, track)
  const grantWithCookbookEntry = (fields: Record<string, unknown> = {}) => seedGrantWithCookbookEntry(fields, track)

  /** Create a LibraryShare directly (for ad-hoc grants), tracked for cleanup. */
  async function addShare(ownerId: string, recipientId: string) {
    const share = await LibraryShare.create({ ownerId, recipientId, addedBy: ownerId })
    track.add(LibraryShare, share._id)
    return share
  }

  return { grant, grantWithPrivateRecipe, grantWithPrivateCookbook, grantWithCookbookEntry, addShare }
}
