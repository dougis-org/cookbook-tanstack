// @vitest-environment node
import { describe, it, expect, afterEach } from "vitest";
import { Types } from "mongoose";
import { Recipe } from "@/db/models";
import { createCleanupTracker } from "@/test-helpers/cleanup";

const track = createCleanupTracker();
afterEach(() => track.cleanup());

function makeUserId() {
  return new Types.ObjectId().toHexString();
}

describe("Recipe model — pendingVerification field", () => {
  it("T1.1 — recipe without pendingVerification defaults to absent/false (no breakage)", async () => {
    const userId = makeUserId();
    const doc = await track.createRecipe(userId, { name: "Test Recipe" });
    // pendingVerification is absent or false — either is acceptable; must not be true
    expect(doc.pendingVerification).not.toBe(true);
  });

  it("T1.2 — pendingVerification: true is stored and retrievable", async () => {
    const userId = makeUserId();
    const doc = await track.createRecipe(userId, {
      name: "Pending Recipe",
      pendingVerification: true,
    });

    const fetched = await Recipe.findById(doc._id).lean();
    expect(fetched?.pendingVerification).toBe(true);
  });
});

describe("Recipe model — personalSourceName field", () => {
  it("T2.1 — personalSourceName > 80 chars throws validation error", async () => {
    const userId = makeUserId();
    const longName = "a".repeat(81);
    
    const recipe = new Recipe({
      name: "Test Recipe",
      userId,
      isPublic: true,
      personalSourceName: longName,
    });

    await expect(recipe.save()).rejects.toThrow(/personalSourceName/i);
  });

  it("T2.2 — empty string or undefined saves and round-trips correctly", async () => {
    const userId = makeUserId();
    
    // Undefined
    const doc1 = await track.createRecipe(userId, { name: "Recipe 1" });
    expect(doc1.personalSourceName).toBeUndefined();

    // Empty string
    const doc2 = await track.createRecipe(userId, { name: "Recipe 2", personalSourceName: "" });
    expect(doc2.personalSourceName).toBe("");

    // Round-trip
    const fetched1 = await Recipe.findById(doc1._id).lean();
    expect(fetched1?.personalSourceName).toBeUndefined();

    const fetched2 = await Recipe.findById(doc2._id).lean();
    expect(fetched2?.personalSourceName).toBe("");
  });
});
