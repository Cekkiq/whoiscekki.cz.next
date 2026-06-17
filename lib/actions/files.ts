"use server";

import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import fs from "fs";
import path from "path";
import crypto from "crypto";

// Helper to recalculate user storage used (in MB)
async function recalculateStorage(userId: string) {
  const files = await db.file.findMany({
    where: { userId },
  });
  
  const syncedFiles = files.filter(f => !f.originalName.startsWith("[CHAT_MIN_30MB]"));
  const totalMb = syncedFiles.reduce((sum, file) => sum + file.sizeInMb, 0);
  // Round up to nearest integer to store in User.fileStorageUsed (Int)
  const totalUsedMb = Math.ceil(totalMb);
  
  await db.user.update({
    where: { id: userId },
    data: { fileStorageUsed: totalUsedMb },
  });
  
  return totalUsedMb;
}

export async function uploadFile(formData: FormData) {
  try {
    const session = await auth();
    if (!session || !session.user || !session.user.id) {
      return { error: "You must be logged in to upload files." };
    }
    
    const userId = session.user.id;
    const file = formData.get("file") as File;
    if (!file || !(file instanceof File) || file.size === 0) {
      return { error: "Please select a valid file to upload." };
    }
    
    // Calculate file size in MB
    const sizeInMb = file.size / (1024 * 1024);
    
    // Check storage limits
    const user = await db.user.findUnique({
      where: { id: userId },
    });
    if (!user) {
      return { error: "User not found." };
    }
    
    // Sum current files + new file size
    const currentFiles = await db.file.findMany({
      where: { userId },
    });
    const currentTotalMb = currentFiles.reduce((sum, f) => sum + f.sizeInMb, 0);
    
    if (currentTotalMb + sizeInMb > user.fileStorageLimit) {
      return {
        error: `Storage limit exceeded. This file is ${sizeInMb.toFixed(2)} MB, but you only have ${(user.fileStorageLimit - currentTotalMb).toFixed(2)} MB remaining.`,
      };
    }
    
    // Setup upload directory
    const uploadDir = path.join(process.cwd(), "uploads");
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    
    // Create randomized file name on disk
    const systemName = `${crypto.randomUUID()}.bin`;
    const filePath = path.join(uploadDir, systemName);
    
    // Write file to disk
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    await fs.promises.writeFile(filePath, buffer);
    
    // Save metadata in database
    await db.file.create({
      data: {
        originalName: file.name,
        systemName,
        mimeType: file.type || "application/octet-stream",
        sizeInMb,
        userId,
      },
    });
    
    // Recalculate and update user's storage usage
    await recalculateStorage(userId);
    
    revalidatePath("/fileaccess");
    revalidatePath("/account/manage");
    
    return { success: "File uploaded successfully." };
  } catch (error) {
    console.error("Upload error:", error);
    return { error: "An unexpected error occurred during upload." };
  }
}

export async function deleteFile(fileId: string) {
  try {
    const session = await auth();
    if (!session || !session.user || !session.user.id) {
      return { error: "You must be logged in to delete files." };
    }
    
    const userId = session.user.id;
    
    // Find file
    const fileRecord = await db.file.findUnique({
      where: { id: fileId },
    });
    
    if (!fileRecord) {
      return { error: "File not found." };
    }
    
    // Security check: Must own file or be ADMIN/HEADADMIN
    const isOwner = fileRecord.userId === userId;
    const isAdmin = session.user.role === "ADMIN" || session.user.role === "HEADADMIN";
    
    if (!isOwner && !isAdmin) {
      return { error: "You do not have permission to delete this file." };
    }
    
    // Delete from disk
    const filePath = path.join(process.cwd(), "uploads", fileRecord.systemName);
    try {
      if (fs.existsSync(filePath)) {
        await fs.promises.unlink(filePath);
      }
    } catch (err) {
      console.error("Failed to delete file from disk:", err);
      // Proceed to delete DB record anyway to prevent orphan entries in schema
    }
    
    // Delete from DB
    await db.file.delete({
      where: { id: fileId },
    });
    
    // Recalculate owner's storage
    await recalculateStorage(fileRecord.userId);
    
    revalidatePath("/fileaccess");
    revalidatePath("/account/manage");
    
    return { success: "File deleted successfully." };
  } catch (error) {
    console.error("Delete error:", error);
    return { error: "An unexpected error occurred during file deletion." };
  }
}

