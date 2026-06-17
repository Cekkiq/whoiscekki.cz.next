import React from "react";
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function AccountLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();

  // Guard: if somehow user gets here without active session, redirect
  if (!session || !session.user) {
    redirect("/auth/login");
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
