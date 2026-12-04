// @vitest-environment node
import { describe, it, expect, afterEach } from "vitest";
import { Types } from "mongoose";
import { createCleanupTracker } from "@/test-helpers/cleanup";
import { Collaborator } from "@/db/models";

const track = createCleanupTracker();
afterEach(() => track.cleanup());

async function create(fields: ConstructorParameters<typeof Collaborator>[0]) {
  const doc = await new Collaborator(fields).save();
  track.add(Collaborator, doc._id);
  return doc;
}

function makeIds() {
  return {
    cookbookId: new Types.ObjectId(),
    userId: new Types.ObjectId(),
    addedBy: new Types.ObjectId(),
  };
}

describe("Collaborator model — schema validation", () => {
  it("saves a valid collaborator with role 'editor'", async () => {
    const { cookbookId, userId, addedBy } = makeIds();
    const doc = await create({ cookbookId, userId, role: "editor", addedBy });
    expect(doc.role).toBe("editor");
  });

  it("saves a valid collaborator with role 'viewer'", async () => {
    const { cookbookId, userId, addedBy } = makeIds();
    const doc = await create({ cookbookId, userId, role: "viewer", addedBy });
    expect(doc.role).toBe("viewer");
  });

  it("rejects an invalid role value", async () => {
    const { cookbookId, userId, addedBy } = makeIds();
    const doc = new Collaborator({ cookbookId, userId, role: "admin", addedBy });
    await expect(doc.save()).rejects.toThrow();
  });

  it("requires cookbookId", async () => {
    const { userId, addedBy } = makeIds();
    const doc = new Collaborator({ userId, role: "editor", addedBy });
    await expect(doc.save()).rejects.toThrow();
  });

  it("requires userId", async () => {
    const { cookbookId, addedBy } = makeIds();
    const doc = new Collaborator({ cookbookId, role: "viewer", addedBy });
    await expect(doc.save()).rejects.toThrow();
  });

  it("sets addedAt to a date by default", async () => {
    const { cookbookId, userId, addedBy } = makeIds();
    const doc = await create({ cookbookId, userId, role: "editor", addedBy });
    expect(doc.addedAt).toBeInstanceOf(Date);
  });

  it("defaults onboarded to false", async () => {
    const { cookbookId, userId, addedBy } = makeIds();
    const doc = await create({ cookbookId, userId, role: "editor", addedBy });
    expect(doc.onboarded).toBe(false);
  });

  it("saves an explicit onboarded value", async () => {
    const { cookbookId, userId, addedBy } = makeIds();
    const doc = await create({ cookbookId, userId, role: "editor", addedBy, onboarded: true });
    expect(doc.onboarded).toBe(true);
  });
});

describe("Collaborator model — unique constraint", () => {
  it("throws on duplicate cookbookId + userId pair", async () => {
    await Collaborator.init(); // ensure the unique index is built before asserting on it
    const { cookbookId, userId, addedBy } = makeIds();
    await create({ cookbookId, userId, role: "editor", addedBy });
    const dup = new Collaborator({ cookbookId, userId, role: "viewer", addedBy });
    await expect(dup.save()).rejects.toMatchObject({ code: 11000 });
  });

  it("allows same userId on different cookbooks", async () => {
    const { userId, addedBy } = makeIds();
    const cb1 = new Types.ObjectId();
    const cb2 = new Types.ObjectId();
    await create({ cookbookId: cb1, userId, role: "editor", addedBy });
    const doc = await create({ cookbookId: cb2, userId, role: "viewer", addedBy });
    expect(doc.cookbookId.toString()).toBe(cb2.toString());
  });

  it("allows same cookbookId with different userIds", async () => {
    const { cookbookId, addedBy } = makeIds();
    const u1 = new Types.ObjectId();
    const u2 = new Types.ObjectId();
    await create({ cookbookId, userId: u1, role: "editor", addedBy });
    const doc = await create({ cookbookId, userId: u2, role: "viewer", addedBy });
    expect(doc.userId.toString()).toBe(u2.toString());
  });
});
