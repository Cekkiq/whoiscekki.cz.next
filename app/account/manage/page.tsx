import React from "react";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { redirect } from "next/navigation";
import ManageForm from "./ManageForm";

export default async function ManagePage() {
  const session = await auth();

  if (!session || !session.user || !session.user.id) {
    redirect("/auth/login");
  }
  const user = await db.user.findUnique({
    where: { id: session.user.id },
    include: {
      passkeys: {
        select: {
          id: true,
          name: true,
          createdAt: true,
        },
      },
      activeSessions: {
        orderBy: { lastActive: "desc" }
      },
      securityLogs: {
        orderBy: { createdAt: "desc" },
        take: 20
      },
      backupCodes: true
    },
  });

  if (!user) {
    redirect("/auth/login");
  }

  // Calculate storage usage details
  const used = user.fileStorageUsed;
  const limit = user.fileStorageLimit;
  const percentage = Math.min((used / limit) * 100, 100);

  return (
    <div className="min-h-screen bg-white text-black pb-16">
      <div className="max-w-6xl mx-auto px-6 pt-8 space-y-8">
        {/* Header (Aligned with File Manager styling) */}
        <div className="border-b border-neutral-200 pb-6">
          <h2 className="text-3xl font-semibold tracking-tight text-black">
            Account Control Panel
          </h2>
          <p className="text-sm text-black mt-1">
            Manage your display name, email, security credentials, 2FA configurations, and personal data.
          </p>
        </div>

        {/* Storage Allocation Card */}
        <div className="bg-white border border-neutral-200 rounded-apple-lg p-6">
          <div className="flex justify-between items-start mb-4">
            <div>
              <h3 className="text-lg font-semibold text-black">
                Cloud Disk Allocation
              </h3>
              <p className="text-xs text-neutral-500 mt-0.5">
                Your file manager consumption quota is updated in real-time.
              </p>
            </div>
            <span className="text-sm font-semibold text-black">
              {percentage.toFixed(1)}% used
            </span>
          </div>

          <div className="space-y-3">
            {/* Visual progress bar */}
            <div className="w-full h-2 bg-neutral-100 rounded-full overflow-hidden border border-neutral-200">
              <div
                className="h-full bg-primary rounded-full transition-all duration-500"
                style={{ width: `${percentage}%` }}
              />
            </div>

            <div className="flex justify-between text-xs text-neutral-500 font-mono">
              <span>Used: {used} MB</span>
              <span>Capacity: {limit} MB ({(limit / 1024).toFixed(1)} GB)</span>
            </div>
          </div>
        </div>

        {/* Main Unified Settings Panel */}
        {(() => {
          const serializedUser = {
            ...JSON.parse(JSON.stringify(user)),
            hasPassword: !!user.passwordHash,
          };
          delete (serializedUser as any).passwordHash;
          delete (serializedUser as any).mfaSecret;
          return <ManageForm user={serializedUser} />;
        })()}
      </div>
    </div>
  );
}
