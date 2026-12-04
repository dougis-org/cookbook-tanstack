// @vitest-environment node
import { describe, it, expect, afterEach } from "vitest";
import { Types } from "mongoose";
import { createCleanupTracker } from "@/test-helpers/cleanup";
import { Notification } from "@/db/models";
import {
  makeAuthCaller,
  makeAnonCaller,
} from "./test-helpers";

const track = createCleanupTracker();
afterEach(() => track.cleanup());

// Create a notification and register it for scoped cleanup.
async function addNotification(fields: Record<string, unknown>) {
  const doc = await new Notification(fields).save();
  track.add(Notification, doc._id);
  return doc;
}

describe("notifications tRPC router", () => {
  it("rejects unauthorized access for unreadCount, list, and markRead", async () => {
    const caller = await makeAnonCaller();
    await expect(caller.notifications.unreadCount()).rejects.toThrow("UNAUTHORIZED");
    await expect(caller.notifications.list()).rejects.toThrow("UNAUTHORIZED");
    await expect(caller.notifications.markRead({ id: new Types.ObjectId().toString() })).rejects.toThrow("UNAUTHORIZED");
  });

  it("returns correct count in unreadCount query", async () => {
    const user = await track.createUser();
    const sender = await track.createUser();
    const caller = await makeAuthCaller(user.id, { email: user.email });

    // Count should start at 0
    const initialCount = await caller.notifications.unreadCount();
    expect(initialCount).toBe(0);

    // Create two unread notifications and one read notification
    await addNotification({
      userId: new Types.ObjectId(user.id),
      senderId: new Types.ObjectId(sender.id),
      type: "collaboration_invited",
      read: false,
    });

    await addNotification({
      userId: new Types.ObjectId(user.id),
      senderId: new Types.ObjectId(sender.id),
      type: "recipe_added",
      read: false,
    });

    await addNotification({
      userId: new Types.ObjectId(user.id),
      senderId: new Types.ObjectId(sender.id),
      type: "recipe_removed",
      read: true,
    });

    const newCount = await caller.notifications.unreadCount();
    expect(newCount).toBe(2);
  });

  it("lists the 10 most recent notifications with populated sender details", async () => {
    const user = await track.createUser();
    const senderObj = await track.createUser();
    const caller = await makeAuthCaller(user.id, { email: user.email });

    const senderId = new Types.ObjectId(senderObj.id);
    const userId = new Types.ObjectId(user.id);

    // Create 12 notifications
    for (let i = 0; i < 12; i++) {
      await addNotification({
        userId,
        senderId,
        type: "recipe_added",
        data: {
          cookbookTitle: `Cookbook ${i}`,
        },
        // Stagger the creation time
        createdAt: new Date(Date.now() + i * 1000),
      });
    }

    const list = await caller.notifications.list();
    expect(list).toHaveLength(10);
    
    // Sorted by createdAt descending, so index 0 is Cookbook 11
    expect(list[0].data?.cookbookTitle).toBe("Cookbook 11");
    expect(list[9].data?.cookbookTitle).toBe("Cookbook 2");

    // Verify populated sender details
    expect(list[0].sender).toBeDefined();
    expect(list[0].sender.id).toBe(senderObj.id);
    expect(list[0].sender.name).toBe(senderObj.name);
    expect(list[0].sender.email).toBe(senderObj.email);
  });

  it("marks a specific notification as read", async () => {
    const user = await track.createUser();
    const sender = await track.createUser();
    const caller = await makeAuthCaller(user.id, { email: user.email });

    const notification = await addNotification({
      userId: new Types.ObjectId(user.id),
      senderId: new Types.ObjectId(sender.id),
      type: "collaboration_invited",
      read: false,
    });

    const updated = await caller.notifications.markRead({ id: notification._id.toString() });
    expect(updated.success).toBe(true);

    const dbDoc = await Notification.findById(notification._id);
    expect(dbDoc?.read).toBe(true);
  });

  it("marks all notifications as read if no ID is passed", async () => {
    const user = await track.createUser();
    const sender = await track.createUser();
    const caller = await makeAuthCaller(user.id, { email: user.email });

    await addNotification({
      userId: new Types.ObjectId(user.id),
      senderId: new Types.ObjectId(sender.id),
      type: "collaboration_invited",
      read: false,
    });

    await addNotification({
      userId: new Types.ObjectId(user.id),
      senderId: new Types.ObjectId(sender.id),
      type: "recipe_added",
      read: false,
    });

    const updated = await caller.notifications.markRead({});
    expect(updated.success).toBe(true);

    const unreadCount = await Notification.countDocuments({ userId: new Types.ObjectId(user.id), read: false });
    expect(unreadCount).toBe(0);
  });
});