export async function redeemStorageCode(code: string) {
  try {
    const session = await auth();
    if (!session || !session.user || !session.user.id) {
      return { error: "You must be logged in to redeem storage codes." };
    }
    
    const userId = session.user.id;
    const cleanCode = code.trim().toUpperCase();
    
    if (!cleanCode) {
      return { error: "Please enter a voucher code." };
    }
    
    // Execute atomic transaction
    const result = await db.$transaction(async (tx) => {
      // 1. Fetch code
      const codeRecord = await tx.storageCode.findUnique({
        where: { code: cleanCode },
      });
      
      if (!codeRecord) {
        throw new Error("Invalid voucher code.");
      }
      
      if (codeRecord.isUsed) {
        throw new Error("This voucher code has already been redeemed.");
      }
      
      // 2. Mark code as used
      await tx.storageCode.update({
        where: { id: codeRecord.id },
        data: { isUsed: true },
      });
      
      // 3. Fetch user and update limit
      const user = await tx.user.findUnique({
        where: { id: userId },
      });
      
      if (!user) {
        throw new Error("User profile not found.");
      }
      
      const newLimit = user.fileStorageLimit + codeRecord.storageAmountMb;
      
      await tx.user.update({
        where: { id: userId },
        data: { fileStorageLimit: newLimit },
      });
      
      return {
        amount: codeRecord.storageAmountMb,
        newLimit,
      };
    });
    
    revalidatePath("/fileaccess");
    revalidatePath("/account/manage");
    
    return {
      success: `Successfully redeemed code! Added ${result.amount} MB to your account storage limit.`,
    };
  } catch (error: any) {
    console.error("Voucher redemption error:", error);
    return { error: error.message || "An error occurred during redemption." };
  }
}

export async function createFileShare(
  fileId: string,
  options: {
    password?: string;
    expirationOption?: string;
    customExpiration?: string;
    downloadLimit?: number;
  }
) {
  try {
    const session = await auth();
    if (!session || !session.user || !session.user.id) {
      return { error: "Unauthorized." };
    }

    const userId = session.user.id;
    const file = await db.file.findUnique({
      where: { id: fileId },
    });

    if (!file) {
      return { error: "File not found." };
    }

    if (file.userId !== userId) {
      return { error: "You do not own this file." };
    }

    // Generate token
    const token = crypto.randomBytes(16).toString("hex");

    // Expiration timestamp
    let expiresAt: Date | null = null;
    const now = new Date();
    if (options.expirationOption === "1h") {
      expiresAt = new Date(now.getTime() + 60 * 60 * 1000);
    } else if (options.expirationOption === "24h") {
      expiresAt = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    } else if (options.expirationOption === "7d") {
      expiresAt = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    } else if (options.expirationOption === "30d") {
      expiresAt = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
    } else if (options.expirationOption === "custom" && options.customExpiration) {
      expiresAt = new Date(options.customExpiration);
    }

    // Password hash
    let passwordHash: string | null = null;
    if (options.password && options.password.trim().length > 0) {
      passwordHash = await bcrypt.hash(options.password, 10);
    }

    const downloadLimit = options.downloadLimit && options.downloadLimit > 0 ? Math.floor(options.downloadLimit) : null;

    // Use atomic transaction
    await db.$transaction(async (tx) => {
      await tx.fileShare.upsert({
        where: { fileId },
        create: {
          fileId,
          token,
          userId,
          passwordHash,
          expiresAt,
          downloadLimit,
          isRevoked: false,
        },
        update: {
          token,
          passwordHash,
          expiresAt,
          downloadLimit,
          isRevoked: false,
          downloadsCount: 0,
        },
      });
    });

    revalidatePath("/fileaccess");
    return { success: "Share link generated successfully.", token };
  } catch (error) {
    console.error("createFileShare error:", error);
    return { error: "Failed to create share link." };
  }
}

export async function revokeFileShare(fileId: string) {
  try {
    const session = await auth();
    if (!session || !session.user || !session.user.id) {
      return { error: "Unauthorized." };
    }

    const userId = session.user.id;
    const share = await db.fileShare.findUnique({
      where: { fileId },
      include: { file: true },
    });

    if (!share) {
      return { error: "Share not found." };
    }

    if (share.file.userId !== userId) {
      return { error: "You do not own this file." };
    }

    await db.fileShare.update({
      where: { fileId },
      data: { isRevoked: true },
    });

    revalidatePath("/fileaccess");
    return { success: "Share link revoked successfully." };
  } catch (error) {
    console.error("revokeFileShare error:", error);
    return { error: "Failed to revoke share link." };
  }
}

export async function deleteFileShare(fileId: string) {
  try {
    const session = await auth();
    if (!session || !session.user || !session.user.id) {
      return { error: "Unauthorized." };
    }

    const userId = session.user.id;
    const share = await db.fileShare.findUnique({
      where: { fileId },
      include: { file: true },
    });

    if (!share) {
      return { error: "Share not found." };
    }

    if (share.file.userId !== userId) {
      return { error: "You do not own this file." };
    }

    await db.fileShare.delete({
      where: { fileId },
    });

    revalidatePath("/fileaccess");
    return { success: "Share link deleted successfully." };
  } catch (error) {
    console.error("deleteFileShare error:", error);
    return { error: "Failed to delete share link." };
  }
}

