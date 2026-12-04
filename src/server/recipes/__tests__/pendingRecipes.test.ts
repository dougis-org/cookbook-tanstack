// @vitest-environment node
import { describe, it, expect, afterEach } from "vitest";
import { Types } from "mongoose";
import { createCleanupTracker } from "@/test-helpers/cleanup";
import { Recipe } from "@/db/models";
import { publishPendingRecipes } from "../pendingRecipes";

const track = createCleanupTracker();
afterEach(() => track.cleanup());

function makeUserId() {
  return new Types.ObjectId().toHexString();
}

describe("publishPendingRecipes", () => {
  it("T3.1 — publishes all pending recipes for a user", async () => {
    const userId = makeUserId();
    await track.createRecipe(userId, { name: "R1", pendingVerification: true });
    await track.createRecipe(userId, { name: "R2", pendingVerification: true });

    await publishPendingRecipes(userId);

    const updated = await Recipe.find({ userId }).lean();
    expect(updated).toHaveLength(2);
    for (const r of updated) {
      expect(r.pendingVerification).not.toBe(true);
    }
  });

  it("T3.2 — no-op when user has no pending recipes", async () => {
    const userId = makeUserId();
    await track.createRecipe(userId, { name: "Published" });

    // Should not throw
    await expect(publishPendingRecipes(userId)).resolves.toBeUndefined();

    const docs = await Recipe.find({ userId }).lean();
    expect(docs).toHaveLength(1);
    expect(docs[0].pendingVerification).not.toBe(true);
  });

  it("T3.3 — idempotent: calling twice is safe", async () => {
    const userId = makeUserId();
    await track.createRecipe(userId, { name: "R1", pendingVerification: true });

    await publishPendingRecipes(userId);
    // Second call should not throw
    await expect(publishPendingRecipes(userId)).resolves.toBeUndefined();

    const docs = await Recipe.find({ userId }).lean();
    expect(docs[0].pendingVerification).not.toBe(true);
  });

  it("T3.4 — does not publish other users' pending recipes", async () => {
    const userA = makeUserId();
    const userB = makeUserId();
    await track.createRecipe(userA, { name: "A Pending", pendingVerification: true });
    await track.createRecipe(userB, { name: "B Pending", pendingVerification: true });

    await publishPendingRecipes(userA);

    const aRecipes = await Recipe.find({ userId: userA }).lean();
    const bRecipes = await Recipe.find({ userId: userB }).lean();
    expect(aRecipes[0].pendingVerification).not.toBe(true);
    expect(bRecipes[0].pendingVerification).toBe(true);
  });
});
