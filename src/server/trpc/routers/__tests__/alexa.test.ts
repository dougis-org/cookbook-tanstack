// @vitest-environment node
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { createCleanupTracker } from "@/test-helpers/cleanup";
import { uniqueId } from "@/test-helpers/unique";

vi.mock("@/lib/auth", () => ({ auth: { api: { getSession: vi.fn() } } }));

const { validateAlexaAccessToken } = vi.hoisted(() => ({ validateAlexaAccessToken: vi.fn() }));
vi.mock("@/server/alexa/token-validation", () => ({
  validateAlexaAccessToken,
  ALEXA_READ_SCOPE: "read:own-content",
}));

async function getCaller() {
  const { appRouter } = await import("@/server/trpc/router");
  return appRouter.createCaller({ session: null, user: null, getCollabCookbookIds: () => Promise.resolve([]), sharedOwnerIds: [] });
}

/** Anon caller setup shared by every test below. */
async function withAlexaCaller<T>(fn: (caller: Awaited<ReturnType<typeof getCaller>>) => Promise<T>): Promise<T> {
  return fn(await getCaller());
}

const track = createCleanupTracker();
afterEach(() => track.cleanup());

/** Makes a one-word token unique to the calling test so searches only match its own recipes. */
const token = () => `zq${uniqueId().replace(/[^a-z0-9]/gi, "")}`;

beforeEach(() => {
  validateAlexaAccessToken.mockReset();
});

describe("alexa.searchRecipes", () => {
  it("returns only public recipes for an unauthenticated request", async () => {
    await withAlexaCaller(async (caller) => {
      const owner = await track.createUser();
      const t = token();
      await track.createRecipe(owner.id, { name: `Chicken Tikka Masala ${t}`, isPublic: true });
      await track.createRecipe(owner.id, { name: `Secret Family Recipe ${t}`, isPublic: false });

      const result = await caller.alexa.searchRecipes({ query: t });

      expect(result.items.map((i) => i.name)).toEqual([`Chicken Tikka Masala ${t}`]);
    });
  });

  it("respects the search term against name/ingredients", async () => {
    await withAlexaCaller(async (caller) => {
      const owner = await track.createUser();
      const t = token();
      await track.createRecipe(owner.id, { name: `Chicken ${t} Masala`, isPublic: true });
      await track.createRecipe(owner.id, { name: "Beef Stew", isPublic: true });

      const result = await caller.alexa.searchRecipes({ query: t });

      expect(result.items).toHaveLength(1);
      expect(result.items[0]).toMatchObject({ name: `Chicken ${t} Masala` });
    });
  });

  it("returns an empty result set without erroring when there are no matches", async () => {
    await withAlexaCaller(async (caller) => {
      const result = await caller.alexa.searchRecipes({ query: `nonexistent-${token()}` });
      expect(result.items).toEqual([]);
    });
  });
});

describe("alexa.recipeDetail", () => {
  it("returns a voice/APL-shaped response with flattened ingredients and numbered steps, never including note content for any tier", async () => {
    await withAlexaCaller(async (caller) => {
      const owner = await track.createUser();
      const recipe = await track.createRecipe(owner.id, {
        name: "Pancakes",
        isPublic: true,
        ingredients: "Flour\nEggs\nMilk",
        instructions: "Mix ingredients.\nCook on griddle.",
        notes: "This must never be spoken aloud.",
      });

      const result = await caller.alexa.recipeDetail({ id: recipe.id.toString() });

      expect(result).toMatchObject({
        name: "Pancakes",
        ingredients: ["Flour", "Eggs", "Milk"],
        steps: ["Mix ingredients.", "Cook on griddle."],
      });
      expect(JSON.stringify(result)).not.toContain("never be spoken");
    });
  });
});

