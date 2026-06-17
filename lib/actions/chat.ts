"use server";

import { db } from "../db";
import { auth } from "../auth";
import { revalidatePath } from "next/cache";
import crypto from "crypto";

// 1. Get all conversations for the current user
export async function getConversations() {
  try {
    const session = await auth();
    if (!session || !session.user || !session.user.id) {
      return { error: "Unauthorized.", conversations: [] };
    }

    const userId = session.user.id;

    // Fetch conversation memberships
    const memberships = await db.conversationMember.findMany({
      where: { 
        userId,
        isDeleted: false
      },
      include: {
        conversation: {
          include: {
            members: {
              include: {
                user: {
                  select: {
                    id: true,
                    username: true,
                    name: true,
                    avatarUrl: true,
                    status: true,
                    onlineStatusVisibility: true,
                    lastActiveAt: true
                  }
                }
              }
            },
            messages: {
              orderBy: { createdAt: "desc" },
              take: 1,
              include: {
                sender: {
                  select: {
                    username: true,
                    name: true
                  }
                }
              }
            }
          }
        }
      }
    });

    const conversations = memberships.map((membership) => {
      const conv = membership.conversation;
      const otherMembers = conv.members.filter(m => m.userId !== userId);
      
      // Compute display name and avatar for DMs
      let name = conv.name;
      let avatarUrl = conv.avatarUrl;
      let onlineStatus = "OFFLINE";

      if (!conv.isGroup && otherMembers.length > 0) {
        const otherUser = otherMembers[0].user;
        name = otherUser.name || otherUser.username;
        avatarUrl = otherUser.avatarUrl;
        if (otherUser.onlineStatusVisibility) {
          const isOnline = otherUser.status !== "OFFLINE" && new Date(otherUser.lastActiveAt).getTime() > Date.now() - 5 * 60 * 1000;
          onlineStatus = isOnline ? otherUser.status : "OFFLINE";
        }
      }

      // Compute unread count
      // Find messages created after lastReadMessage was received, or count total if null
      const lastReadId = membership.lastReadMessageId;
      
      return {
        id: conv.id,
        isGroup: conv.isGroup,
        name: name || "Direct Message",
        avatarUrl,
        description: conv.description,
        inviteCode: conv.inviteCode,
        updatedAt: conv.updatedAt,
        lastMessage: conv.messages[0] || null,
        membersCount: conv.members.length,
        members: conv.members.map(m => ({
          userId: m.userId,
          username: m.user.username,
          name: m.user.name,
          avatarUrl: m.user.avatarUrl,
          role: m.role
        })),
        onlineStatus,
        lastReadMessageId: lastReadId,
        isPinned: membership.isPinned
      };
    });

    // Sort by isPinned first, then by latest message or updated date
    conversations.sort((a, b) => {
      if (a.isPinned && !b.isPinned) return -1;
      if (!a.isPinned && b.isPinned) return 1;

      const aTime = a.lastMessage ? new Date(a.lastMessage.createdAt).getTime() : new Date(a.updatedAt).getTime();
      const bTime = b.lastMessage ? new Date(b.lastMessage.createdAt).getTime() : new Date(b.updatedAt).getTime();
      return bTime - aTime;
    });

    return { conversations };
  } catch (error) {
    console.error("getConversations error:", error);
    return { error: "Failed to load chats.", conversations: [] };
  }
}

