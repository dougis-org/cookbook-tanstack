// @vitest-environment node
import { describe, it, expect, vi, afterEach } from "vitest"
import { Types } from "mongoose"
import { RecipeNote } from "@/db/models"
import { createCleanupTracker } from "@/test-helpers/cleanup"
import {
  makeAnonCaller,
  makeTieredCaller,
  makeAuthCaller,
} from "./test-helpers"

const track = createCleanupTracker()
const noteOwnerIds: Types.ObjectId[] = []

async function seedUser() {
  const user = await track.createUser()
  noteOwnerIds.push(new Types.ObjectId(user.id))
  return user
}

// Notes are created through the router (upsert) or directly; remove every note owned by this test's users.
afterEach(async () => {
  await RecipeNote.deleteMany({ userId: { $in: noteOwnerIds.splice(0) } })
  await track.cleanup()
})

async function seedSousChefWithRecipe(isPublic = true) {
  const user = await seedUser()
  const caller = await makeAuthCaller(user.id, { tier: "sous-chef" })
  const recipe = await track.createRecipe(user.id, { name: "Recipe", isPublic })
  return { user, caller, recipe }
}

async function seedNoteForUser(userId: string, recipeId: Types.ObjectId, body = "My note") {
  await RecipeNote.create({ userId: new Types.ObjectId(userId), recipeId, body })
}

describe("privateRecipeNotes.get", () => {
  it("anonymous caller throws UNAUTHORIZED", async () => {
    const caller = await makeAnonCaller()
    const recipeId = new Types.ObjectId().toHexString()
    await expect(caller.privateRecipeNotes.get({ recipeId })).rejects.toMatchObject({
      code: "UNAUTHORIZED",
    })
  })

  it.each(["home-cook", "prep-cook", "sous-chef"] as const)(
    "%s, no note → { hasNote: false, note: null }",
    async (tier) => {
      const caller = await makeTieredCaller(tier)
      const recipeId = new Types.ObjectId().toHexString()
      const result = await caller.privateRecipeNotes.get({ recipeId })
      expect(result).toEqual({ hasNote: false, note: null })
    },
  )

  it.each(["home-cook", "prep-cook"] as const)(
    "%s, note exists → { hasNote: true, note: null }",
    async (tier) => {
      const user = await seedUser()
      const caller = await makeAuthCaller(user.id, { tier })
      const recipeId = new Types.ObjectId()
      await seedNoteForUser(user.id, recipeId)
      const result = await caller.privateRecipeNotes.get({ recipeId: recipeId.toHexString() })
      expect(result).toEqual({ hasNote: true, note: null })
    },
  )

  it.each(["sous-chef", "executive-chef"] as const)(
    "%s, note exists → returns full note",
    async (tier) => {
      const user = await seedUser()
      const caller = await makeAuthCaller(user.id, { tier })
      const recipeId = new Types.ObjectId()
      await seedNoteForUser(user.id, recipeId, "Full note body")
      const result = await caller.privateRecipeNotes.get({ recipeId: recipeId.toHexString() })
      expect(result.hasNote).toBe(true)
      expect(result.note!.body).toBe("Full note body")
      expect(result.note!.updatedAt).toBeInstanceOf(Date)
    },
  )
})

