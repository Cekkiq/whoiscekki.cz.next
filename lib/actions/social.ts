"use server";

import { db } from "../db";
import { auth } from "../auth";
import { revalidatePath } from "next/cache";

// 1. Follow / Unfollow User
export async function toggleFollowUser(targetUserId: string) {
  try {
    const session = await auth();
    if (!session || !session.user || !session.user.id) {
      return { error: "Unauthorized." };
    }

    const currentUserId = session.user.id;
    if (currentUserId === targetUserId) {
      return { error: "You cannot follow yourself." };
    }

    // Check if already following
    const existingFollow = await db.follow.findUnique({
      where: {
        followerId_followingId: {
          followerId: currentUserId,
          followingId: targetUserId
        }
      }
    });

    const currentUser = await db.user.findUnique({
      where: { id: currentUserId },
      select: { username: true }
    });

    if (existingFollow) {
      // Unfollow
      await db.follow.delete({
        where: { id: existingFollow.id }
      });
      revalidatePath(`/profile/${targetUserId}`);
      return { success: "Unfollowed user successfully.", followed: false };
    } else {
      // Follow
      await db.follow.create({
        data: {
          followerId: currentUserId,
          followingId: targetUserId
        }
      });

      // Create notification
      const targetUser = await db.user.findUnique({
        where: { id: targetUserId },
        select: { notifyFollow: true }
      });

      if (targetUser?.notifyFollow) {
        await db.notification.create({
          data: {
            userId: targetUserId,
            senderId: currentUserId,
            type: "FOLLOW",
            title: "New Follower",
            content: `@${currentUser?.username || "Someone"} started following you.`,
            link: `/profile/${currentUser?.username || ""}`
          }
        });
      }

      revalidatePath(`/profile/${targetUserId}`);
      return { success: "Followed user successfully.", followed: true };
    }
  } catch (error) {
    console.error("toggleFollowUser error:", error);
    return { error: "Failed to perform follow action." };
  }
}

// 2. Send Friend Request
export async function sendFriendRequest(targetUserId: string) {
  try {
    const session = await auth();
    if (!session || !session.user || !session.user.id) {
      return { error: "Unauthorized." };
    }

    const currentUserId = session.user.id;
    if (currentUserId === targetUserId) {
      return { error: "You cannot add yourself as a friend." };
    }

    // Check if they are already friends
    const existingFriendship1 = await db.friendRequest.findFirst({
      where: {
        OR: [
          { senderId: currentUserId, receiverId: targetUserId, status: "ACCEPTED" },
          { senderId: targetUserId, receiverId: currentUserId, status: "ACCEPTED" }
        ]
      }
    });

    if (existingFriendship1) {
      return { error: "You are already friends." };
    }

    // Check if there is already a pending request
    const existingRequest = await db.friendRequest.findFirst({
      where: {
        OR: [
          { senderId: currentUserId, receiverId: targetUserId },
          { senderId: targetUserId, receiverId: currentUserId }
        ]
      }
    });

    if (existingRequest) {
      if (existingRequest.status === "PENDING") {
        if (existingRequest.senderId === currentUserId) {
          return { error: "Friend request already sent and pending." };
        } else {
          // Auto-accept if they sent a request to us
          await db.friendRequest.update({
            where: { id: existingRequest.id },
            data: { status: "ACCEPTED" }
          });
          return { success: "Friend request accepted automatically!", accepted: true };
        }
      } else if (existingRequest.status === "REJECTED") {
        // Re-open request if previously rejected
        await db.friendRequest.update({
          where: { id: existingRequest.id },
          data: { senderId: currentUserId, receiverId: targetUserId, status: "PENDING" }
        });
      }
    } else {
      // Create new request
      await db.friendRequest.create({
        data: {
          senderId: currentUserId,
          receiverId: targetUserId,
          status: "PENDING"
        }
      });
    }

    // Send notification to recipient
    const currentUser = await db.user.findUnique({
      where: { id: currentUserId },
      select: { username: true }
    });

    const targetUser = await db.user.findUnique({
      where: { id: targetUserId },
      select: { notifyFriend: true }
    });

    if (targetUser?.notifyFriend) {
      await db.notification.create({
        data: {
          userId: targetUserId,
          senderId: currentUserId,
          type: "FRIEND_REQUEST",
          title: "New Friend Request",
          content: `@${currentUser?.username || "Someone"} sent you a friend request.`,
          link: `/account/manage`
        }
      });
    }

    revalidatePath(`/profile/${targetUserId}`);
    return { success: "Friend request sent." };
  } catch (error) {
    console.error("sendFriendRequest error:", error);
    return { error: "Failed to send friend request." };
  }
}

// 3. Respond to Friend Request
export async function respondToFriendRequest(requestId: string, accept: boolean) {
  try {
    const session = await auth();
    if (!session || !session.user || !session.user.id) {
      return { error: "Unauthorized." };
    }

    const currentUserId = session.user.id;

    const request = await db.friendRequest.findUnique({
      where: { id: requestId }
    });

    if (!request || request.receiverId !== currentUserId) {
      return { error: "Friend request not found or not for you." };
    }

    if (accept) {
      await db.friendRequest.update({
        where: { id: requestId },
        data: { status: "ACCEPTED" }
      });

      // Send notification to sender
      const currentUser = await db.user.findUnique({
        where: { id: currentUserId },
        select: { username: true }
      });

      const senderUser = await db.user.findUnique({
        where: { id: request.senderId },
        select: { notifyFriend: true }
      });

      if (senderUser?.notifyFriend) {
        await db.notification.create({
          data: {
            userId: request.senderId,
            senderId: currentUserId,
            type: "FRIEND_REQUEST",
            title: "Friend Request Accepted",
            content: `@${currentUser?.username || "Someone"} accepted your friend request.`,
            link: `/profile/${currentUser?.username || ""}`
          }
        });
      }

      revalidatePath("/account/manage");
      return { success: "Friend request accepted." };
    } else {
      // Reject request
      await db.friendRequest.update({
        where: { id: requestId },
        data: { status: "REJECTED" }
      });

      revalidatePath("/account/manage");
      return { success: "Friend request declined." };
    }
  } catch (error) {
    console.error("respondToFriendRequest error:", error);
    return { error: "Failed to respond to friend request." };
  }
}

// 4. Remove Friend
export async function removeFriend(friendId: string) {
  try {
    const session = await auth();
    if (!session || !session.user || !session.user.id) {
      return { error: "Unauthorized." };
    }

    const currentUserId = session.user.id;

    // Delete friendship request
    await db.friendRequest.deleteMany({
      where: {
        OR: [
          { senderId: currentUserId, receiverId: friendId, status: "ACCEPTED" },
          { senderId: friendId, receiverId: currentUserId, status: "ACCEPTED" }
        ]
      }
    });

    revalidatePath(`/profile/${friendId}`);
    revalidatePath("/account/manage");
    return { success: "Friend removed." };
  } catch (error) {
    console.error("removeFriend error:", error);
    return { error: "Failed to remove friend." };
  }
}
