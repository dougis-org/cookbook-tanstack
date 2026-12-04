// @vitest-environment node
import { describe, it, expect, vi, afterEach } from "vitest";
import { Meal, Course, Preparation } from "@/db/models";
import { createCleanupTracker } from "@/test-helpers/cleanup";
import { uniqueSlug } from "@/test-helpers/unique";

vi.mock("@/lib/auth", () => ({ auth: { api: { getSession: vi.fn() } } }));

const track = createCleanupTracker();
afterEach(() => track.cleanup());

describe.each(["meals", "courses", "preparations"] as const)(
  "%s.list",
  (routerName) => {
    const ModelMap = {
      meals: Meal,
      courses: Course,
      preparations: Preparation,
    } as const;

    const createTax = async (fields: { name: string; slug: string }) => {
      const doc = await new ModelMap[routerName](fields).save();
      track.add(ModelMap[routerName], doc._id);
      return doc;
    };

    const fieldMap = {
      meals: "mealIds",
      courses: "courseIds",
      preparations: "preparationIds",
    } as const;

    it("includes an inserted row in the result with a string id field", async () => {
      const slug = uniqueSlug(`${routerName}-single`);
      await createTax({ name: "Breakfast", slug });

      const { appRouter } = await import("@/server/trpc/router");
      const caller = appRouter.createCaller({ session: null, user: null, getCollabCookbookIds: () => Promise.resolve([]), sharedOwnerIds: [] });
      const result = await (
        caller[routerName] as { list: () => Promise<unknown[]> }
      ).list();

      expect(result).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ name: "Breakfast", slug }),
        ]),
      );
      // Each item must have a string `id` (mapped from MongoDB _id) so that
      // the recipes filter chips can use it as a URL search parameter.
      for (const item of result as { id?: unknown }[]) {
        expect(typeof item.id).toBe("string");
      }
    });

    it("includes all inserted rows in the result", async () => {
      const slugA = uniqueSlug(`${routerName}-alpha`);
      const slugB = uniqueSlug(`${routerName}-beta`);
      await createTax({ name: "Alpha", slug: slugA });
      await createTax({ name: "Beta", slug: slugB });

      const { appRouter } = await import("@/server/trpc/router");
      const caller = appRouter.createCaller({ session: null, user: null, getCollabCookbookIds: () => Promise.resolve([]), sharedOwnerIds: [] });
      const result = await (
        caller[routerName] as { list: () => Promise<unknown[]> }
      ).list();

      expect(result).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ slug: slugA }),
          expect.objectContaining({ slug: slugB }),
        ]),
      );
    });

    it("returns an array (route is publicly accessible without auth)", async () => {
      const { appRouter } = await import("@/server/trpc/router");
      const caller = appRouter.createCaller({ session: null, user: null, getCollabCookbookIds: () => Promise.resolve([]), sharedOwnerIds: [] });
      const result = await (
        caller[routerName] as { list: () => Promise<unknown[]> }
      ).list();
      expect(Array.isArray(result)).toBe(true);
    });

    it("includes recipeCount=0 when no recipes reference the taxonomy item", async () => {
      const slug = uniqueSlug(`${routerName}-noref`);
      await createTax({ name: "Unused", slug });

      const { appRouter } = await import("@/server/trpc/router");
      const caller = appRouter.createCaller({ session: null, user: null, getCollabCookbookIds: () => Promise.resolve([]), sharedOwnerIds: [] });
      const result = await (
        caller[routerName] as {
          list: () => Promise<{ slug: string; recipeCount: number }[]>;
        }
      ).list();
      const inserted = result.find((r) => r.slug === slug);
      expect(typeof inserted?.recipeCount).toBe("number");
      expect(inserted?.recipeCount).toBe(0);
    });

    it("counts recipes that reference the taxonomy item", async () => {
      const slug = uniqueSlug(`${routerName}-ref`);
      const taxDoc = await createTax({
        name: "Referenced",
        slug,
      });
      const user = await track.createUser();

      await track.createRecipe(user.id, {
        name: "R1",
        [fieldMap[routerName]]: [taxDoc._id],
      });
      await track.createRecipe(user.id, {
        name: "R2",
        [fieldMap[routerName]]: [taxDoc._id],
      });

      const { appRouter } = await import("@/server/trpc/router");
      const caller = appRouter.createCaller({ session: null, user: null, getCollabCookbookIds: () => Promise.resolve([]), sharedOwnerIds: [] });
      const result = await (
        caller[routerName] as {
          list: () => Promise<{ slug: string; recipeCount: number }[]>;
        }
      ).list();

      const inserted = result.find((r) => r.slug === slug);
      expect(inserted?.recipeCount).toBe(2);
    });

    it("T2.6 — taxonomy count excludes pending recipes in public context", async () => {
      const slug = uniqueSlug(`${routerName}-pending`);
      const taxDoc = await createTax({ name: "T2.6 Test", slug });
      const user = await track.createUser();

      // Published recipe with this taxonomy
      await track.createRecipe(user.id, {
        name: "Published Recipe",
        [fieldMap[routerName]]: [taxDoc._id],
      });

      // Pending recipe with same taxonomy — should NOT be counted
      await track.createRecipe(user.id, {
        name: "Pending Recipe",
        pendingVerification: true,
        [fieldMap[routerName]]: [taxDoc._id],
      });

      const { appRouter } = await import("@/server/trpc/router");
      const caller = appRouter.createCaller({ session: null, user: null, getCollabCookbookIds: () => Promise.resolve([]), sharedOwnerIds: [] });
      const result = await (
        caller[routerName] as {
          list: () => Promise<{ slug: string; recipeCount: number }[]>;
        }
      ).list();

      const inserted = result.find((r) => r.slug === slug);
      // Only the published recipe should count
      expect(inserted?.recipeCount).toBe(1);
    });
  },
);
