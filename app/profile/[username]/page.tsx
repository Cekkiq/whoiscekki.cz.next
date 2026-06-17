import React from "react";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { notFound } from "next/navigation";
import Link from "next/link";
import { toggleFollowUser, sendFriendRequest, removeFriend } from "@/lib/actions/social";
import { 
  User as UserIcon, 
  Calendar, 
  Activity, 
  ShieldAlert, 
  Globe, 
  MessageSquare, 
  UserPlus, 
  UserCheck, 
  UserMinus, 
  FileText, 
  HardDrive, 
  Users 
} from "lucide-react";

interface ProfilePageProps {
  params: Promise<{
    username: string;
  }>;
}

export default async function ProfilePage({ params }: ProfilePageProps) {
  const { username } = await params;
  const session = await auth();
  const currentUserId = session?.user?.id;

  // Search case-insensitively for the username
  const user = await db.user.findFirst({
    where: {
      username: {
        equals: username
      }
    },
    include: {
      followers: true,
      following: true,
      files: true,
      conversationMembers: true,
    }
  });

  if (!user) {
    // Check in memory as a fallback for lowercase
    const allUsers = await db.user.findMany({
      include: {
        followers: true,
        following: true,
        files: true,
        conversationMembers: true,
      }
    });
    const foundUser = allUsers.find(u => u.username?.toLowerCase() === username.toLowerCase());
    if (!foundUser) {
      notFound();
    }
    return renderProfile(foundUser, currentUserId);
  }

  return renderProfile(user, currentUserId);
}