// 2. Get specific conversation details & history
export async function getConversation(conversationId: string) {
  try {
    const session = await auth();
    if (!session || !session.user || !session.user.id) {
      return { error: "Unauthorized." };
    }

    const userId = session.user.id;

    // Check membership
    const member = await db.conversationMember.findUnique({
      where: {
        conversationId_userId: {
          conversationId,
          userId
        }
      }
    });

    if (!member) {
      return { error: "You are not a member of this conversation." };
    }

    const conv = await db.conversation.findUnique({
      where: { id: conversationId },
      include: {
        members: {
          include: {
            user: {
              select: {
                id: true,
                username: true,
                name: true,
                avatarUrl: true,
                status: true,
                onlineStatusVisibility: true,
                lastActiveAt: true
              }
            }
          }
        },
        messages: {
          orderBy: { createdAt: "asc" },
          include: {
            sender: {
              select: {
                id: true,
                username: true,
                name: true,
                avatarUrl: true
              }
            },
            attachments: true,
            reactions: {
              include: {
                user: {
                  select: {
                    id: true,
                    username: true,
                    name: true
                  }
                }
              }
            },
            replyTo: {
              include: {
                sender: {
                  select: {
                    username: true,
                    name: true
                  }
                }
              }
            }
          }
        }
      }
    });

    if (!conv) {
      return { error: "Conversation not found." };
    }

    const otherMembers = conv.members.filter(m => m.userId !== userId);
    let name = conv.name;
    let avatarUrl = conv.avatarUrl;

    if (!conv.isGroup && otherMembers.length > 0) {
      const otherUser = otherMembers[0].user;
      name = otherUser.name || otherUser.username;
      avatarUrl = otherUser.avatarUrl;
    }

    return {
      conversation: {
        id: conv.id,
        isGroup: conv.isGroup,
        name: name || "Chat",
        avatarUrl,
        description: conv.description,
        inviteCode: conv.inviteCode,
        members: conv.members.map(m => ({
          userId: m.userId,
          username: m.user.username,
          name: m.user.name,
          avatarUrl: m.user.avatarUrl,
          role: m.role
        })),
        messages: conv.messages,
        role: member.role,
        isPinned: member.isPinned
      }
    };
  } catch (error) {
    console.error("getConversation error:", error);
    return { error: "Failed to load conversation history." };
  }
}

// 3. Create or open 1-to-1 DM
export async function createDM(targetUserId: string) {
  try {
    const session = await auth();
    if (!session || !session.user || !session.user.id) {
      return { error: "Unauthorized." };
    }

    const currentUserId = session.user.id;
    if (currentUserId === targetUserId) {
      return { error: "You cannot message yourself." };
    }

    // Check if DM already exists
    const existingDM = await db.conversation.findFirst({
      where: {
        isGroup: false,
        AND: [
          { members: { some: { userId: currentUserId } } },
          { members: { some: { userId: targetUserId } } }
        ]
      }
    });

    if (existingDM) {
      return { success: true, conversationId: existingDM.id };
    }

    // Create a new DM conversation
    const newConv = await db.conversation.create({
      data: {
        isGroup: false,
        members: {
          create: [
            { userId: currentUserId, role: "OWNER" },
            { userId: targetUserId, role: "MEMBER" }
          ]
        }
      }
    });

    return { success: true, conversationId: newConv.id };
  } catch (error) {
    console.error("createDM error:", error);
    return { error: "Failed to open direct message." };
  }
}

// 4. Create Group Chat
export async function createGroup(values: { name: string; description?: string; avatarUrl?: string }) {
  try {
    const session = await auth();
    if (!session || !session.user || !session.user.id) {
      return { error: "Unauthorized." };
    }

    const currentUserId = session.user.id;
    const inviteCode = crypto.randomBytes(4).toString("hex").toLowerCase(); // e.g. "x7a1"

    const newGroup = await db.conversation.create({
      data: {
        isGroup: true,
        name: values.name.trim(),
        description: values.description?.trim() || null,
        avatarUrl: values.avatarUrl || null,
        inviteCode,
        members: {
          create: [
            { userId: currentUserId, role: "OWNER" }
          ]
        }
      }
    });

    revalidatePath("/chat");
    return { success: "Group chat created successfully.", conversationId: newGroup.id };
  } catch (error) {
    console.error("createGroup error:", error);
    return { error: "Failed to create group chat." };
  }
}

