// @vitest-environment node
import { describe, it, expect, vi, afterEach } from "vitest";
import { Source } from "@/db/models";
import { createCleanupTracker } from "@/test-helpers/cleanup";
import { uniqueId, uniqueSlug } from "@/test-helpers/unique";

const track = createCleanupTracker();
afterEach(() => track.cleanup());

/** Insert a source WITHOUT a slug (bypasses Mongoose required validation) and track it. */
async function insertUnslugged(name: string) {
  const res = await Source.collection.insertOne({ name, createdAt: new Date(), updatedAt: new Date() });
  track.add(Source, res.insertedId);
  return res.insertedId;
}

/**
 * The "personal" source is a singleton reference row. Remember whether it existed so
 * we only remove it afterwards if this test created it.
 */
async function trackPersonalIfCreatedHere(existedBefore: boolean) {
  if (existedBefore) return;
  const doc = await Source.findOne({ slug: "personal" });
  if (doc) track.add(Source, doc._id);
}

async function verifyPersonalSource() {
  const doc = await Source.findOne({ slug: "personal" });
  expect(doc).not.toBeNull();
  expect(doc?.name).toBe("Personal");
}

describe("Source model — slug field", () => {
  it("TC-1.1 — slug is required: save without slug rejects with ValidatorError", async () => {
    await expect(
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      new Source({ name: "Test Source" } as any).save(),
    ).rejects.toMatchObject({
      errors: { slug: { kind: "required" } },
    });
  });

  it("TC-1.2 — slug uniqueness: duplicate slug rejects with duplicate key error", async () => {
    await Source.init(); // ensure the unique index is built before asserting on it
    const slug = uniqueSlug("bon-appetit");
    await track.createSource({ name: `Bon Appetit ${slug}`, slug });
    await expect(
      new Source({ name: `Bon Appetit 2 ${slug}`, slug }).save(),
    ).rejects.toMatchObject({ code: 11000 });
  });

  it("TC-1.3 — slug index exists", async () => {
    await Source.init(); // ensure Mongoose has built indexes before inspecting
    const indexes = await Source.collection.indexes();
    const slugIndex = indexes.find((idx) => "slug" in idx.key);
    expect(slugIndex).toBeDefined();
    expect(slugIndex).toMatchObject({ unique: true });
  });
});

describe("backfillSourceSlugs()", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("TC-2.1 — derives slug from name", async () => {
    // Insert without slug via raw collection to bypass Mongoose required validation
    const id = uniqueId();
    await insertUnslugged(`Bon Appetit ${id}`);

    const { backfillSourceSlugs } = await import("@/db/seeds/sources");
    await backfillSourceSlugs();

    const doc = await Source.findOne({ name: `Bon Appetit ${id}` });
    expect(doc?.slug).toBe(`bon-appetit-${id}`);
  });

  it("TC-2.2 — .com source name produces run-together slug", async () => {
    const id = uniqueId();
    await insertUnslugged(`allrecipies.com ${id}`);

    const { backfillSourceSlugs } = await import("@/db/seeds/sources");
    await backfillSourceSlugs();

    const doc = await Source.findOne({ name: `allrecipies.com ${id}` });
    expect(doc?.slug).toBe(`allrecipiescom-${id}`);
  });

  it("TC-2.3 — special characters slugified correctly", async () => {
    const id = uniqueId();
    const names = [`C&H Sugar ${id}`, `Baker's ${id}`, `Dad (Massenburg) ${id}`];
    for (const name of names) await insertUnslugged(name);

    const { backfillSourceSlugs } = await import("@/db/seeds/sources");
    await backfillSourceSlugs();

    const docs = await Source.find({ name: { $in: names } }).lean();
    const slugs = docs.map((d) => d.slug).sort();
    expect(slugs).toContain(`ch-sugar-${id}`);
    expect(slugs).toContain(`bakers-${id}`);
    expect(slugs).toContain(`dad-massenburg-${id}`);
  });

  it("TC-2.4 — idempotent: running twice leaves slug unchanged", async () => {
    const id = uniqueId();
    await insertUnslugged(`Bon Appetit ${id}`);

    const { backfillSourceSlugs } = await import("@/db/seeds/sources");
    await backfillSourceSlugs();
    const after1 = await Source.findOne({ name: `Bon Appetit ${id}` });
    const slug1 = after1?.slug;
    expect(slug1).toBe(`bon-appetit-${id}`);

    await backfillSourceSlugs();
    const after2 = await Source.findOne({ name: `Bon Appetit ${id}` });
    expect(after2?.slug).toBe(slug1);
  });

  it("TC-2.5 — skips already-slugged documents", async () => {
    // One document already has a slug
    const id = uniqueId();
    await track.createSource({ name: `Pre-Slugged ${id}`, slug: `pre-slugged-${id}` });
    // One without
    await insertUnslugged(`No Slug Yet ${id}`);

    const { backfillSourceSlugs } = await import("@/db/seeds/sources");
    await backfillSourceSlugs();

    const preSlug = await Source.findOne({ name: `Pre-Slugged ${id}` });
    expect(preSlug?.slug).toBe(`pre-slugged-${id}`);

    const newSlug = await Source.findOne({ name: `No Slug Yet ${id}` });
    expect(newSlug?.slug).toBe(`no-slug-yet-${id}`);
  });

  it("TC-2.6 — logs warning when zero documents need updating", async () => {
    const warnSpy = vi.spyOn(console, "warn");

    const { backfillSourceSlugs } = await import("@/db/seeds/sources");
    await backfillSourceSlugs();

    expect(warnSpy).toHaveBeenCalledWith(
      expect.stringContaining("no un-slugged documents found"),
    );
  });
});

describe("seedSources()", () => {
  it("TC-3.1 — Verify seedSources() inserts a Source document with slug: 'personal' and name: 'Personal' when the database is empty", async () => {
    const { seedSources } = await import("@/db/seeds/sources");

    // "personal" is a singleton reference row: shared-mode runs may already have it.
    const existedBefore = !!(await Source.exists({ slug: "personal" }));

    await seedSources();
    await trackPersonalIfCreatedHere(existedBefore);

    expect(await Source.countDocuments({ slug: "personal" })).toBe(1);
    await verifyPersonalSource();
  });

  it("TC-3.2 — Verify seedSources() is idempotent", async () => {
    const { seedSources } = await import("@/db/seeds/sources");

    const existedBefore = !!(await Source.exists({ slug: "personal" }));

    await seedSources();
    await seedSources();
    await seedSources();
    await trackPersonalIfCreatedHere(existedBefore);

    const count = await Source.countDocuments({ slug: "personal" });
    expect(count).toBe(1);

    const docs = await Source.find({ slug: "personal" });
    expect(docs.length).toBe(1);
    expect(docs[0].name).toBe("Personal");
  });
});

describe("db:seed Integration", () => {
  it("TC-4.1 — Verify running the full db:seed entrypoint seeds the Personal source correctly", async () => {
    const existedBefore = !!(await Source.exists({ slug: "personal" }));

    // Use a dynamic import to get the main function and run it
    const { main } = await import("@/db/seeds/index");
    await main();
    await trackPersonalIfCreatedHere(existedBefore);

    await verifyPersonalSource();
  });
});