export async function updateFileShare(
  fileId: string,
  options: {
    password?: string;
    removePassword?: boolean;
    expirationOption?: string;
    customExpiration?: string;
    downloadLimit?: number | null;
    isRevoked?: boolean;
    resetDownloads?: boolean;
    regenerateToken?: boolean;
  }
) {
  try {
    const session = await auth();
    if (!session || !session.user || !session.user.id) {
      return { error: "Unauthorized." };
    }

    const userId = session.user.id;
    const share = await db.fileShare.findUnique({
      where: { fileId },
      include: { file: true },
    });

    if (!share) {
      return { error: "Share not found." };
    }

    if (share.file.userId !== userId) {
      return { error: "You do not own this file." };
    }

    const updatePayload: Record<string, any> = {};

    if (options.isRevoked !== undefined) {
      updatePayload.isRevoked = options.isRevoked;
    }

    if (options.expirationOption !== undefined) {
      let expiresAt: Date | null = null;
      const now = new Date();
      if (options.expirationOption === "1h") {
        expiresAt = new Date(now.getTime() + 60 * 60 * 1000);
      } else if (options.expirationOption === "24h") {
        expiresAt = new Date(now.getTime() + 24 * 60 * 60 * 1000);
      } else if (options.expirationOption === "7d") {
        expiresAt = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
      } else if (options.expirationOption === "30d") {
        expiresAt = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
      } else if (options.expirationOption === "custom" && options.customExpiration) {
        expiresAt = new Date(options.customExpiration);
      }
      updatePayload.expiresAt = expiresAt;
    }

    if (options.removePassword) {
      updatePayload.passwordHash = null;
    } else if (options.password && options.password.trim().length > 0) {
      updatePayload.passwordHash = await bcrypt.hash(options.password, 10);
    }

    if (options.downloadLimit !== undefined) {
      updatePayload.downloadLimit = options.downloadLimit && options.downloadLimit > 0 
        ? Math.floor(options.downloadLimit) 
        : null;
    }

    if (options.resetDownloads) {
      updatePayload.downloadsCount = 0;
    }

    if (options.regenerateToken) {
      updatePayload.token = crypto.randomBytes(16).toString("hex");
      updatePayload.downloadsCount = 0;
      updatePayload.isRevoked = false;
    }

    await db.fileShare.update({
      where: { fileId },
      data: updatePayload,
    });

    revalidatePath("/fileaccess");
    return { success: "Share settings updated successfully." };
  } catch (error) {
    console.error("updateFileShare error:", error);
    return { error: "Failed to update share settings." };
  }
}

export async function verifyPassword(token: string, password: string) {
  try {
    const share = await db.fileShare.findUnique({
      where: { token },
    });

    if (!share) {
      return { error: "Share link not found." };
    }

    if (share.isRevoked) {
      return { error: "This share link has been revoked." };
    }

    if (share.expiresAt && share.expiresAt < new Date()) {
      return { error: "This share link has expired." };
    }

    if (share.downloadLimit && share.downloadsCount >= share.downloadLimit) {
      return { error: "Download limit reached." };
    }

    if (!share.passwordHash) {
      return { success: true };
    }

    const match = await bcrypt.compare(password, share.passwordHash);
    if (!match) {
      return { error: "Incorrect password." };
    }

    return { success: true };
  } catch (error) {
    console.error("verifyPassword error:", error);
    return { error: "An error occurred while verifying the password." };
  }
}

export async function generateDownloadAccess(token: string, password?: string) {
  try {
    const share = await db.fileShare.findUnique({
      where: { token },
      include: { file: true },
    });

    if (!share) {
      return { error: "Share link not found." };
    }

    if (share.isRevoked) {
      return { error: "This share link has been revoked." };
    }

    if (share.expiresAt && share.expiresAt < new Date()) {
      return { error: "This share link has expired." };
    }

    if (share.downloadLimit && share.downloadsCount >= share.downloadLimit) {
      return { error: "Download limit reached." };
    }

    if (share.passwordHash) {
      if (!password) {
        return { error: "Password is required." };
      }
      const match = await bcrypt.compare(password, share.passwordHash);
      if (!match) {
        return { error: "Incorrect password." };
      }
    }

    return { 
      success: true, 
      fileName: share.file.originalName, 
      mimeType: share.file.mimeType, 
      sizeInMb: share.file.sizeInMb 
    };
  } catch (error) {
    console.error("generateDownloadAccess error:", error);
    return { error: "Failed to generate download access." };
  }
}

