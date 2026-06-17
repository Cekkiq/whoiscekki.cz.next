"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { 
  markNotificationRead, 
  markAllNotificationsRead, 
  deleteNotification, 
  clearReadNotifications 
} from "@/lib/actions/notifications";
import { 
  Bell, 
  MessageSquare, 
  UserPlus, 
  UserCheck, 
  FileText, 
  Shield, 
  Megaphone, 
  Trash2, 
  CheckCheck, 
  Clock, 
  ExternalLink 
} from "lucide-react";
import Link from "next/link";

interface NotificationItem {
  id: string;
  userId: string;
  senderId: string | null;
  type: string;
  title: string;
  content: string;
  link: string | null;
  isRead: boolean;
  createdAt: Date | string;
  sender?: {
    username: string | null;
    name: string | null;
    avatarUrl: string | null;
  } | null;
}

interface NotificationsListProps {
  initialNotifications: NotificationItem[];
}

type FilterType = "ALL" | "CHAT" | "SOCIAL" | "FILE_SHARED" | "SECURITY" | "SYSTEM";

export default function NotificationsList({ initialNotifications }: NotificationsListProps) {
  const router = useRouter();
  const [filter, setFilter] = useState<FilterType>("ALL");
  const [isPending, startTransition] = useTransition();

  const handleMarkAsRead = (id: string) => {
    startTransition(async () => {
      await markNotificationRead(id);
      router.refresh();
    });
  };

  const handleMarkAllRead = () => {
    startTransition(async () => {
      await markAllNotificationsRead();
      router.refresh();
    });
  };

  const handleDelete = (id: string) => {
    startTransition(async () => {
      await deleteNotification(id);
      router.refresh();
    });
  };

  const handleClearHistory = () => {
    startTransition(async () => {
      await clearReadNotifications();
      router.refresh();
    });
  };

  // Filter logic
  const filteredNotifications = initialNotifications.filter(n => {
    if (filter === "ALL") return true;
    if (filter === "SOCIAL") {
      return n.type === "FRIEND_REQUEST" || n.type === "FOLLOW";
    }
    return n.type === filter;
  });

  const unreadCount = initialNotifications.filter(n => !n.isRead).length;

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case "CHAT":
      case "MENTION":
      case "REPLY":
        return <MessageSquare className="w-4 h-4 text-primary" />;
      case "FRIEND_REQUEST":
        return <UserPlus className="w-4 h-4 text-green-500" />;
      case "FOLLOW":
        return <UserCheck className="w-4 h-4 text-purple-500" />;
      case "FILE_SHARED":
        return <FileText className="w-4 h-4 text-blue-400" />;
      case "SECURITY":
        return <Shield className="w-4 h-4 text-red-500" />;
      case "SYSTEM":
        return <Megaphone className="w-4 h-4 text-neutral-600" />;
      default:
        return <Bell className="w-4 h-4 text-neutral-500" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Action Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white border border-neutral-200 rounded-apple-lg p-6">
        <div>
          <h3 className="text-lg font-semibold text-black flex items-center gap-2">
            Inbox
            {unreadCount > 0 && (
              <span className="bg-primary text-white text-[11px] font-bold px-2 py-0.5 rounded-full">
                {unreadCount} new
              </span>
            )}
          </h3>
          <p className="text-xs text-neutral-500 mt-0.5">
            Real-time activity alerts and system log notifications.
          </p>
        </div>
        <div className="flex space-x-3 w-full sm:w-auto">
          {unreadCount > 0 && (
            <button
              onClick={handleMarkAllRead}
              disabled={isPending}
              className="flex-1 sm:flex-initial bg-neutral-100 hover:bg-neutral-200 text-black border border-neutral-200 text-xs font-semibold rounded-apple-pill px-4 py-2 transition-all active:scale-[0.98] flex items-center justify-center space-x-1.5 cursor-pointer disabled:opacity-50"
            >
              <CheckCheck className="w-3.5 h-3.5" />
              <span>Mark all as read</span>
            </button>
          )}
          <button
            onClick={handleClearHistory}
            disabled={isPending}
            className="flex-1 sm:flex-initial bg-white hover:bg-red-50 text-red-600 border border-neutral-200 hover:border-red-200 text-xs font-semibold rounded-apple-pill px-4 py-2 transition-all active:scale-[0.98] flex items-center justify-center space-x-1.5 cursor-pointer disabled:opacity-50"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear history</span>
          </button>
        </div>
      </div>

      {/* Tabs Filter */}
      <div className="flex overflow-x-auto pb-1 border-b border-neutral-200 scrollbar-none gap-2">
        {(["ALL", "CHAT", "SOCIAL", "FILE_SHARED", "SECURITY", "SYSTEM"] as FilterType[]).map((tab) => (
          <button
            key={tab}
            onClick={() => setFilter(tab)}
            className={`text-xs font-semibold px-4 py-2 rounded-apple-pill border transition-all whitespace-nowrap cursor-pointer ${
              filter === tab
                ? "bg-black text-white border-black"
                : "bg-white text-neutral-600 border-neutral-200 hover:border-neutral-300"
            }`}
          >
            {tab === "ALL" ? "All Activity" : tab.replace("_", " ")}
          </button>
        ))}
      </div>

      {/* Notifications Listing */}
      <div className="bg-white border border-neutral-200 rounded-apple-lg overflow-hidden divide-y divide-neutral-100">
        {filteredNotifications.length > 0 ? (
          filteredNotifications.map((notif) => (
            <div 
              key={notif.id} 
              className={`p-5 flex items-start justify-between gap-4 transition-colors ${
                !notif.isRead ? "bg-primary/[0.02] font-medium" : "bg-white"
              }`}
            >
              <div className="flex gap-4 items-start">
                <div className="p-2.5 rounded-full bg-neutral-50 border border-neutral-200 flex-shrink-0 mt-0.5">
                  {getNotificationIcon(notif.type)}
                </div>
                
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h4 className={`text-sm text-black ${!notif.isRead ? "font-semibold" : "font-normal"}`}>
                      {notif.title}
                    </h4>
                    {!notif.isRead && (
                      <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                    )}
                  </div>
                  
                  <p className="text-xs text-neutral-600 leading-relaxed max-w-2xl">
                    {notif.content}
                  </p>

                  <div className="flex items-center space-x-3 pt-1 text-[11px] text-neutral-400">
                    <span className="flex items-center space-x-1">
                      <Clock className="w-3 h-3" />
                      <span>{new Date(notif.createdAt).toLocaleString()}</span>
                    </span>

                    {notif.link && (
                      <Link 
                        href={notif.link}
                        className="text-primary hover:underline flex items-center space-x-0.5 font-semibold"
                      >
                        <span>View Details</span>
                        <ExternalLink className="w-2.5 h-2.5" />
                      </Link>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                {!notif.isRead && (
                  <button
                    onClick={() => handleMarkAsRead(notif.id)}
                    title="Mark as read"
                    className="p-1.5 text-neutral-400 hover:text-black rounded-apple-xs hover:bg-neutral-50 cursor-pointer"
                  >
                    <CheckCheck className="w-4 h-4" />
                  </button>
                )}
                <button
                  onClick={() => handleDelete(notif.id)}
                  title="Delete notification"
                  className="p-1.5 text-neutral-400 hover:text-red-600 rounded-apple-xs hover:bg-red-50 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))
        ) : (
          <div className="p-12 text-center space-y-3">
            <Bell className="w-8 h-8 text-neutral-300 mx-auto" />
            <h4 className="text-sm font-semibold text-neutral-800">Clear Inbox</h4>
            <p className="text-xs text-neutral-500 max-w-xs mx-auto">
              You do not have any notifications matching this filter criteria at the moment.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
