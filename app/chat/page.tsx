import React from "react";
import { MessageSquare, ArrowLeft } from "lucide-react";

export default function ChatLandingPage() {
  return (
    <div className="flex-1 flex flex-col items-center justify-center bg-white text-black p-6 select-none">
      <div className="max-w-sm text-center space-y-4">
        <div className="w-16 h-16 rounded-full bg-neutral-50 border border-neutral-200 flex items-center justify-center mx-auto shadow-xs">
          <MessageSquare className="w-8 h-8 text-neutral-400" />
        </div>
        <div className="space-y-1">
          <h3 className="text-lg font-semibold text-black tracking-tight">
            Chat Workspace
          </h3>
          <p className="text-xs text-neutral-500 max-w-xs leading-relaxed">
            Select a direct message conversation, join a group chat, or start a new thread using the sidebar actions.
          </p>
        </div>
        <div className="pt-2 flex items-center justify-center space-x-2 text-[11px] font-bold uppercase tracking-wider text-neutral-400">
          <ArrowLeft className="w-3.5 h-3.5 animate-pulse" />
          <span>Select from sidebar</span>
        </div>
      </div>
    </div>
  );
}
