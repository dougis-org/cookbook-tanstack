// @vitest-environment node
import { describe, it, expect, vi, afterEach } from "vitest";
import { Source } from "@/db/models";
import { createCleanupTracker } from "@/test-helpers/cleanup";
import { uniqueId } from "@/test-helpers/unique";
import { makeAnonCaller, makeAuthCaller } from "./test-helpers";

vi.mock("@/lib/auth", () => ({ auth: { api: { getSession: vi.fn() } } }));

const track = createCleanupTracker();
afterEach(() => track.cleanup());

async function assertSourceRecipeCount(
  sourceName: string,
  expectedCount: number,
) {
  const caller = await makeAnonCaller();
  const result = await caller.sources.list();
  const inserted = result.find((s) => s.name === sourceName);
  expect(inserted).toBeDefined();
  expect(inserted?.recipeCount).toBe(expectedCount);
}

// ─── sources.list ─────────────────────────────────────────────────────────────

describe("sources.list", () => {
  it("returns an array (publicly accessible without auth)", async () => {
    const caller = await makeAnonCaller();
    expect(Array.isArray(await caller.sources.list())).toBe(true);
  });

  it("includes a newly inserted source", async () => {
    const id = uniqueId();
    await track.createSource({ name: `ListSource-${id}`, slug: `list-source-${id}` });
    const caller = await makeAnonCaller();
    const result = await caller.sources.list();
    expect(result).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ name: `ListSource-${id}`, slug: `list-source-${id}` }),
      ]),
    );
  });

  it("includes recipeCount=0 when no recipes reference the source", async () => {
    const id = uniqueId();
    await track.createSource({ name: `NoRefSource-${id}`, slug: `no-ref-source-${id}` });
    const caller = await makeAnonCaller();
    const result = await caller.sources.list();
    for (const item of result) {
      expect(typeof item.recipeCount).toBe("number");
    }
    const inserted = result.find((s) => s.name === `NoRefSource-${id}`);
    expect(inserted?.recipeCount).toBe(0);
    expect(inserted?.slug).toBe(`no-ref-source-${id}`);
  });

  it("counts recipes that reference the source", async () => {
    const id = uniqueId();
    const source = await track.createSource({ name: `RefSource-${id}`, slug: `ref-source-${id}` });
    const user = await track.createUser();
    await track.createRecipe(user.id, { name: "R1", sourceId: source._id });
    await track.createRecipe(user.id, { name: "R2", sourceId: source._id });

    await assertSourceRecipeCount(`RefSource-${id}`, 2);
  });
});

// ─── sources.listPage ─────────────────────────────────────────────────────────

describe("sources.listPage", () => {
  it("returns a full first page of 100 items sorted by name with nextCursor 100 when more than 100 sources exist", async () => {
    const id = uniqueId();
    await Promise.all(
      Array.from({ length: 105 }, (_, i) =>
        track.createSource({
          name: `Page-${id}-${String(i).padStart(3, "0")}`,
          slug: `page-${id}-${i}`,
        }),
      ),
    );
    const caller = await makeAnonCaller();
    const result = await caller.sources.listPage({ cursor: 0 });
    expect(result.items).toHaveLength(100);
    const names = result.items.map((s) => s.name);
    expect(names).toEqual([...names].sort());
    expect(result.nextCursor).toBe(100);
  });

  it.each([
    { total: 3, limit: 100 },
    { total: 5, limit: 5 },
  ])(
    "with $total own sources and limit $limit, returns a name-sorted page of at most limit items and a nextCursor consistent with the global count",
    async ({ total, limit }) => {
      const id = uniqueId();
      await Promise.all(
        Array.from({ length: total }, (_, i) =>
          track.createSource({
            name: `Page-${id}-${String(i).padStart(3, "0")}`,
            slug: `page-${id}-${i}`,
          }),
        ),
      );
      const caller = await makeAnonCaller();
      const before = await Source.countDocuments();
      const result = await caller.sources.listPage({ cursor: 0, limit });
      const after = await Source.countDocuments();
      expect(result.items.length).toBeLessThanOrEqual(limit);
      const names = result.items.map((s) => s.name);
      expect(names).toEqual([...names].sort());
      // Exact check only when no other test changed the source count meanwhile.
      if (before === after) {
        expect(result.items).toHaveLength(Math.min(before, limit));
        expect(result.nextCursor).toBe(before > limit ? limit : null);
      }
    },
  );

  it.each([
    { cursor: -1, limit: undefined },
    { cursor: 0, limit: 101 },
  ])("rejects invalid pagination input (cursor=$cursor, limit=$limit)", async ({ cursor, limit }) => {
    const caller = await makeAnonCaller();
    await expect(
      caller.sources.listPage(limit === undefined ? { cursor } : { cursor, limit }),
    ).rejects.toThrow();
  });
});