// 5. Join Group via Invite Code
export async function joinGroupWithInvite(inviteCode: string) {
  try {
    const session = await auth();
    if (!session || !session.user || !session.user.id) {
      return { error: "Unauthorized." };
    }

    const userId = session.user.id;
    const cleanCode = inviteCode.trim().toLowerCase();

    const group = await db.conversation.findUnique({
      where: { inviteCode: cleanCode },
      include: { members: true }
    });

    if (!group) {
      return { error: "Invalid invite code or group does not exist." };
    }

    // Check if already a member
    const alreadyMember = group.members.some(m => m.userId === userId);
    if (alreadyMember) {
      return { success: "You are already a member.", conversationId: group.id };
    }

    // Join
    await db.conversationMember.create({
      data: {
        conversationId: group.id,
        userId,
        role: "MEMBER"
      }
    });

    revalidatePath("/chat");
    return { success: "Joined group chat successfully.", conversationId: group.id };
  } catch (error) {
    console.error("joinGroupWithInvite error:", error);
    return { error: "Failed to join group." };
  }
}

// 6. Send Message (supporting attachments, replies, mentions)
export async function sendMessage(values: {
  conversationId: string;
  content: string;
  replyToId?: string;
  attachments?: { fileName: string; fileSize: number; fileUrl: string; mimeType: string }[];
}) {
  try {
    const session = await auth();
    if (!session || !session.user || !session.user.id) {
      return { error: "Unauthorized." };
    }

    const currentUserId = session.user.id;
    const { conversationId, content, replyToId, attachments } = values;

    // Verify membership
    const member = await db.conversationMember.findUnique({
      where: {
        conversationId_userId: {
          conversationId,
          userId: currentUserId
        }
      }
    });

    if (!member) {
      return { error: "Not authorized to send messages here." };
    }

    // Create Message
    const message = await db.message.create({
      data: {
        conversationId,
        senderId: currentUserId,
        content: content.trim(),
        replyToId: replyToId || null,
        attachments: attachments ? {
          create: attachments.map(att => ({
            fileName: att.fileName,
            fileSize: att.fileSize,
            fileUrl: att.fileUrl,
            mimeType: att.mimeType
          }))
        } : undefined
      },
      include: {
        sender: {
          select: {
            username: true,
            name: true
          }
        }
      }
    });

    // Update conversation updatedAt timestamp to sort it
    await db.conversation.update({
      where: { id: conversationId },
      data: { updatedAt: new Date() }
    });

    // Reset isDeleted to false for all conversation members so the chat reappears in their inboxes
    await db.conversationMember.updateMany({
      where: { conversationId },
      data: { isDeleted: false }
    });

    // Update sender's read receipt instantly
    await db.conversationMember.update({
      where: {
        conversationId_userId: {
          conversationId,
          userId: currentUserId
        }
      },
      data: {
        lastReadMessageId: message.id
      }
    });

    // Handle Mentions: Regex scan `@username`
    const mentionRegex = /@([a-zA-Z0-9_\.]+)/g;
    let match;
    const mentionedUsernames = new Set<string>();
    while ((match = mentionRegex.exec(content)) !== null) {
      mentionedUsernames.add(match[1].toLowerCase());
    }

    const currentUser = await db.user.findUnique({
      where: { id: currentUserId },
      select: { username: true }
    });

    // Create chat notification for other members (if their settings permit)
    const members = await db.conversationMember.findMany({
      where: {
        conversationId,
        NOT: { userId: currentUserId }
      },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            notifyChat: true,
            notifyMention: true
          }
        }
      }
    });

    for (const mb of members) {
      const isMentioned = mb.user.username && mentionedUsernames.has(mb.user.username.toLowerCase());
      
      if (isMentioned && mb.user.notifyMention) {
        // Create Mention notification
        await db.notification.create({
          data: {
            userId: mb.userId,
            senderId: currentUserId,
            type: "CHAT",
            title: "Mentioned in Chat",
            content: `@${currentUser?.username || "Someone"} mentioned you in a message.`,
            link: `/chat/${conversationId}`
          }
        });
      } else if (mb.user.notifyChat) {
        // Create Chat message notification
        await db.notification.create({
          data: {
            userId: mb.userId,
            senderId: currentUserId,
            type: "CHAT",
            title: "New Chat Message",
            content: `@${currentUser?.username || "Someone"} sent a message in chat.`,
            link: `/chat/${conversationId}`
          }
        });
      }
    }

    revalidatePath(`/chat/${conversationId}`);
    return { success: true, messageId: message.id };
  } catch (error) {
    console.error("sendMessage error:", error);
    return { error: "Failed to deliver message." };
  }
}

