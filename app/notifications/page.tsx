import React from "react";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { redirect } from "next/navigation";
import NotificationsList from "./NotificationsList";

export const dynamic = "force-dynamic";

export default async function NotificationsPage() {
  const session = await auth();

  if (!session || !session.user || !session.user.id) {
    redirect("/auth/login");
  }

  // Fetch all user notifications from the DB
  const notifications = await db.notification.findMany({
    where: {
      userId: session.user.id
    },
    include: {
      sender: {
        select: {
          username: true,
          name: true,
          avatarUrl: true
        }
      }
    },
    orderBy: {
      createdAt: "desc"
    }
  });

  return (
    <div className="min-h-screen bg-white text-black pb-16">
      <div className="max-w-6xl mx-auto px-6 pt-8 space-y-8">
        {/* Header */}
        <div className="border-b border-neutral-200 pb-6">
          <h2 className="text-3xl font-semibold tracking-tight text-black">
            Notification Center
          </h2>
          <p className="text-sm text-neutral-500 mt-1">
            Stay updated with comments, mentions, shares, social networks, and system security alerts.
          </p>
        </div>

        {/* Notifications List */}
        <NotificationsList initialNotifications={JSON.parse(JSON.stringify(notifications))} />
      </div>
    </div>
  );
}
