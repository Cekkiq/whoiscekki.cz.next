"use server";

import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { revalidatePath } from "next/cache";
import fs from "fs";
import path from "path";
import { z } from "zod";

const updateUserSchema = z.object({
  name: z.string().max(100).optional(),
  role: z.enum(["USER", "ADMIN", "HEADADMIN"]).optional(),
  fileStorageLimit: z.number().int().nonnegative("File storage limit must be a non-negative integer in Megabytes.").optional(),
});

// Hierarchical check helper
async function checkAdminPermissions(targetUserId: string) {
  const session = await auth();
  if (!session || !session.user || !session.user.id) {
    return { error: "Unauthorized access.", caller: null, target: null };
  }

  const callerRole = session.user.role; // "USER" | "ADMIN" | "HEADADMIN"
  if (callerRole !== "ADMIN" && callerRole !== "HEADADMIN") {
    return { error: "Access Denied. Insufficient permissions.", caller: null, target: null };
  }

  const target = await db.user.findUnique({
    where: { id: targetUserId },
  });

  if (!target) {
    return { error: "Target user not found.", caller: null, target: null };
  }

  // Security constraint: ADMIN is strictly blocked from modifying ADMIN or HEADADMIN accounts
  if (callerRole === "ADMIN" && (target.role === "ADMIN" || target.role === "HEADADMIN")) {
    console.warn(`[SECURITY BREACH WARNING]: Admin (ID: ${session.user.id}) attempted unauthorized modification on Admin/HeadAdmin account (ID: ${targetUserId})`);
    return { error: "Access breach recorded. You are not authorized to modify other administrator accounts.", caller: session.user, target };
  }

  return { caller: session.user, target };
}

// Generate Storage Voucher Code
export async function generateStorageCode(code: string, storageAmountMb: number) {
  try {
    const session = await auth();
    if (!session || !session.user || !session.user.id) {
      return { error: "Unauthorized." };
    }

    const callerRole = session.user.role;
    if (callerRole !== "ADMIN" && callerRole !== "HEADADMIN") {
      return { error: "Access Denied." };
    }

    if (!code || code.trim().length === 0) {
      return { error: "Voucher code cannot be empty." };
    }

    if (!storageAmountMb || storageAmountMb <= 0) {
      return { error: "Storage amount must be a positive integer." };
    }

    const cleanCode = code.trim().toUpperCase();

    // Check if code exists
    const existing = await db.storageCode.findUnique({
      where: { code: cleanCode },
    });

    if (existing) {
      return { error: "This voucher code already exists." };
    }

    await db.storageCode.create({
      data: {
        code: cleanCode,
        storageAmountMb: Math.floor(storageAmountMb),
        createdById: session.user.id,
      },
    });

    revalidatePath("/admin");
    return { success: `Successfully generated voucher code: ${cleanCode}` };
  } catch (error) {
    console.error("Voucher generation error:", error);
    return { error: "An unexpected error occurred during voucher generation." };
  }
}

// Update User Identity / Quota / Role
export async function updateUserByAdmin(
  targetUserId: string,
  data: { name?: string; role?: string; fileStorageLimit?: number }
) {
  try {
    // 1. Validate Target User ID
    const parsedUserId = z.string().min(1, "User ID is required").safeParse(targetUserId);
    if (!parsedUserId.success) {
      return { error: "Invalid User ID format." };
    }

    // 2. Validate Data Input
    const parsedData = updateUserSchema.safeParse(data);
    if (!parsedData.success) {
      return { error: parsedData.error.issues[0]?.message || "Invalid input parameters." };
    }

    const validatedData = parsedData.data;

    // 3. Check Administrative Permissions
    const { error, target, caller } = await checkAdminPermissions(targetUserId);
    if (error || !target) return { error: error || "Target user not found." };

    const callerRole = caller?.role;

    const updatePayload: Record<string, any> = {};

    if (validatedData.name !== undefined) {
      updatePayload.name = validatedData.name.trim() || null;
    }

    if (validatedData.role !== undefined && validatedData.role !== target.role) {
      // Security constraint: Only HEADADMIN is authorized to change user roles
      if (callerRole !== "HEADADMIN") {
        return { error: "Access Denied. Only HEADADMIN is authorized to mutate user roles." };
      }
      updatePayload.role = validatedData.role;
    }

    if (validatedData.fileStorageLimit !== undefined) {
      updatePayload.fileStorageLimit = validatedData.fileStorageLimit;
    }

    await db.user.update({
      where: { id: targetUserId },
      data: updatePayload,
    });

    revalidatePath("/admin");
    return { success: "User updated successfully." };
  } catch (error) {
    console.error("Admin user update error:", error);
    return { error: "An unexpected error occurred during user update." };
  }
}

