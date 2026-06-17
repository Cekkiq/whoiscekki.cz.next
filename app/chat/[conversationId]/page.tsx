import React from "react";
import { auth } from "@/lib/auth";
import { getConversation } from "@/lib/actions/chat";
import { redirect, notFound } from "next/navigation";
import ChatViewport from "./ChatViewport";

interface ChatPageProps {
  params: Promise<{
    conversationId: string;
  }>;
}

export const dynamic = "force-dynamic";

export default async function ConversationPage({ params }: ChatPageProps) {
  const { conversationId } = await params;
  const session = await auth();

  if (!session || !session.user || !session.user.id) {
    redirect("/auth/login");
  }

  const res = await getConversation(conversationId);

  if (res.error || !res.conversation) {
    // Redirect to default chat index if conversation is unauthorized or not found
    redirect("/chat");
  }

  return (
    <ChatViewport 
      initialConversation={JSON.parse(JSON.stringify(res.conversation))} 
      currentUserId={session.user.id} 
    />
  );
}
