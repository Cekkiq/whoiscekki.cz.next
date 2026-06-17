"use server";

import { z } from "zod";
import { db } from "@/lib/db";
import { auth } from "@/lib/auth";
import { revalidatePath } from "next/cache";

const reportSchema = z.object({
  type: z.enum(["USER", "PROFILE", "MESSAGE", "CHAT_CONTENT", "FILE", "SHARED_LINK"]),
  targetId: z.string().min(1, "Target ID or identifier is required"),
  reason: z.enum(["SPAM", "HARASSMENT", "ABUSE", "INAPPROPRIATE_CONTENT", "MALICIOUS_FILES", "OTHER"]),
  description: z.string().min(5, "Please provide a description (minimum 5 characters)"),
});

export async function submitReport(values: z.infer<typeof reportSchema>) {
  try {
    const session = await auth();
    const user = session?.user;

    if (!user || !user.id) {
      return { error: "You must be logged in to submit a report." };
    }

    const validatedFields = reportSchema.safeParse(values);
    if (!validatedFields.success) {
      return { error: validatedFields.error.issues[0].message };
    }

    const { type, targetId, reason, description } = validatedFields.data;

    // Validate that the target exists if possible
    // Note: Polymorphic checks help ensure the IDs link to real objects
    if (type === "USER" || type === "PROFILE") {
      const targetUser = await db.user.findFirst({
        where: {
          OR: [
            { id: targetId },
            { username: { equals: targetId } }
          ]
        }
      });
      if (!targetUser) {
        return { error: `No user or profile found with ID or username: "${targetId}"` };
      }
    } else if (type === "MESSAGE") {
      const targetMsg = await db.message.findUnique({
        where: { id: targetId }
      });
      if (!targetMsg) {
        return { error: `No chat message found with ID: "${targetId}"` };
      }
    } else if (type === "CHAT_CONTENT") {
      const targetChat = await db.conversation.findUnique({
        where: { id: targetId }
      });
      if (!targetChat) {
        return { error: `No DM or group conversation found with ID: "${targetId}"` };
      }
    } else if (type === "FILE") {
      const targetFile = await db.file.findUnique({
        where: { id: targetId }
      });
      if (!targetFile) {
        return { error: `No file found with ID: "${targetId}"` };
      }
    } else if (type === "SHARED_LINK") {
      const targetShare = await db.fileShare.findFirst({
        where: {
          OR: [
            { id: targetId },
            { token: targetId }
          ]
        }
      });
      if (!targetShare) {
        return { error: `No active file share token or ID found matching: "${targetId}"` };
      }
    }

    const report = await db.report.create({
      data: {
        reporterId: user.id,
        type,
        targetId,
        reason,
        description,
        status: "PENDING",
      },
    });

    revalidatePath("/report");
    return { 
      success: true, 
      reportId: report.id,
      message: "Report submitted successfully. We will review it shortly."
    };
  } catch (error) {
    console.error("Failed to submit report:", error);
    return { error: "An unexpected error occurred. Please try again." };
  }
}

export async function getUserReports() {
  try {
    const session = await auth();
    const user = session?.user;

    if (!user || !user.id) {
      return { error: "Unauthorized" };
    }

    const reports = await db.report.findMany({
      where: { reporterId: user.id },
      orderBy: { createdAt: "desc" },
    });

    return { reports };
  } catch (error) {
    console.error("Failed to retrieve user reports:", error);
    return { error: "Failed to retrieve reports history." };
  }
}
