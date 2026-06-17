import React from "react";
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();

  // Guard: if user is not authenticated, redirect to login
  if (!session || !session.user) {
    redirect("/auth/login");
  }

  // Guard: strictly allow only ADMIN or HEADADMIN roles
  const role = session.user.role;
  if (role !== "ADMIN" && role !== "HEADADMIN") {
    redirect("/");
  }

  return (
    <div className="min-h-screen flex flex-col bg-white text-black">

      {/* Main Dashboard Workspace */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-6 py-12">
        {children}
      </main>
    </div>
  );
}
