// @vitest-environment node
import { describe, it, expect, afterEach } from "vitest"
import mongoose from "mongoose"
import { Recipe, Cookbook, Source, Classification } from "@/db/models"
import { createCleanupTracker } from "@/test-helpers/cleanup"
import { uniqueId, uniqueEmail, uniqueSlug, uniqueName } from "@/test-helpers/unique"

describe("unique generators", () => {
  it("never repeat", () => {
    const gens = [uniqueId, uniqueEmail, uniqueSlug, uniqueName]
    for (const g of gens) {
      const seen = new Set(Array.from({ length: 500 }, () => g()))
      expect(seen.size).toBe(500)
    }
  })
  it("have the expected shape", () => {
    expect(uniqueEmail("a")).toMatch(/^a-[0-9a-f]{12}-\d+@recipe\.test$/)
    expect(uniqueSlug("x")).toMatch(/^x-[0-9a-f]{12}-\d+$/)
    expect(uniqueName("Soup")).toMatch(/^Soup [0-9a-f]{12}-\d+$/)
  })
})

describe("createCleanupTracker", () => {
  const track = createCleanupTracker()
  const bystander = createCleanupTracker()
  afterEach(async () => {
    await track.cleanup()
    await bystander.cleanup()
  })

  const userCount = (id: string) =>
    mongoose.connection.collection("user").countDocuments({ _id: new mongoose.Types.ObjectId(id) })

  it("creates entities and deletes only what it created", async () => {
    const other = await bystander.createUser()
    const otherRecipe = await bystander.createRecipe(other.id)

    const user = await track.createUser({ tier: "home-cook" })
    const recipe = await track.createRecipe(user.id, { name: "Mine" })
    const cookbook = await track.createCookbook(user.id)
    const source = await track.createSource()
    const classification = await track.createClassification()
    expect(recipe.name).toBe("Mine")
    expect(await userCount(user.id)).toBe(1)

    await track.cleanup()

    expect(await userCount(user.id)).toBe(0)
    expect(await Recipe.countDocuments({ _id: recipe._id })).toBe(0)
    expect(await Cookbook.countDocuments({ _id: cookbook._id })).toBe(0)
    expect(await Source.countDocuments({ _id: source._id })).toBe(0)
    expect(await Classification.countDocuments({ _id: classification._id })).toBe(0)
    // bystander's data is untouched
    expect(await userCount(other.id)).toBe(1)
    expect(await Recipe.countDocuments({ _id: otherRecipe._id })).toBe(1)
  })

  it("add() tracks documents created by other means; cleanup is repeatable", async () => {
    const user = await track.createUser()
    const r = await new Recipe({ name: uniqueName("R"), userId: user.id, isPublic: false }).save()
    track.add(Recipe, r.id)
    await track.cleanup()
    await track.cleanup()
    expect(await Recipe.countDocuments({ _id: r._id })).toBe(0)
  })

  it("parallel-safe: unique sources never collide on the slug index", async () => {
    const made = await Promise.all(Array.from({ length: 10 }, () => track.createSource()))
    expect(new Set(made.map((s) => s.slug)).size).toBe(10)
  })
})