// 7. Edit Message
export async function editMessage(messageId: string, newContent: string) {
  try {
    const session = await auth();
    if (!session || !session.user || !session.user.id) {
      return { error: "Unauthorized." };
    }

    const userId = session.user.id;

    const msg = await db.message.findUnique({
      where: { id: messageId }
    });

    if (!msg || msg.senderId !== userId) {
      return { error: "You cannot edit this message." };
    }

    await db.message.update({
      where: { id: messageId },
      data: {
        content: newContent.trim(),
        isEdited: true
      }
    });

    revalidatePath(`/chat/${msg.conversationId}`);
    return { success: "Message updated." };
  } catch (error) {
    console.error("editMessage error:", error);
    return { error: "Failed to update message." };
  }
}

// 8. Delete Message (Mark as deleted in DB to preserve tree)
export async function deleteMessage(messageId: string) {
  try {
    const session = await auth();
    if (!session || !session.user || !session.user.id) {
      return { error: "Unauthorized." };
    }

    const userId = session.user.id;

    const msg = await db.message.findUnique({
      where: { id: messageId },
      include: {
        conversation: {
          include: {
            members: true
          }
        }
      }
    });

    if (!msg) {
      return { error: "Message not found." };
    }

    // Allowed to delete if sender or group OWNER
    const currentMember = msg.conversation.members.find(m => m.userId === userId);
    const isSender = msg.senderId === userId;
    const isOwner = currentMember?.role === "OWNER" || currentMember?.role === "ADMIN";

    if (!isSender && !isOwner) {
      return { error: "You are not authorized to delete this message." };
    }

    await db.message.update({
      where: { id: messageId },
      data: {
        content: "This message was deleted.",
        isDeleted: true
      }
    });

    revalidatePath(`/chat/${msg.conversationId}`);
    return { success: "Message deleted." };
  } catch (error) {
    console.error("deleteMessage error:", error);
    return { error: "Failed to delete message." };
  }
}

// 9. Toggle Message Reaction
export async function toggleMessageReaction(messageId: string, emoji: string) {
  try {
    const session = await auth();
    if (!session || !session.user || !session.user.id) {
      return { error: "Unauthorized." };
    }

    const userId = session.user.id;

    // Check if reaction already exists
    const existing = await db.messageReaction.findUnique({
      where: {
        messageId_userId_emoji: {
          messageId,
          userId,
          emoji
        }
      }
    });

    if (existing) {
      await db.messageReaction.delete({
        where: { id: existing.id }
      });
      return { success: "Reaction removed.", active: false };
    } else {
      await db.messageReaction.create({
        data: {
          messageId,
          userId,
          emoji
        }
      });
      return { success: "Reaction added.", active: true };
    }
  } catch (error) {
    console.error("toggleMessageReaction error:", error);
    return { error: "Failed to toggle reaction." };
  }
}

// 10. Mark Conversation Read Receipt
export async function markConversationAsRead(conversationId: string, messageId: string) {
  try {
    const session = await auth();
    if (!session || !session.user || !session.user.id) {
      return { error: "Unauthorized." };
    }

    await db.conversationMember.update({
      where: {
        conversationId_userId: {
          conversationId,
          userId: session.user.id
        }
      },
      data: {
        lastReadMessageId: messageId
      }
    });

    return { success: true };
  } catch (error) {
    console.error("markConversationAsRead error:", error);
    return { error: "Failed to update read receipt." };
  }
}

