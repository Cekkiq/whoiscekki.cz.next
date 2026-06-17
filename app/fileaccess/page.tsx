import React from "react";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { redirect } from "next/navigation";
import FileDashboard from "./FileDashboard";

export default async function FileAccessPage() {
  const session = await auth();

  if (!session || !session.user || !session.user.id) {
    redirect("/auth/login");
  }

  // Get the latest user details from DB
  const user = await db.user.findUnique({
    where: { id: session.user.id },
  });

  if (!user) {
    redirect("/auth/login");
  }

  // Fetch all user's files
  const files = await db.file.findMany({
    where: { 
      userId: session.user.id,
      NOT: {
        originalName: {
          startsWith: "[CHAT_MIN_30MB]"
        }
      }
    },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      originalName: true,
      mimeType: true,
      sizeInMb: true,
      createdAt: true,
      share: {
        select: {
          id: true,
          token: true,
          isRevoked: true,
          expiresAt: true,
          downloadLimit: true,
          downloadsCount: true,
          passwordHash: true,
        }
      }
    },
  });

  // Fetch stats
  const storageUsed = user.fileStorageUsed;
  const storageLimit = user.fileStorageLimit;

  return (
    <FileDashboard
      files={files}
      storageUsed={storageUsed}
      storageLimit={storageLimit}
    />
  );
}
