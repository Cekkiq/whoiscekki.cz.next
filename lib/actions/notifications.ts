"use server";

import { db } from "../db";
import { auth } from "../auth";
import { revalidatePath } from "next/cache";

// 1. Get user notifications
export async function getNotifications(filter?: string) {
  try {
    const session = await auth();
    if (!session || !session.user || !session.user.id) {
      return { error: "Unauthorized.", notifications: [] };
    }

    const userId = session.user.id;
    const whereClause: any = { userId };

    if (filter && filter !== "ALL") {
      whereClause.type = filter;
    }

    const notifications = await db.notification.findMany({
      where: whereClause,
      orderBy: { createdAt: "desc" },
      include: {
        sender: {
          select: {
            username: true,
            name: true,
            avatarUrl: true
          }
        }
      }
    });

    return { notifications };
  } catch (error) {
    console.error("getNotifications error:", error);
    return { error: "Failed to load notifications.", notifications: [] };
  }
}

// 2. Mark single notification as read
export async function markNotificationRead(id: string) {
  try {
    const session = await auth();
    if (!session || !session.user || !session.user.id) {
      return { error: "Unauthorized." };
    }

    await db.notification.updateMany({
      where: { id, userId: session.user.id },
      data: { isRead: true }
    });

    revalidatePath("/notifications");
    return { success: "Notification marked as read." };
  } catch (error) {
    console.error("markNotificationRead error:", error);
    return { error: "Failed to update notification." };
  }
}

// 3. Mark all notifications as read
export async function markAllNotificationsRead() {
  try {
    const session = await auth();
    if (!session || !session.user || !session.user.id) {
      return { error: "Unauthorized." };
    }

    await db.notification.updateMany({
      where: { userId: session.user.id, isRead: false },
      data: { isRead: true }
    });

    revalidatePath("/notifications");
    return { success: "All notifications marked as read." };
  } catch (error) {
    console.error("markAllNotificationsRead error:", error);
    return { error: "Failed to update notifications." };
  }
}

// 4. Delete notification
export async function deleteNotification(id: string) {
  try {
    const session = await auth();
    if (!session || !session.user || !session.user.id) {
      return { error: "Unauthorized." };
    }

    await db.notification.deleteMany({
      where: { id, userId: session.user.id }
    });

    revalidatePath("/notifications");
    return { success: "Notification deleted." };
  } catch (error) {
    console.error("deleteNotification error:", error);
    return { error: "Failed to delete notification." };
  }
}

// 5. Clear read notification history
export async function clearReadNotifications() {
  try {
    const session = await auth();
    if (!session || !session.user || !session.user.id) {
      return { error: "Unauthorized." };
    }

    await db.notification.deleteMany({
      where: { userId: session.user.id, isRead: true }
    });

    revalidatePath("/notifications");
    return { success: "Cleared notification history." };
  } catch (error) {
    console.error("clearReadNotifications error:", error);
    return { error: "Failed to clear notifications." };
  }
}

// 6. Get unread notifications count
export async function getUnreadNotificationsCount() {
  try {
    const session = await auth();
    if (!session || !session.user || !session.user.id) {
      return 0;
    }

    return await db.notification.count({
      where: { userId: session.user.id, isRead: false }
    });
  } catch (error) {
    console.error("getUnreadNotificationsCount error:", error);
    return 0;
  }
}