// ─── sources.search ───────────────────────────────────────────────────────────

describe("sources.search", () => {
  it("returns sources matching query (case-insensitive partial match)", async () => {
    const id = uniqueId();
    await track.createSource({ name: `BonAppetit-${id}`, slug: `bon-appetit-${id}` });
    await track.createSource({ name: `NewYorkTimes-${id}`, slug: `new-york-times-${id}` });
    const caller = await makeAnonCaller();
    const result = await caller.sources.search({ query: `bonappetit-${id}` });
    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({ name: `BonAppetit-${id}`, slug: `bon-appetit-${id}` });
  });

  it("returns empty array when no sources match", async () => {
    const caller = await makeAnonCaller();
    expect(
      await caller.sources.search({ query: `no-such-source-${uniqueId()}` }),
    ).toEqual([]);
  });

  it("returns up to the validated limit (default 100), sorted by name ascending", async () => {
    const id = uniqueId();
    await Promise.all(
      Array.from({ length: 15 }, (_, i) =>
        track.createSource({ name: `SearchLimit-${id}-${i}`, slug: `search-limit-${id}-${i}` }),
      ),
    );
    const caller = await makeAnonCaller();
    const result = await caller.sources.search({ query: `SearchLimit-${id}` });
    expect(result.length).toBe(15);
    expect(result.length).toBeLessThanOrEqual(100);
    const names = result.map((s) => s.name);
    expect(names).toEqual([...names].sort());
  });

  it("respects an explicit limit lower than the total matches", async () => {
    const id = uniqueId();
    await Promise.all(
      Array.from({ length: 15 }, (_, i) =>
        track.createSource({ name: `SearchCap-${id}-${i}`, slug: `search-cap-${id}-${i}` }),
      ),
    );
    const caller = await makeAnonCaller();
    const result = await caller.sources.search({
      query: `SearchCap-${id}`,
      limit: 5,
    });
    expect(result).toHaveLength(5);
  });

  it.each([
    { query: "", limit: undefined },
    { query: "x".repeat(256), limit: undefined },
    { query: "a", limit: 0 },
    { query: "a", limit: 101 },
  ])("rejects invalid search input (query length=$query.length, limit=$limit)", async ({ query, limit }) => {
    const caller = await makeAnonCaller();
    await expect(
      caller.sources.search(limit === undefined ? { query } : { query, limit }),
    ).rejects.toThrow();
  });
});

// ─── sources.byId ─────────────────────────────────────────────────────────────

describe("sources.byId", () => {
  it("returns the source by id with the slug", async () => {
    const id = uniqueId();
    const source = await track.createSource({ name: `ByIdSource-${id}`, slug: `by-id-source-${id}` });
    const caller = await makeAnonCaller();
    const result = await caller.sources.byId({ id: source._id.toString() });
    expect(result).toBeDefined();
    expect(result).toMatchObject({
      id: source._id.toString(),
      name: `ByIdSource-${id}`,
      slug: `by-id-source-${id}`,
    });
  });

  it("returns null when source is not found", async () => {
    const caller = await makeAnonCaller();
    const result = await caller.sources.byId({ id: "000000000000000000000000" });
    expect(result).toBeNull();
  });
});

// ─── sources.create ──────────────────────────────────────────────────────────

describe("sources.create", () => {
  it("rejects unauthenticated requests", async () => {
    const caller = await makeAnonCaller();
    await expect(caller.sources.create({ name: "Test" })).rejects.toThrow(
      "UNAUTHORIZED",
    );
  });

  it.each([
    [false, "My Cookbook"],
    [true, "Web Source"],
  ])(
    "creates source (with url: %s) and returns the record",
    async (withUrl, baseName) => {
      const user = await track.createUser();
      const caller = await makeAuthCaller(user.id);
      const name = `${baseName} ${uniqueId()}`;
      const input = withUrl ? { name, url: "https://example.com" } : { name };
      const result = await caller.sources.create(input);
      track.add(Source, result.id);
      expect(result).toMatchObject(input);
      expect(result.id).toEqual(expect.any(String));
    },
  );

  it("returns CONFLICT when a source with the same slugified name already exists", async () => {
    const user = await track.createUser();
    const caller = await makeAuthCaller(user.id);
    const name = `Bon Appetit ${uniqueId()}`;
    const created = await caller.sources.create({ name });
    track.add(Source, created.id);
    await expect(
      caller.sources.create({ name }),
    ).rejects.toThrow("A source with this slug already exists");
  });
});