async function renderProfile(user: any, currentUserId?: string) {
  // Check friendship status if privacy ViewProfile is set to FRIENDS
  let isFriend = false;
  let hasPendingRequest = false;
  let requestSentByUs = false;

  if (currentUserId) {
    const friendReq = await db.friendRequest.findFirst({
      where: {
        OR: [
          { senderId: currentUserId, receiverId: user.id },
          { senderId: user.id, receiverId: currentUserId }
        ]
      }
    });

    if (friendReq) {
      isFriend = friendReq.status === "ACCEPTED";
      hasPendingRequest = friendReq.status === "PENDING";
      requestSentByUs = friendReq.senderId === currentUserId;
    }
  }

  const isOwner = currentUserId === user.id;

  // Apply privacy constraints
  const canView = 
    user.privacyWhoCanViewProfile === "EVERYONE" ||
    isOwner ||
    (user.privacyWhoCanViewProfile === "FRIENDS" && isFriend);

  if (!canView) {
    return (
      <div className="min-h-[80vh] flex flex-col items-center justify-center bg-white text-black p-6">
        <div className="max-w-md text-center space-y-4">
          <ShieldAlert className="w-12 h-12 mx-auto text-neutral-400" />
          <h2 className="text-2xl font-semibold tracking-tight text-black">Private Profile</h2>
          <p className="text-sm text-neutral-500">
            @{user.username || "user"}&apos;s profile is private. You must be friends to view their details.
          </p>
          {currentUserId && !isFriend && !hasPendingRequest && (
            <form action={async () => {
              "use server";
              await sendFriendRequest(user.id);
            }}>
              <button
                type="submit"
                className="bg-black hover:bg-neutral-800 text-white font-medium text-xs px-4 py-2 rounded-apple-pill cursor-pointer"
              >
                Send Friend Request
              </button>
            </form>
          )}
          {hasPendingRequest && (
            <span className="inline-block text-xs font-semibold text-neutral-500 bg-neutral-100 px-3 py-1.5 rounded-apple-pill border border-neutral-200">
              {requestSentByUs ? "Friend Request Pending" : "Wants to be Friends (Check Account)"}
            </span>
          )}
          <div className="pt-4">
            <Link href="/" className="text-primary hover:underline text-xs font-medium">
              Return Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Parse social links if present
  let socials: { github?: string; twitter?: string; website?: string } = {};
  if (user.socialLinks) {
    try {
      socials = JSON.parse(user.socialLinks);
    } catch (e) {
      // fallback if stored as text
    }
  }

  const isFollowing = currentUserId 
    ? user.followers.some((f: any) => f.followerId === currentUserId)
    : false;

  // Status colors
  const statusColors: Record<string, string> = {
    ONLINE: "bg-green-500",
    IDLE: "bg-amber-500",
    DND: "bg-red-500",
    OFFLINE: "bg-neutral-400"
  };

  const statusLabel: Record<string, string> = {
    ONLINE: "Online",
    IDLE: "Idle",
    DND: "Do Not Disturb",
    OFFLINE: "Offline"
  };

  const isOnline = user.status !== "OFFLINE" && new Date(user.lastActiveAt).getTime() > Date.now() - 5 * 60 * 1000;
  const activeStatus = isOnline ? user.status : "OFFLINE";

  const badgeList = user.badges ? user.badges.split(",").filter(Boolean) : [user.role];

  return (
    <div className="min-h-screen bg-white text-black pb-20">
      {/* Banner */}
      <div 
        className="w-full h-48 md:h-64 relative bg-neutral-100 border-b border-neutral-200"
        style={user.bannerUrl ? { backgroundImage: `url(${user.bannerUrl})`, backgroundSize: "cover", backgroundPosition: "center" } : undefined}
      >
        {!user.bannerUrl && (
          <div className="absolute inset-0 bg-gradient-to-r from-neutral-200 to-neutral-300" />
        )}
      </div>

      {/* Main Content Area */}
      <div className="max-w-5xl mx-auto px-6 relative">
        {/* Avatar Area offset */}
        <div className="absolute -top-16 md:-top-24 left-6 flex items-end space-x-6">
          <div className="relative w-32 h-32 md:w-40 md:h-40">
            <div className="w-full h-full rounded-full border-4 border-white bg-neutral-200 overflow-hidden shadow-xs flex items-center justify-center">
              {user.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img 
                  src={user.avatarUrl} 
                  alt={user.name || user.username || ""} 
                  className="w-full h-full object-cover"
                />
              ) : (
                <UserIcon className="w-16 h-16 text-neutral-400" />
              )}
            </div>
            {/* Status dot (outside overflow-hidden border container) */}
            {user.onlineStatusVisibility && (
              <div 
                className={`absolute bottom-1 right-1 md:bottom-2 md:right-2 w-5 h-5 rounded-full border-2 border-white z-10 ${statusColors[activeStatus] || "bg-neutral-400"}`} 
                title={statusLabel[activeStatus] || "Offline"}
              />
            )}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex justify-end space-x-3 pt-4 h-16 items-center">
          {currentUserId && !isOwner && (
            <>
              {/* Follow Button */}
              <form action={async () => {
                "use server";
                await toggleFollowUser(user.id);
              }}>
                <button
                  type="submit"
                  className={`font-semibold text-xs px-4 py-2 rounded-apple-pill cursor-pointer transition-all ${
                    isFollowing 
                      ? "bg-neutral-100 hover:bg-neutral-200 text-black border border-neutral-300" 
                      : "bg-primary hover:bg-primary-focus text-white"
                  }`}
                >
                  {isFollowing ? "Following" : "Follow"}
                </button>
              </form>

              {/* Friend Button */}
              {isFriend ? (
                <form action={async () => {
                  "use server";
                  await removeFriend(user.id);
                }}>
                  <button
                    type="submit"
                    className="bg-neutral-100 hover:bg-red-50 text-red-600 border border-neutral-300 font-semibold text-xs px-4 py-2 rounded-apple-pill cursor-pointer flex items-center space-x-1.5"
                  >
                    <UserMinus className="w-3.5 h-3.5" />
                    <span>Remove Friend</span>
                  </button>
                </form>
              ) : hasPendingRequest ? (
                <span className="bg-neutral-50 border border-neutral-200 text-neutral-500 font-semibold text-xs px-4 py-2 rounded-apple-pill">
                  {requestSentByUs ? "Request Pending" : "Check Notifications"}
                </span>
              ) : (
                <form action={async () => {
                  "use server";
                  await sendFriendRequest(user.id);
                }}>
                  <button
                    type="submit"
                    className="bg-black hover:bg-neutral-800 text-white font-semibold text-xs px-4 py-2 rounded-apple-pill cursor-pointer flex items-center space-x-1.5"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>Add Friend</span>
                  </button>
                </form>
              )}

              {/* Direct Message Shortcut */}
              <Link
                href={`/chat?dm=${user.id}`}
                className="bg-neutral-900 hover:bg-black text-white font-semibold text-xs px-4 py-2 rounded-apple-pill flex items-center space-x-1.5 transition-all"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>Message</span>
              </Link>
            </>
          )}

          {isOwner && (
            <Link
              href="/account/manage"
              className="bg-neutral-100 hover:bg-neutral-200 text-black border border-neutral-300 font-semibold text-xs px-4 py-2 rounded-apple-pill transition-all"
            >
              Edit Profile
            </Link>
          )}
        </div>

        {/* Profile Info Details */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pt-8">
          {/* Column 1: Identity & Socials */}
          <div className="md:col-span-2 space-y-6">
            <div>
              <div className="flex items-center space-x-3">
                <h1 className="text-3xl font-semibold tracking-tight text-black">
                  {user.name || user.username}
                </h1>
                <div className="flex space-x-1">
                  {badgeList.map((badge: string) => (
                    <span 
                      key={badge} 
                      className="text-[10px] font-bold tracking-wider uppercase bg-primary/10 text-primary px-2 py-0.5 rounded-sm"
                    >
                      {badge}
                    </span>
                  ))}
                </div>
              </div>
              <p className="text-sm text-neutral-500 font-mono mt-0.5">
                @{user.username}
              </p>
            </div>

            {/* Biography */}
            <div className="bg-white border border-neutral-200 rounded-apple-lg p-6 space-y-3">
              <h3 className="text-sm font-semibold uppercase tracking-wider text-black">
                Biography
              </h3>
              <p className="text-sm text-neutral-800 leading-relaxed whitespace-pre-line">
                {user.bio || "No biography provided yet."}
              </p>
            </div>

            {/* Statistics Row */}
            <div className="grid grid-cols-3 gap-4">
              <div className="bg-white border border-neutral-200 rounded-apple-lg p-4 text-center">
                <FileText className="w-5 h-5 mx-auto text-neutral-400 mb-1" />
                <span className="block text-xl font-semibold text-black">
                  {user.files.length}
                </span>
                <span className="text-[10px] text-neutral-500 font-bold uppercase tracking-wider">
                  Files Shared
                </span>
              </div>

              <div className="bg-white border border-neutral-200 rounded-apple-lg p-4 text-center">
                <HardDrive className="w-5 h-5 mx-auto text-neutral-400 mb-1" />
                <span className="block text-xl font-semibold text-black">
                  {user.fileStorageUsed} MB
                </span>
                <span className="text-[10px] text-neutral-500 font-bold uppercase tracking-wider">
                  Storage Used
                </span>
              </div>

              <div className="bg-white border border-neutral-200 rounded-apple-lg p-4 text-center">
                <Users className="w-5 h-5 mx-auto text-neutral-400 mb-1" />
                <span className="block text-xl font-semibold text-black">
                  {user.followers.length}
                </span>
                <span className="text-[10px] text-neutral-500 font-bold uppercase tracking-wider">
                  Followers
                </span>
              </div>
            </div>
          </div>

          {/* Column 2: Details Sidebar */}
          <div className="space-y-6">
            {/* Meta Card */}
            <div className="bg-neutral-50 border border-neutral-200 rounded-apple-lg p-6 space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-black border-b border-neutral-200 pb-2">
                User Details
              </h3>
              
              <div className="space-y-3">
                <div className="flex items-center text-xs text-neutral-600 space-x-2">
                  <Calendar className="w-4 h-4 text-neutral-400" />
                  <span>Joined {new Date(user.createdAt).toLocaleDateString("en-US", { month: "long", year: "numeric" })}</span>
                </div>

                <div className="flex items-center text-xs text-neutral-600 space-x-2">
                  <Activity className="w-4 h-4 text-neutral-400" />
                  <span>
                    Last active: {new Date(user.lastActiveAt).toLocaleDateString()}
                  </span>
                </div>

                {user.onlineStatusVisibility && (
                  <div className="flex items-center text-xs space-x-2">
                    <span className={`w-2 h-2 rounded-full ${statusColors[activeStatus] || "bg-neutral-400"}`} />
                    <span className="font-medium text-neutral-800">
                      Currently {statusLabel[activeStatus]}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Social Links */}
            <div className="bg-white border border-neutral-200 rounded-apple-lg p-6 space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-black border-b border-neutral-200 pb-2">
                Social Networks
              </h3>

              <div className="space-y-3">
                {socials.github ? (
                  <a 
                    href={`https://github.com/${socials.github.replace(/^@/, "")}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center space-x-3 text-xs text-neutral-700 hover:text-black transition-colors"
                  >
                    <svg className="w-4 h-4 text-neutral-500 hover:text-black flex-shrink-0" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12"/>
                    </svg>
                    <span>github.com/{socials.github.replace(/^@/, "")}</span>
                  </a>
                ) : null}

                {socials.twitter ? (
                  <a 
                    href={`https://twitter.com/${socials.twitter.replace(/^@/, "")}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center space-x-3 text-xs text-neutral-700 hover:text-black transition-colors"
                  >
                    <svg className="w-4 h-4 text-neutral-500 hover:text-black flex-shrink-0" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                    </svg>
                    <span>twitter.com/{socials.twitter.replace(/^@/, "")}</span>
                  </a>
                ) : null}

                {socials.website ? (
                  <a 
                    href={socials.website.startsWith("http") ? socials.website : `https://${socials.website}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center space-x-3 text-xs text-neutral-700 hover:text-black transition-colors"
                  >
                    <Globe className="w-4 h-4" />
                    <span>{socials.website}</span>
                  </a>
                ) : null}

                {!socials.github && !socials.twitter && !socials.website && (
                  <p className="text-xs text-neutral-400">No social networks linked.</p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
