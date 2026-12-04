/**
 * Scoped cleanup for shared-database tests: delete ONLY what a test created.
 *
 *   const track = createCleanupTracker()
 *   afterEach(() => track.cleanup())
 *   it("...", async () => {
 *     const user = await track.createUser()
 *     await track.createRecipe(user.id)
 *     track.add(SomeModel, someId)        // anything created by other means
 *   })
 */
import mongoose, { Types, type Model } from "mongoose"
import { Recipe, Cookbook, Source, Classification } from "@/db/models"
import { makeUser, makeRecipe, makeCookbook, makeSource, makeClassification, type TestUser } from "./factories"

type Target = Model<any> | string // Mongoose model, or a raw collection name (e.g. "user")
type Id = string | Types.ObjectId

export interface CleanupTracker {
  /** Register a document for deletion by cleanup(). */
  add(target: Target, id: Id): void
  createUser(...args: Parameters<typeof makeUser>): Promise<TestUser>
  createRecipe(...args: Parameters<typeof makeRecipe>): ReturnType<typeof makeRecipe>
  createCookbook(...args: Parameters<typeof makeCookbook>): ReturnType<typeof makeCookbook>
  createSource(...args: Parameters<typeof makeSource>): ReturnType<typeof makeSource>
  createClassification(...args: Parameters<typeof makeClassification>): ReturnType<typeof makeClassification>
  /** Delete every tracked document (newest first) and reset. Safe to call repeatedly. */
  cleanup(): Promise<void>
}

export function createCleanupTracker(): CleanupTracker {
  const tracked: Array<{ target: Target; id: Types.ObjectId }> = []

  const add = (target: Target, id: Id) => {
    tracked.push({ target, id: new Types.ObjectId(id) })
  }
  const track = async <T extends { id?: string; _id?: Types.ObjectId }>(target: Target, p: Promise<T>) => {
    const doc = await p
    add(target, (doc._id ?? doc.id) as Id)
    return doc
  }

  return {
    add,
    createUser: async (...args) => {
      const user = await makeUser(...args)
      add("user", user.id)
      return user
    },
    createRecipe: (...args) => track(Recipe, makeRecipe(...args)),
    createCookbook: (...args) => track(Cookbook, makeCookbook(...args)),
    createSource: (...args) => track(Source, makeSource(...args)),
    createClassification: (...args) => track(Classification, makeClassification(...args)),
    async cleanup() {
      const items = tracked.splice(0).reverse()
      for (const { target, id } of items) {
        const collection = typeof target === "string" ? mongoose.connection.db?.collection(target) : target.collection
        await collection?.deleteOne({ _id: id })
      }
    },
  }
}
