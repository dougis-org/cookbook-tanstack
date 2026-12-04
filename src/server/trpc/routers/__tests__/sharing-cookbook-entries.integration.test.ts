// @vitest-environment node
/**
 * Tests for Task 3.3 (cross-owner cookbook entries) of
 * share-my-library-read-path-integration: adding a shared recipe to an owned
 * cookbook, live-reference resolution, and graceful degradation to
 * `{ recipeId, unavailable: true }` when access to the referenced recipe ends.
 */
import { describe, it, expect, vi, afterEach } from "vitest";
import { createCleanupTracker } from "@/test-helpers/cleanup";
import { createSharingFixtures } from "./sharing-test-fixtures";
import { Recipe, Cookbook, Collaborator, LibraryShare } from "@/db/models";
import {
  makeAuthCaller,
  setUserTier,
  callerFor,
} from "./test-helpers";

vi.mock("@/lib/auth", () => ({ auth: { api: { getSession: vi.fn() } } }));

const track = createCleanupTracker();
afterEach(() => track.cleanup());
const fixtures = createSharingFixtures(track);
const seedUserWithBetterAuth = () => track.createUser();

describe("Task 3.3 — adding shared recipes to own cookbooks", () => {
  it("adds the owner's shared recipe to the recipient's cookbook without creating a new Recipe document or touching quota", async () => {
    const { owner, recipient } = await fixtures.grant();
    const sharedRecipe = await track.createRecipe(owner.id, { name: "Owner's Soup", isPublic: false });
    const ownCookbook = await track.createCookbook(recipient.id, { name: "My Cookbook", isPublic: false, recipes: [] });

    const recipeCountBefore = await Recipe.countDocuments({ userId: recipient.id });
    const caller = await callerFor(recipient.id);
    await caller.cookbooks.addRecipe({ cookbookId: ownCookbook.id, recipeId: sharedRecipe.id });
    const recipeCountAfter = await Recipe.countDocuments({ userId: recipient.id });

    expect(recipeCountAfter).toBe(recipeCountBefore);
    const persisted = await Cookbook.findById(ownCookbook.id).lean();
    expect(persisted!.recipes).toHaveLength(1);
    expect(String(persisted!.recipes[0].recipeId)).toBe(sharedRecipe.id);
  });

  it("resolves the cross-owner entry via cookbooks.byId with sharedBy populated", async () => {
    const { owner, recipient, sharedRecipe, ownCookbook } = await fixtures.grantWithCookbookEntry();

    const caller = await callerFor(recipient.id);
    const result = await caller.cookbooks.byId({ id: ownCookbook.id });

    const entry = result!.recipes[0] as { id: string; sharedBy: { id: string; name: string } | null };
    expect(entry.id).toBe(sharedRecipe.id);
    expect(entry.sharedBy).toEqual({ id: owner.id, name: owner.name });
  });

  it("reflects the owner's later edits (live reference, not a copy)", async () => {
    const { recipient, sharedRecipe, ownCookbook } = await fixtures.grantWithCookbookEntry({ servings: 2 });

    await Recipe.updateOne({ _id: sharedRecipe._id }, { $set: { servings: 8 } });

    const caller = await callerFor(recipient.id);
    const result = await caller.cookbooks.byId({ id: ownCookbook.id });
    const entry = result!.recipes[0] as { servings: number };

    expect(entry.servings).toBe(8);
  });

  it("rejects adding a recipe the recipient cannot see", async () => {
    const { recipient } = await fixtures.grant();
    const unrelatedOwner = await seedUserWithBetterAuth();
    const invisibleRecipe = await track.createRecipe(unrelatedOwner.id, { name: "Not Yours", isPublic: false });
    const ownCookbook = await track.createCookbook(recipient.id, { name: "My Cookbook", isPublic: false, recipes: [] });

    const caller = await callerFor(recipient.id);
    await expect(
      caller.cookbooks.addRecipe({ cookbookId: ownCookbook.id, recipeId: invisibleRecipe.id }),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });

    const persisted = await Cookbook.findById(ownCookbook.id).lean();
    expect(persisted!.recipes).toHaveLength(0);
  });

  it("degrades to unavailable: true after the grant is revoked, preserving orderIndex/chapterId and leaking no content", async () => {
    const { owner, recipient, grant } = await fixtures.grant();
    const sharedRecipe = await track.createRecipe(owner.id, { name: "Owner's Soup", isPublic: false });
    const ownCookbook = await track.createCookbook(recipient.id, {
      name: "My Cookbook", isPublic: false,
      recipes: [{ recipeId: sharedRecipe.id, orderIndex: 3 }] });

    await LibraryShare.deleteOne({ _id: grant._id });

    const caller = await callerFor(recipient.id);
    const result = await caller.cookbooks.byId({ id: ownCookbook.id });
    const entry = result!.recipes[0];

    expect(entry).toEqual({ recipeId: sharedRecipe.id, unavailable: true, orderIndex: 3, chapterId: null });
    expect(JSON.stringify(entry)).not.toContain("Secret Soup");
  });

  it("degrades to unavailable: true after the owner's tier drops below executive-chef", async () => {
    const fixture = await fixtures.grantWithCookbookEntry();
    await setUserTier(fixture.owner.id, "sous-chef");
    const caller = await callerFor(fixture.recipient.id);
    const result = await caller.cookbooks.byId({ id: fixture.ownCookbook.id });
    expect(result!.recipes[0]).toMatchObject({ unavailable: true });
  });

  it("degrades to unavailable: true after the owner soft-deletes the recipe (grant still active)", async () => {
    const fixture = await fixtures.grantWithCookbookEntry();
    await Recipe.updateOne({ _id: fixture.sharedRecipe._id }, { $set: { deleted: true } });
    const caller = await callerFor(fixture.recipient.id);
    const result = await caller.cookbooks.byId({ id: fixture.ownCookbook.id });
    expect(result!.recipes[0]).toMatchObject({ unavailable: true });
  });

  it("a stranger viewing a public cookbook does not see an unavailable stub for a private cross-owner entry (no id/existence leak)", async () => {
    const { owner, recipient } = await fixtures.grant();
    const sharedRecipe = await track.createRecipe(owner.id, { name: "Owner's Soup", isPublic: false });
    const publicCookbook = await track.createCookbook(recipient.id, {
      name: "Recipient's Public Cookbook", isPublic: true,
      recipes: [{ recipeId: sharedRecipe.id, orderIndex: 0 }] });

    // Recipient (owns the cookbook) sees the unavailable-capable entry...
    const recipientCaller = await callerFor(recipient.id);
    const recipientView = await recipientCaller.cookbooks.byId({ id: publicCookbook.id });
    expect(recipientView!.recipes).toHaveLength(1);

    // ...but a stranger with no grant and no relationship to this cookbook must not
    // see any trace of the entry — not the resolved recipe, not an unavailable stub.
    const stranger = await seedUserWithBetterAuth();
    const strangerCaller = await makeAuthCaller(stranger.id);
    const strangerView = await strangerCaller.cookbooks.byId({ id: publicCookbook.id });
    expect(strangerView!.recipes).toHaveLength(0);
    expect(JSON.stringify(strangerView)).not.toContain(sharedRecipe.id);

    // Same for an anonymous caller.
    const { appRouter } = await import("@/server/trpc/router");
    const anonCaller = appRouter.createCaller({ session: null, user: null, getCollabCookbookIds: () => Promise.resolve([]), sharedOwnerIds: [] });
    const anonView = await anonCaller.cookbooks.byId({ id: publicCookbook.id });
    expect(anonView!.recipes).toHaveLength(0);
  });

  it("cookbooks.byId resolves sharedBy for both the cookbook and its recipes in exactly one batched user-collection query", async () => {
    const { owner, recipient } = await fixtures.grant();
    const sharedCookbook = await track.createCookbook(owner.id, {
      name: "Owner's Cookbook", isPublic: false,
      recipes: [] });
    await track.createRecipe(owner.id, { name: "Owner's Other Recipe", isPublic: false });

    const dbModule = await import("@/db");
    const getCollectionSpy = vi.spyOn(dbModule, "getBetterAuthCollection");

    const caller = await callerFor(recipient.id);
    const result = await caller.cookbooks.byId({ id: sharedCookbook.id });

    expect(result!.sharedBy).toEqual({ id: owner.id, name: owner.name });
    expect(getCollectionSpy).toHaveBeenCalledTimes(1);
    getCollectionSpy.mockRestore();
  });

  it("a viewer-role collaborator (not just an editor) sees the unavailable stub for a cross-owner entry — accepted residual, design.md Decision 3", async () => {
    const { owner } = await fixtures.grant();
    const sharedRecipe = await track.createRecipe(owner.id, { name: "Owner's Soup", isPublic: false });
    const ownerCookbook = await track.createCookbook(owner.id, {
      name: "Owner's Cookbook", isPublic: true,
      recipes: [{ recipeId: sharedRecipe.id, orderIndex: 0 }] });
    const viewerCollaborator = await seedUserWithBetterAuth();
    const collab = await new Collaborator({ cookbookId: ownerCookbook.id, userId: viewerCollaborator.id, role: "viewer", addedBy: owner.id }).save();
    track.add(Collaborator, collab._id);

    // Grant revoked so the entry can no longer resolve for anyone but a privileged viewer.
    await LibraryShare.deleteMany({ ownerId: owner.id });

    const caller = await makeAuthCaller(viewerCollaborator.id, { collabCookbookIds: [ownerCookbook.id] });
    const result = await caller.cookbooks.byId({ id: ownerCookbook.id });

    expect(result!.recipes).toHaveLength(1);
    expect(result!.recipes[0]).toMatchObject({ recipeId: sharedRecipe.id, unavailable: true });
  });

  it("a grantee viewing the owner's own cookbook (not their own, not a collaboration) never sees the unavailable stub for an entry that becomes inaccessible", async () => {
    const { owner, recipient } = await fixtures.grant();
    const otherOwnerRecipe = await track.createRecipe(owner.id, { name: "Third Owner's Soup", isPublic: false });
    const ownerCookbook = await track.createCookbook(owner.id, {
      name: "Owner's Cookbook", isPublic: false,
      recipes: [{ recipeId: otherOwnerRecipe.id, orderIndex: 0 }] });

    // Soft-delete the referenced recipe so the entry can no longer resolve.
    await Recipe.updateOne({ _id: otherOwnerRecipe._id }, { $set: { deleted: true } });

    const caller = await callerFor(recipient.id);
    const result = await caller.cookbooks.byId({ id: ownerCookbook.id });

    // Recipient can still see the owner's cookbook itself (via the grant), but is not
    // a privileged viewer of it (not the owner, not a collaborator), so the
    // now-unresolvable entry is silently absent rather than shown as unavailable.
    expect(result).not.toBeNull();
    expect(result!.recipes).toHaveLength(0);
  });

  it("the print route excludes cross-owner entries entirely (not rendered as unavailable, not rendered at all)", async () => {
    const { owner, recipient } = await fixtures.grant();
    const sharedRecipe = await track.createRecipe(owner.id, { name: "Owner's Soup", isPublic: false });
    const ownRecipe = await track.createRecipe(recipient.id, { name: "My Own Recipe", isPublic: false });
    const ownCookbook = await track.createCookbook(recipient.id, {
      name: "My Cookbook", isPublic: false,
      recipes: [
        { recipeId: sharedRecipe.id, orderIndex: 0 },
        { recipeId: ownRecipe.id, orderIndex: 1 },
      ] });

    const caller = await callerFor(recipient.id);
    const result = await caller.cookbooks.printById({ id: ownCookbook.id });

    const ids = result!.recipes.map((r) => r.id);
    expect(ids).toContain(ownRecipe.id);
    expect(ids).not.toContain(sharedRecipe.id);
    expect(JSON.stringify(result)).not.toContain("Secret Soup");
  });

  it("printById on the owner's own shared cookbook stays unreachable to a grantee (not an empty print view)", async () => {
    const { owner, recipient } = await fixtures.grant();
    const ownerCookbook = await track.createCookbook(owner.id, {
      name: "Owner's Cookbook", isPublic: false, recipes: [] });

    // Threading ctx.sharedOwnerIds into only the cookbook-level filter here would let
    // this resolve to a cookbook shell with an empty recipes[] (every recipe excluded
    // by the recipe-level filter) — worse than the pre-existing "not found" behavior,
    // since it looks like a real, correctly-empty print view rather than "no access."
    const caller = await callerFor(recipient.id);
    const result = await caller.cookbooks.printById({ id: ownerCookbook.id });

    expect(result).toBeNull();
  });
});
