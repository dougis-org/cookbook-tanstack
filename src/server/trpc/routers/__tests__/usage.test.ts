// @vitest-environment node
// Worked example for shared-database tests (issue #732): unique data per test,
// scoped cleanup via the tracker, no withCleanDb, assertions only on own data.
import { describe, it, expect, afterEach } from "vitest"
import mongoose from "mongoose"
import { LibraryShare } from "@/db/models"
import { createCleanupTracker } from "@/test-helpers/cleanup"
import { makeAuthCaller, makeAnonCaller, callerFor } from "./test-helpers"

const track = createCleanupTracker()
afterEach(() => track.cleanup())

describe("usage.getOwned", () => {
  it("returns { recipeCount, cookbookCount } for authenticated user with content", async () => {
    const user = await track.createUser()
    const caller = await makeAuthCaller(user.id)
    await track.createRecipe(user.id)
    await track.createRecipe(user.id)
    await track.createCookbook(user.id)
    const result = await caller.usage.getOwned()
    expect(result).toEqual({ recipeCount: 2, cookbookCount: 1 })
  })

  it("excludes hiddenByTier recipes from recipeCount", async () => {
    const user = await track.createUser()
    const caller = await makeAuthCaller(user.id)
    await track.createRecipe(user.id)
    const hidden = await mongoose.connection.collection("recipes").insertOne({
      name: "Hidden",
      userId: new mongoose.Types.ObjectId(user.id),
      isPublic: true,
      hiddenByTier: true,
      mealIds: [],
      courseIds: [],
      preparationIds: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    })
    track.add("recipes", hidden.insertedId)
    const result = await caller.usage.getOwned()
    expect(result).toEqual({ recipeCount: 1, cookbookCount: 0 })
  })

  it("excludes hiddenByTier cookbooks from cookbookCount", async () => {
    const user = await track.createUser()
    const caller = await makeAuthCaller(user.id)
    await track.createCookbook(user.id)
    const hidden = await mongoose.connection.collection("cookbooks").insertOne({
      name: "Hidden",
      userId: new mongoose.Types.ObjectId(user.id),
      isPublic: true,
      hiddenByTier: true,
      recipes: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    })
    track.add("cookbooks", hidden.insertedId)
    const result = await caller.usage.getOwned()
    expect(result).toEqual({ recipeCount: 0, cookbookCount: 1 })
  })

  it("returns { recipeCount: 0, cookbookCount: 0 } for user with no content", async () => {
    const user = await track.createUser()
    const caller = await makeAuthCaller(user.id)
    const result = await caller.usage.getOwned()
    expect(result).toEqual({ recipeCount: 0, cookbookCount: 0 })
  })

  it("throws UNAUTHORIZED for unauthenticated call", async () => {
    const caller = await makeAnonCaller()
    await expect(caller.usage.getOwned()).rejects.toMatchObject({ code: "UNAUTHORIZED" })
  })

  it("T2.5 — excludes pendingVerification recipes from recipeCount", async () => {
    const user = await track.createUser()
    const caller = await makeAuthCaller(user.id)
    await track.createRecipe(user.id)
    await track.createRecipe(user.id)
    await track.createRecipe(user.id, { pendingVerification: true })
    const result = await caller.usage.getOwned()
    expect(result).toEqual({ recipeCount: 2, cookbookCount: 0 })
  })

  it("T4.4 — excludes shared content: recipient with 3 owned recipes and 50 shared recipes reports 3", async () => {
    const owner = await track.createUser({ tier: "executive-chef" })
    const recipient = await track.createUser()
    const grant = await LibraryShare.create({ ownerId: owner.id, recipientId: recipient.id, addedBy: owner.id })
    track.add(LibraryShare, grant.id)
    for (let i = 0; i < 3; i++) await track.createRecipe(recipient.id, { isPublic: false })
    for (let i = 0; i < 50; i++) await track.createRecipe(owner.id, { isPublic: false })
    const caller = await callerFor(recipient.id)
    const result = await caller.usage.getOwned()
    expect(result).toEqual({ recipeCount: 3, cookbookCount: 0 })
  })
})
