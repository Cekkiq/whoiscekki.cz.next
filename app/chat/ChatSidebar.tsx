"use client";

import React, { useState, useTransition } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { 
  createDM, 
  createGroup, 
  joinGroupWithInvite, 
  searchUsersToMessage 
} from "@/lib/actions/chat";
import { 
  MessageSquare, 
  Plus, 
  Search, 
  Users, 
  UserPlus, 
  Hash, 
  Link as LinkIcon, 
  X,
  User as UserIcon,
  HelpCircle,
  Bell,
  Pin
} from "lucide-react";

interface MemberItem {
  userId: string;
  username: string | null;
  name: string | null;
  avatarUrl: string | null;
  role: string;
}

interface ConversationItem {
  id: string;
  isGroup: boolean;
  name: string;
  avatarUrl: string | null;
  description: string | null;
  inviteCode: string | null;
  updatedAt: Date | string;
  lastMessage: any | null;
  membersCount: number;
  members: MemberItem[];
  onlineStatus: string;
  lastReadMessageId: string | null;
  isPinned?: boolean;
}

interface ChatSidebarProps {
  initialConversations: ConversationItem[];
  currentUserId: string;
}

export default function ChatSidebar({ initialConversations, currentUserId }: ChatSidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [isNewDMOpen, setIsNewDMOpen] = useState(false);
  const [isNewGroupOpen, setIsNewGroupOpen] = useState(false);
  const [isJoinGroupOpen, setIsJoinGroupOpen] = useState(false);

  // New DM State
  const [dmSearch, setDmSearch] = useState("");
  const [dmResults, setDmResults] = useState<any[]>([]);
  const [isSearchingUsers, startSearchTransition] = useTransition();

  // New Group State
  const [groupName, setGroupName] = useState("");
  const [groupDesc, setGroupDesc] = useState("");
  
  // Join Group State
  const [inviteCode, setInviteCode] = useState("");

  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  // Filter conversations in sidebar
  const filteredConversations = initialConversations.filter(c =>
    c.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleDmSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setDmSearch(val);
    if (!val.trim()) {
      setDmResults([]);
      return;
    }

    startSearchTransition(async () => {
      const res = await searchUsersToMessage(val);
      setDmResults(res.users || []);
    });
  };

  const handleStartDM = (targetUserId: string) => {
    startTransition(async () => {
      const res = await createDM(targetUserId);
      if (res.error) {
        setError(res.error);
      } else if (res.conversationId) {
        setIsNewDMOpen(false);
        setDmSearch("");
        setDmResults([]);
        router.push(`/chat/${res.conversationId}`);
        router.refresh();
      }
    });
  };

  const handleCreateGroupSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!groupName.trim()) return;

    startTransition(async () => {
      const res = await createGroup({ name: groupName, description: groupDesc });
      if (res.error) {
        setError(res.error);
      } else if (res.conversationId) {
        setIsNewGroupOpen(false);
        setGroupName("");
        setGroupDesc("");
        router.push(`/chat/${res.conversationId}`);
        router.refresh();
      }
    });
  };

  const handleJoinGroupSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!inviteCode.trim()) return;

    startTransition(async () => {
      const res = await joinGroupWithInvite(inviteCode);
      if (res.error) {
        setError(res.error);
      } else if (res.conversationId) {
        setIsJoinGroupOpen(false);
        setInviteCode("");
        router.push(`/chat/${res.conversationId}`);
        router.refresh();
      }
    });
  };

  const statusColors: Record<string, string> = {
    ONLINE: "bg-green-500",
    IDLE: "bg-amber-500",
    DND: "bg-red-500",
    OFFLINE: "bg-neutral-400"
  };

  return (
    <div className="w-80 border-r border-neutral-200 bg-neutral-50 h-[calc(100vh-44px)] flex flex-col select-none">
      {/* Sidebar Search Area */}
      <div className="p-4 space-y-3 flex-shrink-0">
        <div className="relative">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-neutral-400" />
          <input
            type="text"
            placeholder="Search conversations..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-white border border-neutral-200 rounded-apple-sm pl-9 pr-4 py-2 text-xs focus:outline-none focus:border-primary"
          />
        </div>

        {/* Action button grids */}
        <div className="grid grid-cols-3 gap-2">
          <button
            onClick={() => setIsNewDMOpen(true)}
            className="bg-white hover:bg-neutral-100 border border-neutral-200 text-neutral-700 font-semibold text-[10px] uppercase tracking-wider py-2 rounded-apple-sm flex flex-col items-center justify-center space-y-1 transition-all cursor-pointer"
          >
            <MessageSquare className="w-3.5 h-3.5 text-primary" />
            <span>New DM</span>
          </button>
          
          <button
            onClick={() => setIsNewGroupOpen(true)}
            className="bg-white hover:bg-neutral-100 border border-neutral-200 text-neutral-700 font-semibold text-[10px] uppercase tracking-wider py-2 rounded-apple-sm flex flex-col items-center justify-center space-y-1 transition-all cursor-pointer"
          >
            <Users className="w-3.5 h-3.5 text-purple-500" />
            <span>Group</span>
          </button>

          <button
            onClick={() => setIsJoinGroupOpen(true)}
            className="bg-white hover:bg-neutral-100 border border-neutral-200 text-neutral-700 font-semibold text-[10px] uppercase tracking-wider py-2 rounded-apple-sm flex flex-col items-center justify-center space-y-1 transition-all cursor-pointer"
          >
            <LinkIcon className="w-3.5 h-3.5 text-green-500" />
            <span>Join</span>
          </button>
        </div>
      </div>

      {/* Conversations List */}
      <div className="flex-1 overflow-y-auto divide-y divide-neutral-200/50">
        {filteredConversations.length > 0 ? (
          filteredConversations.map((c) => {
            const isActive = pathname === `/chat/${c.id}`;
            const lastMsgText = c.lastMessage
              ? c.lastMessage.isDeleted 
                ? "This message was deleted." 
                : c.lastMessage.content
              : "No messages yet.";
            
            // Check unread
            // If we have messages, and either no lastReadMessageId or lastReadMessageId is not the latest message ID
            const isUnread = c.lastMessage && c.lastReadMessageId !== c.lastMessage.id && c.lastMessage.senderId !== currentUserId;

            return (
              <Link
                key={c.id}
                href={`/chat/${c.id}`}
                className={`p-3.5 flex items-center justify-between transition-colors block ${
                  isActive 
                    ? "bg-white border-l-4 border-primary" 
                    : isUnread 
                      ? "bg-primary/[0.02] hover:bg-neutral-100/70"
                      : "hover:bg-neutral-100"
                }`}
              >
                <div className="flex items-center space-x-3 min-w-0 flex-1">
                  {/* Avatar wrapper */}
                  <div className="relative flex-shrink-0">
                    <div className="w-10 h-10 rounded-full bg-neutral-200 border border-neutral-200 overflow-hidden flex items-center justify-center">
                      {c.avatarUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={c.avatarUrl} alt={c.name} className="w-full h-full object-cover" />
                      ) : c.isGroup ? (
                        <Users className="w-5 h-5 text-neutral-400" />
                      ) : (
                        <UserIcon className="w-5 h-5 text-neutral-400" />
                      )}
                    </div>
                    {/* Status dot */}
                    {!c.isGroup && (
                      <div className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-neutral-50 ${statusColors[c.onlineStatus] || "bg-neutral-400"}`} />
                    )}
                  </div>

                  {/* Text details */}
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex items-center justify-between">
                      <span className={`text-xs truncate block ${isUnread ? "font-bold text-black" : "font-semibold text-neutral-800"} flex items-center gap-1`}>
                        {c.isPinned && <Pin className="w-3 h-3 text-primary flex-shrink-0 rotate-45" />}
                        <span className="truncate">{c.name}</span>
                      </span>
                    </div>
                    <span className="text-[11px] text-neutral-500 truncate block">
                      {c.lastMessage && `${c.lastMessage.sender.username || "user"}: `}
                      {lastMsgText}
                    </span>
                  </div>
                </div>

                {isUnread && (
                  <div className="w-2.5 h-2.5 rounded-full bg-primary flex-shrink-0 ml-2 shadow-sm" />
                )}
              </Link>
            );
          })
        ) : (
          <div className="p-8 text-center space-y-2">
            <MessageSquare className="w-8 h-8 text-neutral-300 mx-auto" />
            <p className="text-xs text-neutral-500">No conversations active.</p>
          </div>
        )}
      </div>

      {/* New DM Modal */}
      {isNewDMOpen && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
          <div className="bg-white border border-neutral-200 rounded-apple-lg max-w-sm w-full p-6 space-y-4 shadow-lg">
            <div className="flex justify-between items-center">
              <h3 className="text-sm font-bold uppercase tracking-wider text-black">New Conversation</h3>
              <button onClick={() => { setIsNewDMOpen(false); setDmSearch(""); setDmResults([]); }} className="p-1 hover:bg-neutral-100 rounded-apple-xs cursor-pointer">
                <X className="w-4 h-4 text-neutral-500" />
              </button>
            </div>

            <div className="relative">
              <Search className="absolute left-3 top-2.5 w-4 h-4 text-neutral-400" />
              <input
                type="text"
                placeholder="Search username or display name..."
                value={dmSearch}
                onChange={handleDmSearchChange}
                className="w-full bg-white border border-neutral-200 rounded-apple-sm pl-9 pr-4 py-2 text-xs focus:outline-none focus:border-black"
                autoFocus
              />
            </div>

            {error && <p className="text-xs text-red-600 font-semibold">{error}</p>}

            <div className="max-h-60 overflow-y-auto divide-y divide-neutral-100 border border-neutral-100 rounded-apple-sm">
              {isSearchingUsers ? (
                <p className="text-xs text-center py-4 text-neutral-400">Searching...</p>
              ) : dmResults.length > 0 ? (
                dmResults.map((u) => (
                  <button
                    key={u.id}
                    onClick={() => handleStartDM(u.id)}
                    className="w-full p-3 text-left hover:bg-neutral-50 flex items-center space-x-3 text-xs transition-colors cursor-pointer"
                  >
                    <div className="w-8 h-8 rounded-full bg-neutral-100 overflow-hidden flex items-center justify-center border border-neutral-200 flex-shrink-0">
                      {u.avatarUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={u.avatarUrl} alt={u.username} className="w-full h-full object-cover" />
                      ) : (
                        <UserIcon className="w-4 h-4 text-neutral-400" />
                      )}
                    </div>
                    <div>
                      <p className="font-semibold text-black">{u.name || u.username}</p>
                      <p className="text-[10px] text-neutral-500 font-mono">@{u.username}</p>
                    </div>
                  </button>
                ))
              ) : dmSearch ? (
                <p className="text-xs text-center py-4 text-neutral-400">No users found.</p>
              ) : (
                <p className="text-xs text-center py-4 text-neutral-400">Type a name to search.</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* New Group Modal */}
      {isNewGroupOpen && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
          <form onSubmit={handleCreateGroupSubmit} className="bg-white border border-neutral-200 rounded-apple-lg max-w-sm w-full p-6 space-y-4 shadow-lg">
            <div className="flex justify-between items-center">
              <h3 className="text-sm font-bold uppercase tracking-wider text-black">Create Group Chat</h3>
              <button type="button" onClick={() => setIsNewGroupOpen(false)} className="p-1 hover:bg-neutral-100 rounded-apple-xs cursor-pointer">
                <X className="w-4 h-4 text-neutral-500" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-neutral-700 uppercase tracking-wider mb-1">Group Name</label>
                <input
                  type="text"
                  placeholder="Design Team, Weekend Fishing..."
                  value={groupName}
                  onChange={(e) => setGroupName(e.target.value)}
                  className="w-full bg-white border border-neutral-200 rounded-apple-sm px-3 py-2 focus:outline-none focus:border-black"
                  required
                />
              </div>

              <div>
                <label className="block font-bold text-neutral-700 uppercase tracking-wider mb-1">Description (Optional)</label>
                <textarea
                  placeholder="What is this group about?"
                  value={groupDesc}
                  onChange={(e) => setGroupDesc(e.target.value)}
                  rows={3}
                  className="w-full bg-white border border-neutral-200 rounded-apple-sm px-3 py-2 focus:outline-none focus:border-black resize-none"
                />
              </div>
            </div>

            {error && <p className="text-xs text-red-600 font-semibold">{error}</p>}

            <button
              type="submit"
              disabled={isPending}
              className="w-full bg-black text-white hover:bg-neutral-800 text-xs font-semibold py-2.5 rounded-apple-pill cursor-pointer transition-colors"
            >
              {isPending ? "Creating..." : "Create Group"}
            </button>
          </form>
        </div>
      )}

      {/* Join Group Modal */}
      {isJoinGroupOpen && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
          <form onSubmit={handleJoinGroupSubmit} className="bg-white border border-neutral-200 rounded-apple-lg max-w-sm w-full p-6 space-y-4 shadow-lg">
            <div className="flex justify-between items-center">
              <h3 className="text-sm font-bold uppercase tracking-wider text-black">Join Group</h3>
              <button type="button" onClick={() => setIsJoinGroupOpen(false)} className="p-1 hover:bg-neutral-100 rounded-apple-xs cursor-pointer">
                <X className="w-4 h-4 text-neutral-500" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-neutral-700 uppercase tracking-wider mb-1">Invite Code</label>
                <input
                  type="text"
                  placeholder="e.g. x7a1"
                  value={inviteCode}
                  onChange={(e) => setInviteCode(e.target.value)}
                  className="w-full bg-white border border-neutral-200 rounded-apple-sm px-3 py-2 focus:outline-none focus:border-black font-mono"
                  required
                />
              </div>
            </div>

            {error && <p className="text-xs text-red-600 font-semibold">{error}</p>}

            <button
              type="submit"
              disabled={isPending}
              className="w-full bg-black text-white hover:bg-neutral-800 text-xs font-semibold py-2.5 rounded-apple-pill cursor-pointer transition-colors"
            >
              {isPending ? "Joining..." : "Join Group"}
            </button>
          </form>
        </div>
      )}

    </div>
  );
}