// 11. Manage Group Members (KICK, PROMOTE, DEMOTE)
export async function manageGroupMember(conversationId: string, targetUserId: string, action: "KICK" | "PROMOTE" | "DEMOTE") {
  try {
    const session = await auth();
    if (!session || !session.user || !session.user.id) {
      return { error: "Unauthorized." };
    }

    const currentUserId = session.user.id;

    // Get current member role and group details
    const callerMember = await db.conversationMember.findUnique({
      where: { conversationId_userId: { conversationId, userId: currentUserId } }
    });

    if (!callerMember || (callerMember.role !== "OWNER" && callerMember.role !== "ADMIN")) {
      return { error: "Not authorized to manage group members." };
    }

    const targetMember = await db.conversationMember.findUnique({
      where: { conversationId_userId: { conversationId, userId: targetUserId } }
    });

    if (!targetMember) {
      return { error: "Target member not found." };
    }

    // Check hierarchy: owner can manage admins/members, admin can only manage members.
    if (callerMember.role === "ADMIN" && targetMember.role !== "MEMBER") {
      return { error: "Admins cannot manage other Admins or Owners." };
    }

    if (action === "KICK") {
      await db.conversationMember.delete({
        where: { id: targetMember.id }
      });
      return { success: "Member kicked successfully." };
    } else if (action === "PROMOTE") {
      await db.conversationMember.update({
        where: { id: targetMember.id },
        data: { role: "ADMIN" }
      });
      return { success: "Member promoted to Admin." };
    } else if (action === "DEMOTE") {
      await db.conversationMember.update({
        where: { id: targetMember.id },
        data: { role: "MEMBER" }
      });
      return { success: "Member demoted to Member." };
    }

    return { error: "Invalid group manage action." };
  } catch (error) {
    console.error("manageGroupMember error:", error);
    return { error: "Failed to execute group action." };
  }
}

// 12. Regenerate Invite Code
export async function regenerateInviteCode(conversationId: string) {
  try {
    const session = await auth();
    if (!session || !session.user || !session.user.id) {
      return { error: "Unauthorized." };
    }

    const member = await db.conversationMember.findUnique({
      where: { conversationId_userId: { conversationId, userId: session.user.id } }
    });

    if (!member || (member.role !== "OWNER" && member.role !== "ADMIN")) {
      return { error: "Not authorized." };
    }

    const newCode = crypto.randomBytes(4).toString("hex").toLowerCase();
    await db.conversation.update({
      where: { id: conversationId },
      data: { inviteCode: newCode }
    });

    return { success: "Invite link regenerated.", inviteCode: newCode };
  } catch (error) {
    console.error("regenerateInviteCode error:", error);
    return { error: "Failed to generate new invite code." };
  }
}

// 13. Search users for DMs
export async function searchUsersToMessage(query: string) {
  try {
    const session = await auth();
    if (!session || !session.user || !session.user.id) {
      return { users: [] };
    }

    const currentUserId = session.user.id;
    const cleanQuery = query.trim().toLowerCase();

    if (!cleanQuery) return { users: [] };

    // Search users by name/username
    const users = await db.user.findMany({
      where: {
        AND: [
          { NOT: { id: currentUserId } },
          {
            OR: [
              { username: { contains: cleanQuery } },
              { name: { contains: cleanQuery } }
            ]
          }
        ]
      },
      select: {
        id: true,
        username: true,
        name: true,
        avatarUrl: true
      },
      take: 10
    });

    return { users };
  } catch (error) {
    console.error("searchUsersToMessage error:", error);
    return { users: [] };
  }
}

// 14. Update Group Settings (Name, Description, Avatar)
export async function updateGroupSettings(
  conversationId: string,
  values: { name: string; description?: string; avatarUrl?: string }
) {
  try {
    const session = await auth();
    if (!session || !session.user || !session.user.id) {
      return { error: "Unauthorized." };
    }

    const userId = session.user.id;

    // Verify caller has permissions (is Owner or Admin)
    const member = await db.conversationMember.findUnique({
      where: {
        conversationId_userId: {
          conversationId,
          userId
        }
      }
    });

    if (!member || (member.role !== "OWNER" && member.role !== "ADMIN")) {
      return { error: "Not authorized to update group settings." };
    }

    if (!values.name.trim()) {
      return { error: "Group name cannot be empty." };
    }

    await db.conversation.update({
      where: { id: conversationId },
      data: {
        name: values.name.trim(),
        description: values.description?.trim() || null,
        avatarUrl: values.avatarUrl?.trim() || null
      }
    });

    revalidatePath(`/chat/${conversationId}`);
    revalidatePath("/chat");
    return { success: "Group settings updated successfully." };
  } catch (error) {
    console.error("updateGroupSettings error:", error);
    return { error: "Failed to update group settings." };
  }
}