describe("privateRecipeNotes.upsert", () => {
  it.each(["home-cook", "prep-cook"] as const)("%s throws FORBIDDEN", async (tier) => {
    const caller = await makeTieredCaller(tier)
    const recipeId = new Types.ObjectId().toHexString()
    await expect(caller.privateRecipeNotes.upsert({ recipeId, body: "hi" })).rejects.toMatchObject({
      code: "FORBIDDEN",
    })
  })

  it("body of 10001 chars throws BAD_REQUEST", async () => {
    const caller = await makeTieredCaller("sous-chef")
    const recipeId = new Types.ObjectId().toHexString()
    await expect(
      caller.privateRecipeNotes.upsert({ recipeId, body: "a".repeat(10001) }),
    ).rejects.toMatchObject({ code: "BAD_REQUEST" })
  })

  it("body of exactly 10000 chars is accepted", async () => {
    const { caller, recipe } = await seedSousChefWithRecipe()
    const result = await caller.privateRecipeNotes.upsert({
      recipeId: recipe._id.toHexString(),
      body: "a".repeat(10000),
    })
    expect(result).toEqual({ success: true })
  })

  it("unknown recipeId throws NOT_FOUND", async () => {
    const caller = await makeTieredCaller("sous-chef")
    const recipeId = new Types.ObjectId().toHexString()
    await expect(caller.privateRecipeNotes.upsert({ recipeId, body: "hello" })).rejects.toMatchObject({
      code: "NOT_FOUND",
    })
  })

  it("private recipe owned by another user throws NOT_FOUND", async () => {
    const otherUser = await seedUser()
    const recipe = await track.createRecipe(otherUser.id, { name: "Private Recipe", isPublic: false })
    const caller = await makeTieredCaller("sous-chef")
    await expect(
      caller.privateRecipeNotes.upsert({ recipeId: recipe._id.toHexString(), body: "hi" }),
    ).rejects.toMatchObject({ code: "NOT_FOUND" })
  })

  it("public recipe → note created; get returns full note as sous-chef", async () => {
    const { caller, recipe } = await seedSousChefWithRecipe()
    await caller.privateRecipeNotes.upsert({ recipeId: recipe._id.toHexString(), body: "Hello" })
    const result = await caller.privateRecipeNotes.get({ recipeId: recipe._id.toHexString() })
    expect(result.hasNote).toBe(true)
    expect(result.note!.body).toBe("Hello")
  })

  it("own private recipe → note created successfully", async () => {
    const { caller, recipe } = await seedSousChefWithRecipe(false)
    const result = await caller.privateRecipeNotes.upsert({
      recipeId: recipe._id.toHexString(),
      body: "Private",
    })
    expect(result).toEqual({ success: true })
  })

  it("second upsert overwrites first; only one document exists", async () => {
    const { user, caller, recipe } = await seedSousChefWithRecipe()
    const recipeId = recipe._id.toHexString()
    await caller.privateRecipeNotes.upsert({ recipeId, body: "Old text" })
    await caller.privateRecipeNotes.upsert({ recipeId, body: "New text" })
    const count = await RecipeNote.countDocuments({
      userId: new Types.ObjectId(user.id),
      recipeId: recipe._id,
    })
    expect(count).toBe(1)
    const getResult = await caller.privateRecipeNotes.get({ recipeId })
    expect(getResult.note!.body).toBe("New text")
  })
})

describe("privateRecipeNotes.delete", () => {
  it.each(["home-cook", "prep-cook"] as const)("%s throws FORBIDDEN", async (tier) => {
    const caller = await makeTieredCaller(tier)
    const recipeId = new Types.ObjectId().toHexString()
    await expect(caller.privateRecipeNotes.delete({ recipeId })).rejects.toMatchObject({
      code: "FORBIDDEN",
    })
  })

  it("sous-chef deletes existing note; get returns { hasNote: false, note: null }", async () => {
    const { caller, recipe } = await seedSousChefWithRecipe()
    const recipeId = recipe._id.toHexString()
    await caller.privateRecipeNotes.upsert({ recipeId, body: "Note to delete" })
    await caller.privateRecipeNotes.delete({ recipeId })
    const result = await caller.privateRecipeNotes.get({ recipeId })
    expect(result).toEqual({ hasNote: false, note: null })
  })

  it("sous-chef, no note exists → throws NOT_FOUND", async () => {
    const caller = await makeTieredCaller("sous-chef")
    const recipeId = new Types.ObjectId().toHexString()
    await expect(caller.privateRecipeNotes.delete({ recipeId })).rejects.toMatchObject({
      code: "NOT_FOUND",
    })
  })
})

describe("privateRecipeNotes — isolation from the collaboration lookup", () => {
  it("succeeds normally and never invokes getCollabCookbookIds, even if it would fail", async () => {
    const { appRouter } = await import("@/server/trpc/router")
    const user = await seedUser()
    const getCollabCookbookIds = vi.fn(() => Promise.reject(new Error("should never be called")))
    const caller = appRouter.createCaller({
      session: { id: "s1" } as never,
      user: { id: user.id, email: "test@test.com", emailVerified: true, tier: "sous-chef" } as never,
      getCollabCookbookIds,
      sharedOwnerIds: [],
    })

    const recipeId = new Types.ObjectId().toHexString()
    const result = await caller.privateRecipeNotes.get({ recipeId })

    expect(result).toEqual({ hasNote: false, note: null })
    expect(getCollabCookbookIds).not.toHaveBeenCalled()
  })
})
