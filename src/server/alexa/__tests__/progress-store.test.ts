// @vitest-environment node
import { describe, it, expect, afterEach } from "vitest";
import { AlexaSkillProgress } from "@/db/models";
import { uniqueId } from "@/test-helpers/unique";
import { getProgress, saveProgress, clearProgress } from "../progress-store";

// Alexa user ids are unique per test; remove every progress doc a test created.
const alexaIds: string[] = [];
function alexaId(prefix = "amzn1.ask.account.T"): string {
  const id = `${prefix}-${uniqueId()}`;
  alexaIds.push(id);
  return id;
}
afterEach(async () => {
  await AlexaSkillProgress.deleteMany({ alexaUserId: { $in: alexaIds.splice(0) } });
});

describe("progress store", () => {
  it("returns null when there is no persisted progress for an Alexa user", async () => {
    const result = await getProgress(alexaId("amzn1.ask.account.NO_PROGRESS"));
    expect(result).toBeNull();
  });

  it("reads and updates a persisted { recipeId, stepIndex } record keyed by Alexa userId", async () => {
    const userId = alexaId();
    await saveProgress(userId, { recipeId: "recipe-1", stepIndex: 2 });

    expect(await getProgress(userId)).toEqual({ recipeId: "recipe-1", stepIndex: 2 });

    await saveProgress(userId, { recipeId: "recipe-1", stepIndex: 3 });
    expect(await getProgress(userId)).toEqual({ recipeId: "recipe-1", stepIndex: 3 });
  });

  it("scopes progress independently per Alexa userId", async () => {
    const a = alexaId("user-a");
    const b = alexaId("user-b");
    await saveProgress(a, { recipeId: "recipe-a", stepIndex: 1 });
    await saveProgress(b, { recipeId: "recipe-b", stepIndex: 5 });

    expect(await getProgress(a)).toEqual({ recipeId: "recipe-a", stepIndex: 1 });
    expect(await getProgress(b)).toEqual({ recipeId: "recipe-b", stepIndex: 5 });
  });

  it("clears persisted progress", async () => {
    const userId = alexaId();
    await saveProgress(userId, { recipeId: "recipe-1", stepIndex: 0 });
    await clearProgress(userId);
    expect(await getProgress(userId)).toBeNull();
  });
});
