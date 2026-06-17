import React from "react";
import { auth } from "@/lib/auth";
import { getConversations } from "@/lib/actions/chat";
import { redirect } from "next/navigation";
import ChatSidebar from "./ChatSidebar";

export const dynamic = "force-dynamic";

export default async function ChatLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();

  if (!session || !session.user || !session.user.id) {
    redirect("/auth/login");
  }

  const res = await getConversations();

  return (
    <div className="flex h-[calc(100vh-44px)] bg-white text-black overflow-hidden">
      {/* Sidebar on left */}
      <ChatSidebar 
        initialConversations={JSON.parse(JSON.stringify(res.conversations || []))} 
        currentUserId={session.user.id} 
      />

      {/* Main chat viewport */}
      <div className="flex-1 h-full bg-white relative flex flex-col">
        {children}
      </div>
    </div>
  );
}
