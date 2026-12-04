/**
 * Shared-database-safe fixtures for the sharing test suites (issue #732).
 * Everything is created with unique data and registered with the caller's cleanup tracker.
 */
import { LibraryShare } from "@/db/models"
import { uniqueName } from "@/test-helpers/unique"
import type { CleanupTracker } from "@/test-helpers/cleanup"

export function createSharingFixtures(track: CleanupTracker) {
  /** Owner (executive-chef by default) + recipient with an active LibraryShare grant. */
  async function grant(opts: { ownerTier?: string } = {}) {
    const owner = await track.createUser({ tier: opts.ownerTier ?? "executive-chef" })
    const recipient = await track.createUser()
    const share = await LibraryShare.create({ ownerId: owner.id, recipientId: recipient.id, addedBy: owner.id })
    track.add(LibraryShare, share._id)
    return { owner, recipient, grant: share }
  }

  async function grantWithPrivateRecipe(recipeFields: Record<string, unknown> = {}) {
    const g = await grant()
    const recipe = await track.createRecipe(g.owner.id, { name: uniqueName("Secret Soup"), isPublic: false, ...recipeFields })
    return { ...g, recipe }
  }

  async function grantWithPrivateCookbook(cookbookFields: Record<string, unknown> = {}) {
    const g = await grant()
    const cookbook = await track.createCookbook(g.owner.id, { name: uniqueName("Secret Book"), isPublic: false, ...cookbookFields })
    return { ...g, cookbook }
  }

  async function grantWithCookbookEntry(recipeFields: Record<string, unknown> = {}) {
    const g = await grantWithPrivateRecipe(recipeFields)
    const ownCookbook = await track.createCookbook(g.recipient.id, {
      isPublic: false,
      recipes: [{ recipeId: g.recipe.id, orderIndex: 0 }],
    })
    return { owner: g.owner, recipient: g.recipient, grant: g.grant, sharedRecipe: g.recipe, ownCookbook }
  }

  /** Create a LibraryShare directly (for ad-hoc grants), tracked for cleanup. */
  async function addShare(ownerId: string, recipientId: string) {
    const share = await LibraryShare.create({ ownerId, recipientId, addedBy: ownerId })
    track.add(LibraryShare, share._id)
    return share
  }

  return { grant, grantWithPrivateRecipe, grantWithPrivateCookbook, grantWithCookbookEntry, addShare }
}
