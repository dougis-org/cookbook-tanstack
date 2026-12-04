// @vitest-environment node
import { describe, it, expect, afterEach } from "vitest";
import { Types } from "mongoose";
import { createCleanupTracker } from "@/test-helpers/cleanup";
import { RecipeNote } from "@/db/models";

const track = createCleanupTracker();
afterEach(() => track.cleanup());

async function create(fields: ConstructorParameters<typeof RecipeNote>[0]) {
  const doc = await new RecipeNote(fields).save();
  track.add(RecipeNote, doc._id);
  return doc;
}

function makeIds() {
  return {
    userId: new Types.ObjectId(),
    recipeId: new Types.ObjectId(),
  };
}

describe("RecipeNote model — schema validation", () => {
  it("saves a valid note", async () => {
    const { userId, recipeId } = makeIds();
    const doc = await create({ userId, recipeId, body: "Great recipe!" });
    expect(doc.userId.toString()).toBe(userId.toString());
    expect(doc.recipeId.toString()).toBe(recipeId.toString());
    expect(doc.body).toBe("Great recipe!");
    expect(doc.createdAt).toBeInstanceOf(Date);
    expect(doc.updatedAt).toBeInstanceOf(Date);
  });

  it("requires userId", async () => {
    const { recipeId } = makeIds();
    const doc = new RecipeNote({ recipeId, body: "test" });
    await expect(doc.save()).rejects.toThrow(/userId/);
  });

  it("requires recipeId", async () => {
    const { userId } = makeIds();
    const doc = new RecipeNote({ userId, body: "test" });
    await expect(doc.save()).rejects.toThrow(/recipeId/);
  });

  it("requires body", async () => {
    const { userId, recipeId } = makeIds();
    const doc = new RecipeNote({ userId, recipeId });
    await expect(doc.save()).rejects.toThrow(/body/);
  });

  it("rejects body exceeding 10000 characters", async () => {
    const { userId, recipeId } = makeIds();
    const doc = new RecipeNote({ userId, recipeId, body: "x".repeat(10001) });
    await expect(doc.save()).rejects.toMatchObject({
      errors: { body: { kind: "maxlength" } },
    });
  });

  it("trims whitespace from body", async () => {
    const { userId, recipeId } = makeIds();
    const doc = await create({ userId, recipeId, body: "  hello  " });
    expect(doc.body).toBe("hello");
  });

  it("populates createdAt and updatedAt as Date instances", async () => {
    const { userId, recipeId } = makeIds();
    const doc = await create({ userId, recipeId, body: "note" });
    expect(doc.createdAt).toBeInstanceOf(Date);
    expect(doc.updatedAt).toBeInstanceOf(Date);
  });

  it("rejects duplicate (userId, recipeId) pair", async () => {
    await RecipeNote.init();
    const { userId, recipeId } = makeIds();
    await create({ userId, recipeId, body: "first" });
    const dup = new RecipeNote({ userId, recipeId, body: "second" });
    const err = await dup.save().catch((e: unknown) => e);
    expect((err as { code?: number }).code).toBe(11000);
  });

  it("allows same userId with different recipeId", async () => {
    const userId = new Types.ObjectId();
    const recipeId1 = new Types.ObjectId();
    const recipeId2 = new Types.ObjectId();
    await create({ userId, recipeId: recipeId1, body: "note 1" });
    const doc2 = await create({ userId, recipeId: recipeId2, body: "note 2" });
    expect(doc2.body).toBe("note 2");
  });
});
