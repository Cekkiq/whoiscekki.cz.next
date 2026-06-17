import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { revalidatePath } from "next/cache";
import fs from "fs";
import path from "path";
import crypto from "crypto";

export async function POST(request: Request) {
  try {
    const session = await auth();
    if (!session || !session.user || !session.user.id) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), { 
        status: 401,
        headers: { "Content-Type": "application/json" }
      });
    }

    const userId = session.user.id;
    
    // Retrieve metadata from custom headers
    const rawFilename = request.headers.get("x-filename");
    const mimeType = request.headers.get("content-type") || "application/octet-stream";
    const contentLengthStr = request.headers.get("content-length");
    const uploadPurpose = request.headers.get("x-upload-purpose");

    if (!rawFilename) {
      return new Response(JSON.stringify({ error: "Missing x-filename header" }), { 
        status: 400,
        headers: { "Content-Type": "application/json" }
      });
    }

    const originalName = decodeURIComponent(rawFilename);
    const sizeInBytes = contentLengthStr ? Number(contentLengthStr) : 0;
    const sizeInMb = sizeInBytes / (1024 * 1024);

    // Fetch user info to validate storage limit
    const user = await db.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      return new Response(JSON.stringify({ error: "User not found" }), { 
        status: 404,
        headers: { "Content-Type": "application/json" }
      });
    }

    const isChatAttachmentUnder30 = uploadPurpose === "chat-attachment" && sizeInMb < 30;

    // Check if user limit is exceeded (only if it counts towards storage)
    if (!isChatAttachmentUnder30) {
      const currentFiles = await db.file.findMany({
        where: { userId },
      });
      const syncedFiles = currentFiles.filter(f => !f.originalName.startsWith("[CHAT_MIN_30MB]"));
      const currentTotalMb = syncedFiles.reduce((sum, f) => sum + f.sizeInMb, 0);

      if (currentTotalMb + sizeInMb > user.fileStorageLimit) {
        return new Response(JSON.stringify({ 
          error: `Storage limit exceeded. This file is ${sizeInMb.toFixed(2)} MB, but you only have ${(user.fileStorageLimit - currentTotalMb).toFixed(2)} MB remaining.` 
        }), { 
          status: 400,
          headers: { "Content-Type": "application/json" }
        });
      }
    }

    // Ensure uploads directory exists
    const uploadDir = path.join(process.cwd(), "uploads");
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }

    const systemName = `${crypto.randomUUID()}.bin`;
    const filePath = path.join(uploadDir, systemName);
    const writeStream = fs.createWriteStream(filePath);

    if (!request.body) {
      return new Response(JSON.stringify({ error: "No file content in request body" }), { 
        status: 400,
        headers: { "Content-Type": "application/json" }
      });
    }

    // Stream the request body directly to disk
    const reader = request.body.getReader();
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        writeStream.write(value);
      }
      writeStream.end();
    } catch (err) {
      writeStream.destroy();
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
      throw err;
    }

    const finalOriginalName = isChatAttachmentUnder30 
      ? `[CHAT_MIN_30MB]${originalName}` 
      : originalName;

    // Save metadata in database
    const newFile = await db.file.create({
      data: {
        originalName: finalOriginalName,
        systemName,
        mimeType,
        sizeInMb,
        userId,
      },
    });

    // Recalculate user storage usage
    const allFiles = await db.file.findMany({ where: { userId } });
    const syncedFiles = allFiles.filter(f => !f.originalName.startsWith("[CHAT_MIN_30MB]"));
    const totalMb = syncedFiles.reduce((sum, f) => sum + f.sizeInMb, 0);
    await db.user.update({
      where: { id: userId },
      data: { fileStorageUsed: Math.ceil(totalMb) },
    });

    revalidatePath("/fileaccess");
    revalidatePath("/account/manage");

    return new Response(JSON.stringify({ 
      success: "File uploaded successfully.",
      file: {
        id: newFile.id,
        originalName: newFile.originalName,
        sizeInMb: newFile.sizeInMb,
        mimeType: newFile.mimeType
      }
    }), { 
      status: 200,
      headers: { "Content-Type": "application/json" }
    });
  } catch (error) {
    console.error("Stream upload error:", error);
    return new Response(JSON.stringify({ error: "An unexpected error occurred during streaming upload." }), { 
      status: 500,
      headers: { "Content-Type": "application/json" }
    });
  }
}
