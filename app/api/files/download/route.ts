import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import fs from "fs";
import path from "path";
import bcrypt from "bcryptjs";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const token = searchParams.get("token");
    const id = searchParams.get("id");
    const password = searchParams.get("password");
    return await handleDownload(token, id, password);
  } catch (error) {
    console.error("GET Download error:", error);
    return new Response("Internal Server Error", { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    let token = searchParams.get("token");
    let id = searchParams.get("id");
    let password = searchParams.get("password");

    const contentType = request.headers.get("content-type") || "";
    if (contentType.includes("form-data") || contentType.includes("x-www-form-urlencoded")) {
      const formData = await request.formData();
      if (formData.has("token")) token = formData.get("token") as string;
      if (formData.has("id")) id = formData.get("id") as string;
      if (formData.has("password")) password = formData.get("password") as string;
    }

    return await handleDownload(token, id, password);
  } catch (error) {
    console.error("POST Download error:", error);
    return new Response("Internal Server Error", { status: 500 });
  }
}

async function handleDownload(token: string | null, id: string | null, passwordVal: string | null) {
  if (token) {
    const share = await db.fileShare.findUnique({
      where: { token },
      include: { file: true },
    });

    if (!share) {
      return new Response("Share link not found", { status: 404 });
    }

    if (share.isRevoked) {
      return new Response("This share link has been revoked", { status: 403 });
    }

    if (share.expiresAt && share.expiresAt < new Date()) {
      return new Response("This share link has expired", { status: 403 });
    }

    if (share.downloadLimit && share.downloadsCount >= share.downloadLimit) {
      return new Response("Download limit reached", { status: 403 });
    }

    if (share.passwordHash) {
      if (!passwordVal) {
        return new Response("Password required", { status: 401 });
      }
      const match = await bcrypt.compare(passwordVal, share.passwordHash);
      if (!match) {
        return new Response("Incorrect password", { status: 401 });
      }
    }

    // Increment downloadsCount inside transaction
    await db.fileShare.update({
      where: { id: share.id },
      data: { downloadsCount: { increment: 1 } },
    });

    const fileRecord = share.file;
    return serveFile(fileRecord);
  } else if (id) {
    let session = null;
    try {
      session = await auth();
    } catch (e) {}

    const fileRecord = await db.file.findUnique({
      where: { id },
    });

    if (!fileRecord) {
      return new Response("File not found", { status: 404 });
    }

    // Check if this file is a public user avatar or banner (visible to everyone)
    const publicUser = await db.user.findFirst({
      where: {
        OR: [
          { avatarUrl: { contains: id } },
          { bannerUrl: { contains: id } }
        ],
        privacyWhoCanViewProfile: "EVERYONE"
      }
    });

    if (publicUser) {
      return serveFile(fileRecord);
    }

    // Otherwise, authentication is required
    if (!session || !session.user || !session.user.id) {
      return new Response("Unauthorized", { status: 401 });
    }

    const isOwner = fileRecord.userId === session.user.id;
    const isAdmin = session.user.role === "ADMIN" || session.user.role === "HEADADMIN";

    if (!isOwner && !isAdmin) {
      // Check if it's used as a user avatar or banner (visible to friends if privacy is FRIENDS)
      const usedAsUserAvatarOrBanner = await db.user.findFirst({
        where: {
          OR: [
            { avatarUrl: { contains: id } },
            { bannerUrl: { contains: id } }
          ]
        }
      });

      if (usedAsUserAvatarOrBanner) {
        if (usedAsUserAvatarOrBanner.privacyWhoCanViewProfile === "FRIENDS") {
          const friendReq = await db.friendRequest.findFirst({
            where: {
              OR: [
                { senderId: session.user.id, receiverId: usedAsUserAvatarOrBanner.id, status: "ACCEPTED" },
                { senderId: usedAsUserAvatarOrBanner.id, receiverId: session.user.id, status: "ACCEPTED" }
              ]
            }
          });
          if (!friendReq) {
            return new Response("Forbidden", { status: 403 });
          }
        } else if (usedAsUserAvatarOrBanner.privacyWhoCanViewProfile === "NOONE") {
          return new Response("Forbidden", { status: 403 });
        }
      } else {
        // Check if it's used as a conversation avatar
        const usedAsConvAvatar = await db.conversation.findFirst({
          where: {
            avatarUrl: { contains: id }
          }
        });

        if (usedAsConvAvatar) {
          const isMember = await db.conversationMember.findUnique({
            where: {
              conversationId_userId: {
                conversationId: usedAsConvAvatar.id,
                userId: session.user.id
              }
            }
          });
          if (!isMember) {
            return new Response("Forbidden", { status: 403 });
          }
        } else {
          // Check if it's a message attachment
          const usedAsAttachment = await db.messageAttachment.findFirst({
            where: {
              fileUrl: { contains: id }
            },
            include: {
              message: true
            }
          });

          if (usedAsAttachment) {
            const isMember = await db.conversationMember.findUnique({
              where: {
                conversationId_userId: {
                  conversationId: usedAsAttachment.message.conversationId,
                  userId: session.user.id
                }
              }
            });
            if (!isMember) {
              return new Response("Forbidden", { status: 403 });
            }
          } else {
            return new Response("Forbidden", { status: 403 });
          }
        }
      }
    }

    return serveFile(fileRecord);
  } else {
    return new Response("Missing parameters", { status: 400 });
  }
}

function serveFile(fileRecord: any) {
  const filePath = path.join(process.cwd(), "uploads", fileRecord.systemName);
  if (!fs.existsSync(filePath)) {
    return new Response("File not found on disk", { status: 404 });
  }

  const stat = fs.statSync(filePath);
  const fileStream = fs.createReadStream(filePath);

  const webStream = new ReadableStream({
    start(controller) {
      fileStream.on("data", (chunk) => {
        controller.enqueue(chunk);
      });
      fileStream.on("end", () => {
        controller.close();
      });
      fileStream.on("error", (err) => {
        controller.error(err);
      });
    },
    cancel() {
      fileStream.destroy();
    }
  });

  const cleanName = fileRecord.originalName.startsWith("[CHAT_MIN_30MB]") 
    ? fileRecord.originalName.replace("[CHAT_MIN_30MB]", "") 
    : fileRecord.originalName;
  const safeFilename = encodeURIComponent(cleanName);

  return new Response(webStream, {
    headers: {
      "Content-Disposition": `attachment; filename*=UTF-8''${safeFilename}`,
      "Content-Type": fileRecord.mimeType || "application/octet-stream",
      "Content-Length": stat.size.toString(),
    },
  });
}