// 15. Leave Group Chat
export async function leaveGroup(conversationId: string, newOwnerId?: string) {
  try {
    const session = await auth();
    if (!session || !session.user || !session.user.id) {
      return { error: "Unauthorized." };
    }

    const userId = session.user.id;

    // Check membership
    const callerMember = await db.conversationMember.findUnique({
      where: {
        conversationId_userId: {
          conversationId,
          userId
        }
      },
      include: {
        conversation: {
          include: {
            members: true
          }
        }
      }
    });

    if (!callerMember) {
      return { error: "You are not a member of this group." };
    }

    const conv = callerMember.conversation;
    if (!conv.isGroup) {
      return { error: "This is not a group chat." };
    }

    const otherMembers = conv.members.filter(m => m.userId !== userId);

    if (callerMember.role === "OWNER") {
      if (otherMembers.length > 0) {
        if (!newOwnerId) {
          return { error: "Owner must transfer ownership before leaving. Please select a new owner." };
        }

        const targetMember = otherMembers.find(m => m.userId === newOwnerId);
        if (!targetMember) {
          return { error: "Selected new owner is not a member of this group." };
        }

        // Transfer ownership
        await db.$transaction([
          db.conversationMember.update({
            where: { id: targetMember.id },
            data: { role: "OWNER" }
          }),
          db.conversationMember.delete({
            where: { id: callerMember.id }
          })
        ]);
      } else {
        // Only member left is the owner, delete conversation entirely
        await db.conversation.delete({
          where: { id: conversationId }
        });
      }
    } else {
      // Just delete membership
      await db.conversationMember.delete({
        where: { id: callerMember.id }
      });
    }

    revalidatePath("/chat");
    return { success: "You have left the group chat." };
  } catch (error) {
    console.error("leaveGroup error:", error);
    return { error: "Failed to leave the group chat." };
  }
}

// 16. Delete/Hide chat for the current user (Instagram style)
export async function deleteChat(conversationId: string) {
  try {
    const session = await auth();
    if (!session || !session.user || !session.user.id) {
      return { error: "Unauthorized." };
    }

    const userId = session.user.id;

    // Check membership
    const member = await db.conversationMember.findUnique({
      where: {
        conversationId_userId: {
          conversationId,
          userId
        }
      }
    });

    if (!member) {
      return { error: "You are not a member of this chat." };
    }

    // Mark as deleted/hidden for this user
    await db.conversationMember.update({
      where: { id: member.id },
      data: { isDeleted: true }
    });

    revalidatePath("/chat");
    return { success: "Chat deleted successfully." };
  } catch (error) {
    console.error("deleteChat error:", error);
    return { error: "Failed to delete chat." };
  }
}

// 17. Toggle Pin/Unpin Conversation (Max 3 pinned)
export async function togglePinConversation(conversationId: string) {
  try {
    const session = await auth();
    if (!session || !session.user || !session.user.id) {
      return { error: "Unauthorized." };
    }

    const userId = session.user.id;

    // Get membership
    const member = await db.conversationMember.findUnique({
      where: {
        conversationId_userId: {
          conversationId,
          userId
        }
      }
    });

    if (!member) {
      return { error: "You are not a member of this conversation." };
    }

    const isPinning = !member.isPinned;

    if (isPinning) {
      // Count currently pinned conversations for this user
      const pinnedCount = await db.conversationMember.count({
        where: {
          userId,
          isPinned: true
        }
      });

      if (pinnedCount >= 3) {
        return { error: "You can only pin up to 3 conversations." };
      }
    }

    // Toggle
    await db.conversationMember.update({
      where: { id: member.id },
      data: { isPinned: isPinning }
    });

    revalidatePath("/chat");
    return { success: isPinning ? "Chat pinned successfully." : "Chat unpinned successfully.", isPinned: isPinning };
  } catch (error) {
    console.error("togglePinConversation error:", error);
    return { error: "Failed to toggle pin state." };
  }
}