// Delete User and their physical uploads
export async function deleteUserByAdmin(targetUserId: string) {
  try {
    const parsedUserId = z.string().min(1, "User ID is required").safeParse(targetUserId);
    if (!parsedUserId.success) {
      return { error: "Invalid User ID format." };
    }

    const { error, target } = await checkAdminPermissions(parsedUserId.data);
    if (error || !target) return { error: error || "Target user not found." };

    // Fetch user files to purge from disk
    const files = await db.file.findMany({
      where: { userId: parsedUserId.data },
    });

    // Delete physical files
    for (const fileRecord of files) {
      const filePath = path.join(process.cwd(), "uploads", fileRecord.systemName);
      try {
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
        }
      } catch (err) {
        console.error(`Failed to delete file ${fileRecord.systemName} from disk for user ${parsedUserId.data}:`, err);
      }
    }

    // Cascading delete user (removes user, files, verification tokens in DB)
    await db.user.delete({
      where: { id: parsedUserId.data },
    });

    revalidatePath("/admin");
    return { success: "User and all associated storage deleted successfully." };
  } catch (error) {
    console.error("Admin user deletion error:", error);
    return { error: "An unexpected error occurred during user deletion." };
  }
}

// Manual email verification bypass action
export async function verifyUserEmailManually(targetUserId: string) {
  try {
    const parsedUserId = z.string().min(1, "User ID is required").safeParse(targetUserId);
    if (!parsedUserId.success) {
      return { error: "Invalid User ID format." };
    }

    const { error, target } = await checkAdminPermissions(parsedUserId.data);
    if (error || !target) return { error: error || "Target user not found." };

    // Execute database updates inside an atomic Prisma transaction
    await db.$transaction(async (tx) => {
      // 1. Set user's emailVerified to current timestamp
      await tx.user.update({
        where: { id: parsedUserId.data },
        data: { emailVerified: new Date() },
      });

      // 2. Delete pending EMAIL_VERIFICATION tokens for this user
      await tx.verificationToken.deleteMany({
        where: {
          userId: parsedUserId.data,
          type: "EMAIL_VERIFICATION",
        },
      });
    });

    revalidatePath("/admin");
    return { success: `Successfully verified email for ${target?.email || targetUserId}.` };
  } catch (error) {
    console.error("Manual email verification bypass error:", error);
    return { error: "An unexpected error occurred during manual verification." };
  }
}

// Delete a Storage Voucher Code
export async function deleteStorageCode(codeId: string) {
  try {
    const session = await auth();
    if (!session || !session.user || !session.user.id) {
      return { error: "Unauthorized." };
    }

    const callerRole = session.user.role;
    if (callerRole !== "ADMIN" && callerRole !== "HEADADMIN") {
      return { error: "Access Denied." };
    }

    const parsedId = z.string().min(1).safeParse(codeId);
    if (!parsedId.success) {
      return { error: "Invalid voucher ID." };
    }

    const targetCode = await db.storageCode.findUnique({
      where: { id: parsedId.data },
    });

    if (!targetCode) {
      return { error: "Voucher code not found." };
    }

    if (targetCode.isUsed) {
      return { error: "Cannot delete a voucher that has already been redeemed." };
    }

    await db.storageCode.delete({
      where: { id: parsedId.data },
    });

    revalidatePath("/admin");
    return { success: "Voucher code deleted successfully." };
  } catch (error) {
    console.error("Voucher deletion error:", error);
    return { error: "An unexpected error occurred during voucher deletion." };
  }
}

// Impersonate another user
export async function impersonateUser(targetUserId: string) {
  try {
    const session = await auth();
    if (!session || !session.user || !session.user.id) {
      return { error: "Unauthorized." };
    }

    const trueCallerId = session.user.originalId || session.user.id;
    const trueCaller = await db.user.findUnique({
      where: { id: trueCallerId },
      select: { role: true },
    });

    if (!trueCaller || trueCaller.role !== "HEADADMIN") {
      return { error: "Access Denied. Only HEADADMIN can impersonate other accounts." };
    }

    const target = await db.user.findUnique({
      where: { id: targetUserId },
    });

    if (!target) {
      return { error: "Target user not found." };
    }

    if (target.id === trueCallerId) {
      return { error: "Cannot impersonate yourself." };
    }

    const { cookies } = await import("next/headers");
    const cookieStore = await cookies();
    cookieStore.set("impersonate_target_id", target.id, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 60 * 60 * 24, // 24 hours
    });

    revalidatePath("/admin");
    return { success: `Now impersonating ${target.name || target.email}.` };
  } catch (error) {
    console.error("Impersonate user error:", error);
    return { error: "An unexpected error occurred." };
  }
}

// Stop impersonation session
export async function stopImpersonating() {
  try {
    const { cookies } = await import("next/headers");
    const cookieStore = await cookies();
    cookieStore.delete("impersonate_target_id");
    
    revalidatePath("/");
    return { success: "Impersonation terminated." };
  } catch (error) {
    console.error("Stop impersonation error:", error);
    return { error: "An unexpected error occurred." };
  }
}

export async function updateReportStatusByAdmin(
  reportId: string,
  status: "PENDING" | "REVIEWING" | "RESOLVED" | "REJECTED",
  adminNotes: string
) {
  try {
    const session = await auth();
    if (!session || !session.user || !session.user.id) {
      return { error: "Unauthorized." };
    }

    const callerRole = session.user.role;
    if (callerRole !== "ADMIN" && callerRole !== "HEADADMIN") {
      return { error: "Access Denied." };
    }

    await db.report.update({
      where: { id: reportId },
      data: {
        status,
        adminNotes: adminNotes.trim() || null,
      },
    });

    revalidatePath("/admin");
    return { success: "Report status updated successfully." };
  } catch (error) {
    console.error("Failed to update report status:", error);
    return { error: "An unexpected error occurred." };
  }
}
