import React from "react";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { redirect } from "next/navigation";
import AdminDashboard from "./AdminDashboard";

export default async function AdminPage() {
  const session = await auth();

  if (!session || !session.user || !session.user.id) {
    redirect("/auth/login");
  }

  // Security guard check
  const role = session.user.role;
  if (role !== "ADMIN" && role !== "HEADADMIN") {
    redirect("/");
  }

  // Fetch users in system
  const users = await db.user.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      fileStorageLimit: true,
      fileStorageUsed: true,
      createdAt: true,
      emailVerified: true,
    },
  });

  // Sort by role weight: HEADADMIN first, then ADMIN, then USER
  const roleWeights: Record<string, number> = {
    HEADADMIN: 3,
    ADMIN: 2,
    USER: 1,
  };
  const sortedUsers = [...users].sort((a, b) => {
    const weightA = roleWeights[a.role] || 0;
    const weightB = roleWeights[b.role] || 0;
    if (weightB !== weightA) {
      return weightB - weightA;
    }
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  // Fetch generated vouchers
  const vouchers = await db.storageCode.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      code: true,
      storageAmountMb: true,
      isUsed: true,
      createdAt: true,
      createdBy: {
        select: {
          name: true,
          email: true,
        },
      },
    },
  });

  // Fetch reports in system
  const reports = await db.report.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      reporter: {
        select: {
          id: true,
          name: true,
          email: true,
          username: true,
        },
      },
    },
  });

  return (
    <AdminDashboard
      users={sortedUsers}
      vouchers={vouchers}
      reports={reports}
      currentUserId={session.user.id}
      currentUserRole={role}
      isImpersonated={!!session.user.isImpersonated}
    />
  );
}