describe("alexa.myRecipes", () => {
  it("returns only the caller's own recipes for a valid access token", async () => {
    await withAlexaCaller(async (caller) => {
      const owner = await track.createUser();
      const other = await track.createUser();
      await track.createRecipe(owner.id, { name: "Owner's Private Recipe", isPublic: false });
      await track.createRecipe(other.id, { name: "Other's Private Recipe", isPublic: false });
      validateAlexaAccessToken.mockResolvedValue({ userId: owner.id });

      const result = await caller.alexa.myRecipes({ token: "valid-token" });

      expect(result.items).toHaveLength(1);
      expect(result.items[0]).toMatchObject({ name: "Owner's Private Recipe" });
    });
  });

  it.each([
    ["a missing access token", ""],
    ["an expired or revoked access token", "expired-token"],
  ])("rejects a request with %s", async (_label, token) => {
    await withAlexaCaller(async (caller) => {
      validateAlexaAccessToken.mockResolvedValue(null);
      await expect(caller.alexa.myRecipes({ token })).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    });
  });

  it("hides recipes over the tier limit the same way the web app does", async () => {
    await withAlexaCaller(async (caller) => {
      const owner = await track.createUser();
      await track.createRecipe(owner.id, { name: "Visible", isPublic: false, hiddenByTier: false });
      await track.createRecipe(owner.id, { name: "Hidden By Tier", isPublic: false, hiddenByTier: true });
      validateAlexaAccessToken.mockResolvedValue({ userId: owner.id });

      const result = await caller.alexa.myRecipes({ token: "valid-token" });

      expect(result.items.map((i) => i.name)).toEqual(["Visible"]);
    });
  });
});

describe("alexa.cookbookDetail", () => {
  it("returns chapters/entries for an owned, resolvable cookbook", async () => {
    await withAlexaCaller(async (caller) => {
      const owner = await track.createUser();
      const cookbook = await track.createCookbook(owner.id, { name: "My Cookbook", isPublic: false });
      validateAlexaAccessToken.mockResolvedValue({ userId: owner.id });

      const result = await caller.alexa.cookbookDetail({ token: "valid-token", id: cookbook.id.toString() });

      expect(result).toMatchObject({ name: "My Cookbook" });
    });
  });

  it("does not reveal a cookbook owned by another user", async () => {
    await withAlexaCaller(async (caller) => {
      const owner = await track.createUser();
      const requester = await track.createUser();
      const cookbook = await track.createCookbook(owner.id, { name: "Not Yours", isPublic: false });
      validateAlexaAccessToken.mockResolvedValue({ userId: requester.id });

      const result = await caller.alexa.cookbookDetail({ token: "valid-token", id: cookbook.id.toString() });

      expect(result).toBeNull();
    });
  });

  it("does not reveal a public cookbook owned by another user, since this procedure serves 'my cookbooks' only", async () => {
    await withAlexaCaller(async (caller) => {
      const owner = await track.createUser();
      const requester = await track.createUser();
      const cookbook = await track.createCookbook(owner.id, { name: "Someone Else's Public Cookbook", isPublic: true });
      validateAlexaAccessToken.mockResolvedValue({ userId: requester.id });

      const result = await caller.alexa.cookbookDetail({ token: "valid-token", id: cookbook.id.toString() });

      expect(result).toBeNull();
    });
  });
});

describe("alexa isolation from the collaboration lookup", () => {
  it("the module-level alexaAdapter (built once from anonContext) still resolves normal queries", async () => {
    const { alexaAdapter } = await import("@/server/trpc/routers/alexa");
    const owner = await track.createUser();
    const t = token();
    await track.createRecipe(owner.id, { name: `Public Recipe ${t}`, isPublic: true });
    const result = await alexaAdapter.searchRecipes({ query: t });
    expect(result.items.length).toBeGreaterThan(0);
  });

  it("succeeds normally and never invokes Collaborator.find, even when it would reject", async () => {
    await withAlexaCaller(async (caller) => {
      const owner = await track.createUser();
      const t = token();
      await track.createRecipe(owner.id, { name: `Chicken ${t} Masala`, isPublic: true });
      const { Collaborator } = await import("@/db/models");
      const spy = vi.spyOn(Collaborator, "find").mockImplementation(() => {
        throw new Error("Collaborator lookup should never be called for Alexa procedures");
      });

      const result = await caller.alexa.searchRecipes({ query: t });

      expect(result.items).toHaveLength(1);
      expect(spy).not.toHaveBeenCalled();
      spy.mockRestore();
    });
  });
});

describe("alexa read-only boundary", () => {
  it("exposes no create/update/delete procedure on the adapter surface", async () => {
    const { alexaRouter } = await import("@/server/trpc/routers/alexa");
    const procedureNames = Object.keys(alexaRouter._def.procedures ?? {});
    expect(procedureNames.some((n) => /create|update|delete|mutat/i.test(n))).toBe(false);
  });
});
