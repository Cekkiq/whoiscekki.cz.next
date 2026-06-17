"use client";

import React, { useState, useEffect, useRef, useTransition } from "react";
import { useRouter } from "next/navigation";
import { 
  sendMessage, 
  editMessage, 
  deleteMessage, 
  toggleMessageReaction, 
  manageGroupMember,
  regenerateInviteCode,
  getConversation,
  updateGroupSettings,
  leaveGroup,
  deleteChat,
  togglePinConversation
} from "@/lib/actions/chat";
import { 
  Send, 
  Paperclip, 
  Smile, 
  CornerUpLeft, 
  Edit2, 
  Trash2, 
  X, 
  Users, 
  Info, 
  Copy, 
  RefreshCw, 
  ChevronRight, 
  Shield, 
  UserMinus, 
  UserPlus, 
  MoreVertical,
  CheckCircle,
  FileText,
  Download,
  AlertCircle,
  MessageSquare,
  User as UserIcon,
  UploadCloud,
  Pin,
  PinOff,
  LogOut
} from "lucide-react";
import Link from "next/link";

interface MemberItem {
  userId: string;
  username: string;
  name: string | null;
  avatarUrl: string | null;
  role: string;
}

interface AttachmentItem {
  id: string;
  fileName: string;
  fileSize: number;
  fileUrl: string;
  mimeType: string;
}

interface ReactionItem {
  id: string;
  emoji: string;
  userId: string;
  user: {
    id: string;
    username: string | null;
    name: string | null;
  };
}

interface MessageItem {
  id: string;
  conversationId: string;
  senderId: string;
  content: string;
  isEdited: boolean;
  isDeleted: boolean;
  replyToId: string | null;
  createdAt: Date | string;
  updatedAt: Date | string;
  sender: {
    id: string;
    username: string;
    name: string | null;
    avatarUrl: string | null;
  };
  attachments: AttachmentItem[];
  reactions: ReactionItem[];
  replyTo?: {
    content: string;
    sender: {
      username: string;
      name: string | null;
    };
  } | null;
}

interface ConversationDetails {
  id: string;
  isGroup: boolean;
  name: string;
  avatarUrl: string | null;
  description: string | null;
  inviteCode: string | null;
  members: MemberItem[];
  messages: MessageItem[];
  role: string;
  isPinned?: boolean;
}

interface ChatViewportProps {
  initialConversation: ConversationDetails;
  currentUserId: string;
}

const COMMON_EMOJIS = ["👍", "❤️", "😂", "😮", "😢", "🔥"];

export default function ChatViewport({ initialConversation, currentUserId }: ChatViewportProps) {
  const router = useRouter();
  const [conv, setConv] = useState<ConversationDetails>(initialConversation);
  const [inputText, setInputText] = useState("");
  const [isPending, startTransition] = useTransition();

  // Polling State
  const [isPolling, setIsPolling] = useState(true);

  // Group Details Drawer
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  // Message Actions
  const [replyTarget, setReplyTarget] = useState<MessageItem | null>(null);
  const [editTarget, setEditTarget] = useState<MessageItem | null>(null);

  // Chat Action States
  const [isHeaderMenuOpen, setIsHeaderMenuOpen] = useState(false);
  const [isLeaveOwnerModalOpen, setIsLeaveOwnerModalOpen] = useState(false);
  const [isLeaveConfirmOpen, setIsLeaveConfirmOpen] = useState(false);
  const [transferOwnerId, setTransferOwnerId] = useState("");

  // Attachment upload states
  const [uploadingFile, setUploadingFile] = useState(false);
  const [attachment, setAttachment] = useState<{ fileName: string; fileSize: number; fileUrl: string; mimeType: string } | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [copiedInvite, setCopiedInvite] = useState(false);

  // Simulated Typing indicator
  const [isTyping, setIsTyping] = useState(false);

  // Group details edit states
  const [editGroupName, setEditGroupName] = useState(conv.name);
  const [editGroupDesc, setEditGroupDesc] = useState(conv.description || "");
  const [editGroupAvatar, setEditGroupAvatar] = useState(conv.avatarUrl || "");
  const groupAvatarInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setEditGroupName(conv.name);
    setEditGroupDesc(conv.description || "");
    setEditGroupAvatar(conv.avatarUrl || "");
  }, [conv.id, conv.name, conv.description, conv.avatarUrl]);

  // Poll conversation updates
  useEffect(() => {
    if (!isPolling) return;

    const interval = setInterval(async () => {
      try {
        const res = await getConversation(conv.id);
        if (res.conversation) {
          setConv(res.conversation as any);
        }
      } catch (err) {
        console.error("Failed to poll chat updates", err);
      }
    }, 1500);

    return () => clearInterval(interval);
  }, [isPolling, conv.id]);

  // Scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [conv.messages.length, isTyping]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() && !attachment) return;

    const contentToSend = inputText;
    const attachmentToSend = attachment;

    setInputText("");
    setAttachment(null);
    setReplyTarget(null);

    startTransition(async () => {
      await sendMessage({
        conversationId: conv.id,
        content: contentToSend,
        replyToId: replyTarget?.id,
        attachments: attachmentToSend ? [attachmentToSend] : undefined
      });
      // Refresh conversation state immediately
      const res = await getConversation(conv.id);
      if (res.conversation) {
        setConv(res.conversation as any);
      }
    });
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget || !inputText.trim()) return;

    const messageId = editTarget.id;
    const updatedContent = inputText;

    setInputText("");
    setEditTarget(null);

    startTransition(async () => {
      await editMessage(messageId, updatedContent);
      const res = await getConversation(conv.id);
      if (res.conversation) {
        setConv(res.conversation as any);
      }
    });
  };

  const handleStartEdit = (message: MessageItem) => {
    setEditTarget(message);
    setInputText(message.content);
    setReplyTarget(null);
  };

  const handleDeleteMessage = (messageId: string) => {
    if (!confirm("Are you sure you want to delete this message?")) return;

    startTransition(async () => {
      await deleteMessage(messageId);
      const res = await getConversation(conv.id);
      if (res.conversation) {
        setConv(res.conversation as any);
      }
    });
  };

  const handleReact = (messageId: string, emoji: string) => {
    startTransition(async () => {
      await toggleMessageReaction(messageId, emoji);
      const res = await getConversation(conv.id);
      if (res.conversation) {
        setConv(res.conversation as any);
      }
    });
  };

  // Upload file attachment
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingFile(true);
    setUploadError(null);

    try {
      const headers = new Headers();
      headers.append("x-filename", encodeURIComponent(file.name));
      headers.append("content-type", file.type || "application/octet-stream");
      headers.append("x-upload-purpose", "chat-attachment");

      const response = await fetch("/api/files/upload", {
        method: "POST",
        headers,
        body: file
      });

      const data = await response.json();
      if (data.error) {
        setUploadError(data.error);
      } else if (data.file) {
        setAttachment({
          fileName: data.file.originalName,
          fileSize: Math.round(data.file.sizeInMb * 1024 * 1024),
          fileUrl: `/api/files/download?id=${data.file.id}`,
          mimeType: data.file.mimeType
        });
      }
    } catch (err) {
      setUploadError("Failed to upload attachment.");
    } finally {
      setUploadingFile(false);
    }
  };

  const copyInviteCode = () => {
    if (!conv.inviteCode) return;
    navigator.clipboard.writeText(conv.inviteCode);
    setCopiedInvite(true);
    setTimeout(() => setCopiedInvite(false), 2000);
  };

  const handleRegenerateInvite = () => {
    if (!confirm("Regenerate invite code? Existing invites will stop working.")) return;

    startTransition(async () => {
      const res = await regenerateInviteCode(conv.id);
      if (res.success && res.inviteCode) {
        setConv(prev => ({ ...prev, inviteCode: res.inviteCode || null }));
      }
    });
  };

  const handleMemberAction = (targetUserId: string, action: "KICK" | "PROMOTE" | "DEMOTE") => {
    if (!confirm(`Are you sure you want to perform action: ${action}?`)) return;

    startTransition(async () => {
      const res = await manageGroupMember(conv.id, targetUserId, action);
      if (res.error) {
        alert(res.error);
      } else {
        const updated = await getConversation(conv.id);
      }
    });
  };

  const handleGroupAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const headers = new Headers();
      headers.append("x-filename", encodeURIComponent(file.name));
      headers.append("content-type", file.type || "application/octet-stream");

      const response = await fetch("/api/files/upload", {
        method: "POST",
        headers,
        body: file
      });

      const data = await response.json();
      if (data.file) {
        setEditGroupAvatar(`/api/files/download?id=${data.file.id}`);
      }
    } catch (err) {
      console.error("Group avatar upload failed", err);
    }
  };

  const handleGroupSettingsSave = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const res = await updateGroupSettings(conv.id, {
        name: editGroupName,
        description: editGroupDesc,
        avatarUrl: editGroupAvatar
      });
      if (res.error) {
        alert(res.error);
      } else {
        const updated = await getConversation(conv.id);
        if (updated.conversation) setConv(updated.conversation as any);
      }
    });
  };

  const handlePinToggle = () => {
    setIsHeaderMenuOpen(false);
    startTransition(async () => {
      const res = await togglePinConversation(conv.id);
      if (res.error) {
        alert(res.error);
      } else {
        const updated = await getConversation(conv.id);
        if (updated.conversation) {
          setConv(updated.conversation as any);
        }
        router.refresh();
      }
    });
  };

  const handleDeleteChat = () => {
    setIsHeaderMenuOpen(false);
    if (!confirm("Are you sure you want to delete this conversation? It will disappear from your inbox, but the other user will still keep the history.")) return;
    
    startTransition(async () => {
      const res = await deleteChat(conv.id);
      if (res.error) {
        alert(res.error);
      } else {
        router.push("/chat");
        router.refresh();
      }
    });
  };

  const handleLeaveGroupClick = () => {
    setIsHeaderMenuOpen(false);
    if (conv.role === "OWNER") {
      const otherMembers = conv.members.filter(m => m.userId !== currentUserId);
      if (otherMembers.length > 0) {
        setIsLeaveOwnerModalOpen(true);
        setTransferOwnerId(otherMembers[0].userId);
      } else {
        setIsLeaveConfirmOpen(true);
      }
    } else {
      setIsLeaveConfirmOpen(true);
    }
  };

  const handleConfirmLeaveGroup = () => {
    setIsLeaveConfirmOpen(false);
    startTransition(async () => {
      const res = await leaveGroup(conv.id);
      if (res.error) {
        alert(res.error);
      } else {
        router.push("/chat");
        router.refresh();
      }
    });
  };

  const handleConfirmLeaveGroupWithOwnerTransfer = () => {
    if (!transferOwnerId) return;
    setIsLeaveOwnerModalOpen(false);
    startTransition(async () => {
      const res = await leaveGroup(conv.id, transferOwnerId);
      if (res.error) {
        alert(res.error);
      } else {
        router.push("/chat");
        router.refresh();
      }
    });
  };

  const otherMemberName = () => {
    if (conv.isGroup) return conv.name;
    const other = conv.members.find(m => m.userId !== currentUserId);
    return other ? (other.name || other.username) : "Direct Message";
  };

  return (
    <div className="flex-1 flex flex-row h-full relative overflow-hidden bg-white">
      {/* Center Chat Core */}
      <div className="flex-1 flex flex-col h-full overflow-hidden border-r border-neutral-100">
        
        {/* Header Bar */}
        <div className="h-14 border-b border-neutral-200 px-6 flex items-center justify-between flex-shrink-0 bg-white z-10">
          <div>
            <div className="flex items-center space-x-2">
              <span className="text-xs font-semibold text-neutral-800">{otherMemberName()}</span>
              {conv.isGroup && (
                <span className="text-[10px] font-bold uppercase bg-neutral-100 text-neutral-600 px-1.5 py-0.5 rounded-sm">
                  Group
                </span>
              )}
            </div>
            {!conv.isGroup && conv.members.find(m => m.userId !== currentUserId) && (
              <p className="text-[10px] text-neutral-400 font-mono mt-0.5">
                @{conv.members.find(m => m.userId !== currentUserId)?.username}
              </p>
            )}
            {conv.isGroup && conv.description && (
              <p className="text-[10px] text-neutral-400 truncate mt-0.5 max-w-sm">
                {conv.description}
              </p>
            )}
          </div>

          <div className="flex items-center space-x-2 relative">
            {conv.isGroup && (
              <button
                onClick={() => setIsDrawerOpen(!isDrawerOpen)}
                className={`p-2 rounded-apple-xs transition-colors cursor-pointer ${
                  isDrawerOpen ? "bg-neutral-100 text-black" : "text-neutral-500 hover:text-black hover:bg-neutral-50"
                }`}
                title="Group info & settings"
              >
                <Info className="w-4 h-4" />
              </button>
            )}

            {/* Conversation Options Dropdown (Pin, Delete/Hide, Leave Group) */}
            <div className="relative">
              <button
                onClick={() => setIsHeaderMenuOpen(!isHeaderMenuOpen)}
                className={`p-2 rounded-apple-xs transition-colors cursor-pointer text-neutral-500 hover:text-black hover:bg-neutral-50 ${
                  isHeaderMenuOpen ? "bg-neutral-100 text-black" : ""
                }`}
                title="Chat Options"
              >
                <MoreVertical className="w-4 h-4" />
              </button>

              {isHeaderMenuOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setIsHeaderMenuOpen(false)} />
                  
                  <div className="absolute right-0 top-full mt-1 w-44 bg-white border border-neutral-200 rounded-apple-sm shadow-lg py-1.5 z-50 text-left text-xs text-neutral-700 animate-in fade-in duration-100">
                    <button
                      onClick={handlePinToggle}
                      className="w-full px-3.5 py-2 hover:bg-neutral-50 flex items-center space-x-2 text-black font-semibold cursor-pointer border-none bg-transparent"
                    >
                      {conv.isPinned ? (
                        <>
                          <PinOff className="w-3.5 h-3.5 text-neutral-500" />
                          <span>Unpin Chat</span>
                        </>
                      ) : (
                        <>
                          <Pin className="w-3.5 h-3.5 text-primary" />
                          <span>Pin Chat</span>
                        </>
                      )}
                    </button>

                    <button
                      onClick={handleDeleteChat}
                      className="w-full px-3.5 py-2 hover:bg-red-50 flex items-center space-x-2 text-red-600 font-semibold cursor-pointer border-t border-neutral-100 border-none bg-transparent"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete Chat</span>
                    </button>

                    {conv.isGroup && (
                      <button
                        onClick={handleLeaveGroupClick}
                        className="w-full px-3.5 py-2 hover:bg-red-50 flex items-center space-x-2 text-red-600 font-semibold cursor-pointer border-t border-neutral-100 border-none bg-transparent"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        <span>Leave Group</span>
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Messages List Area */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-white">
          {conv.messages.length > 0 ? (
            conv.messages.map((message) => {
              const isMe = message.senderId === currentUserId;
              const hasReactions = message.reactions && message.reactions.length > 0;

              return (
                <div 
                  key={message.id} 
                  className={`flex flex-col space-y-1 group max-w-2xl ${
                    isMe ? "ml-auto items-end text-right" : "mr-auto items-start text-left"
                  }`}
                >
                  {/* Reply Reference Header */}
                  {message.replyTo && (
                    <div className="flex items-center space-x-1.5 text-[11px] text-neutral-400 mb-0.5">
                      <CornerUpLeft className="w-3 h-3 flex-shrink-0" />
                      <span>
                        Replying to @{message.replyTo.sender.username || "user"}:
                      </span>
                      <span className="truncate max-w-xs italic font-normal">
                        &ldquo;{message.replyTo.content}&rdquo;
                      </span>
                    </div>
                  )}

                  {/* Sender Name block */}
                  <div className="flex items-center space-x-2 text-[11px]">
                    <span className="font-semibold text-neutral-700">
                      {message.sender.name || message.sender.username}
                    </span>
                    <span className="text-neutral-400 font-mono text-[9px]">
                      {new Date(message.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>

                  {/* Message Bubble Container */}
                  <div className="relative">
                    <div 
                      className={`px-4.5 py-3 rounded-apple-md text-sm leading-relaxed ${
                        message.isDeleted 
                          ? "bg-neutral-50 text-neutral-400 border border-neutral-200 italic" 
                          : isMe 
                            ? "bg-primary text-white" 
                            : "bg-neutral-100 text-black border border-neutral-200"
                      }`}
                    >
                      <p className="whitespace-pre-wrap">{message.content}</p>

                      {/* Attachments inside bubble */}
                      {message.attachments && message.attachments.map((att) => {
                        const isImage = att.mimeType.startsWith("image/");
                        return (
                          <div key={att.id} className="mt-3 border-t border-white/20 pt-2 space-y-2">
                            {isImage ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img 
                                src={att.fileUrl} 
                                alt={att.fileName} 
                                className="max-w-xs max-h-48 rounded-sm object-cover border border-black/10" 
                              />
                            ) : (
                              <div className="flex items-center space-x-2.5 p-2 bg-black/10 rounded-sm">
                                <FileText className="w-4 h-4" />
                                <div className="text-left min-w-0 flex-1">
                                  <p className="text-xs truncate font-semibold">{att.fileName}</p>
                                  <p className="text-[9px] opacity-60">{(att.fileSize / 1024).toFixed(0)} KB</p>
                                </div>
                                <a 
                                  href={att.fileUrl} 
                                  download 
                                  className="p-1.5 hover:bg-black/20 rounded-apple-xs flex-shrink-0"
                                >
                                  <Download className="w-3.5 h-3.5" />
                                </a>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {/* Quick Reactions block */}
                    {hasReactions && (
                      <div className="flex flex-wrap gap-1 mt-1.5">
                        {message.reactions.map((react) => (
                          <button
                            key={react.id}
                            onClick={() => handleReact(message.id, react.emoji)}
                            className="bg-neutral-50 hover:bg-neutral-100 border border-neutral-200 rounded-apple-xs px-2 py-0.5 text-xs flex items-center space-x-1 cursor-pointer transition-all active:scale-95"
                          >
                            <span>{react.emoji}</span>
                            <span className="text-[9px] text-neutral-500 font-mono">
                              {react.user.username}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}

                    {/* Floating Controls (Visible on hover) */}
                    {!message.isDeleted && (
                      <div className={`absolute top-1/2 -translate-y-1/2 flex items-center bg-white border border-neutral-200 shadow-xs rounded-apple-sm px-1.5 py-1 z-20 space-x-1 opacity-0 group-hover:opacity-100 transition-opacity duration-150 ${
                        isMe ? "right-full mr-2" : "left-full ml-2"
                      }`}>
                        {/* Reaction Pills */}
                        {COMMON_EMOJIS.map(emoji => (
                          <button 
                            key={emoji}
                            onClick={() => handleReact(message.id, emoji)}
                            className="hover:scale-125 transition-transform p-0.5 text-xs cursor-pointer"
                          >
                            {emoji}
                          </button>
                        ))}
                        <div className="w-px h-3 bg-neutral-200 mx-1" />
                        
                        {/* Reply icon */}
                        <button
                          onClick={() => setReplyTarget(message)}
                          title="Reply"
                          className="p-1 hover:bg-neutral-50 text-neutral-400 hover:text-black rounded-apple-xs cursor-pointer"
                        >
                          <CornerUpLeft className="w-3.5 h-3.5" />
                        </button>

                        {/* Edit icon (Me only) */}
                        {isMe && (
                          <button
                            onClick={() => handleStartEdit(message)}
                            title="Edit"
                            className="p-1 hover:bg-neutral-50 text-neutral-400 hover:text-black rounded-apple-xs cursor-pointer"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                        )}

                        {/* Delete icon (Me or Group Admin) */}
                        <button
                          onClick={() => handleDeleteMessage(message.id)}
                          title="Delete"
                          className="p-1 hover:bg-neutral-50 text-neutral-400 hover:text-red-600 rounded-apple-xs cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          ) : (
            <div className="h-full flex flex-col items-center justify-center space-y-2 text-center py-20">
              <MessageSquare className="w-8 h-8 text-neutral-300 mx-auto" />
              <h4 className="text-sm font-semibold text-neutral-700">No Messages Yet</h4>
              <p className="text-xs text-neutral-500 max-w-xs mx-auto">
                Send a message or an attachment below to start conversation.
              </p>
            </div>
          )}

          {/* Typing Indicator */}
          {isTyping && (
            <div className="flex items-center space-x-2 text-neutral-400 text-xs italic mt-2.5">
              <div className="flex space-x-1">
                <span className="w-1.5 h-1.5 bg-neutral-400 rounded-full animate-bounce" />
                <span className="w-1.5 h-1.5 bg-neutral-400 rounded-full animate-bounce [animation-delay:0.2s]" />
                <span className="w-1.5 h-1.5 bg-neutral-400 rounded-full animate-bounce [animation-delay:0.4s]" />
              </div>
              <span>Other member is typing...</span>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input Bar Section */}
        <div className="p-4 border-t border-neutral-200 bg-white flex-shrink-0 space-y-3">
          {/* Reply display widget */}
          {replyTarget && (
            <div className="flex items-center justify-between bg-neutral-50 border border-neutral-200 rounded-apple-sm px-4 py-2 text-xs">
              <div className="flex items-center space-x-2 min-w-0">
                <CornerUpLeft className="w-3.5 h-3.5 text-neutral-400 flex-shrink-0" />
                <span className="font-semibold text-neutral-700 flex-shrink-0">
                  Replying to @{replyTarget.sender.username}:
                </span>
                <span className="truncate italic text-neutral-500">
                  &ldquo;{replyTarget.content}&rdquo;
                </span>
              </div>
              <button 
                onClick={() => setReplyTarget(null)}
                className="p-0.5 hover:bg-neutral-200 rounded-apple-xs cursor-pointer"
              >
                <X className="w-3.5 h-3.5 text-neutral-500" />
              </button>
            </div>
          )}

          {/* Edit display widget */}
          {editTarget && (
            <div className="flex items-center justify-between bg-neutral-50 border border-neutral-200 rounded-apple-sm px-4 py-2 text-xs">
              <div className="flex items-center space-x-2 min-w-0">
                <Edit2 className="w-3.5 h-3.5 text-neutral-400 flex-shrink-0" />
                <span className="font-semibold text-neutral-700 flex-shrink-0">
                  Editing Message:
                </span>
                <span className="truncate italic text-neutral-500">
                  &ldquo;{editTarget.content}&rdquo;
                </span>
              </div>
              <button 
                onClick={() => { setEditTarget(null); setInputText(""); }}
                className="p-0.5 hover:bg-neutral-200 rounded-apple-xs cursor-pointer"
              >
                <X className="w-3.5 h-3.5 text-neutral-500" />
              </button>
            </div>
          )}

          {/* Attachment display widget */}
          {attachment && (
            <div className="flex items-center justify-between bg-primary/5 border border-primary/20 rounded-apple-sm px-4 py-2 text-xs">
              <div className="flex items-center space-x-2 min-w-0 text-primary">
                <Paperclip className="w-3.5 h-3.5 flex-shrink-0" />
                <span className="font-semibold truncate">
                  Attached: {attachment.fileName}
                </span>
                <span className="text-[10px] opacity-75">
                  ({(attachment.fileSize / 1024).toFixed(0)} KB)
                </span>
              </div>
              <button 
                onClick={() => setAttachment(null)}
                className="p-0.5 hover:bg-primary/10 rounded-apple-xs cursor-pointer text-primary"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {uploadError && (
            <div className="flex items-center space-x-2 text-red-600 bg-red-50 border border-red-200 rounded-apple-sm px-4 py-2 text-xs">
              <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
              <span>{uploadError}</span>
            </div>
          )}

          {/* Actual Input form layout */}
          <form onSubmit={editTarget ? handleEditSubmit : handleSend} className="flex items-center space-x-3">
            {/* Attachment Trigger */}
            <input 
              type="file" 
              ref={fileInputRef} 
              onChange={handleFileChange} 
              className="hidden" 
            />
            <button
              type="button"
              disabled={uploadingFile || isPending}
              onClick={() => fileInputRef.current?.click()}
              className="p-2.5 rounded-full border border-neutral-200 bg-neutral-50 text-neutral-500 hover:text-black hover:bg-neutral-100 transition-colors cursor-pointer disabled:opacity-50 flex-shrink-0"
              title="Attach files or media"
            >
              <Paperclip className="w-4 h-4" />
            </button>

            {/* Input Box */}
            <input
              type="text"
              placeholder={editTarget ? "Enter updated message..." : "Type a message... Use @username to mention."}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              className="flex-1 bg-white border border-neutral-200 rounded-apple-pill px-5 py-2.5 text-xs focus:outline-none focus:border-black"
              required={!attachment}
              disabled={uploadingFile}
            />

            {/* Send Button */}
            <button
              type="submit"
              disabled={uploadingFile || isPending}
              className="p-2.5 rounded-full bg-black text-white hover:bg-neutral-800 transition-all cursor-pointer flex-shrink-0 active:scale-95 disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>

      </div>

      {/* Right Drawer (Group Details Panel) */}
      {conv.isGroup && isDrawerOpen && (
        <div className="w-80 bg-neutral-50 border-l border-neutral-200 h-full flex flex-col overflow-y-auto animate-in slide-in-from-right duration-200 flex-shrink-0 select-none">
          <div className="p-5 border-b border-neutral-200 flex items-center justify-between bg-white flex-shrink-0">
            <h3 className="text-xs font-bold uppercase tracking-wider text-black">Group Administration</h3>
            <button 
              onClick={() => setIsDrawerOpen(false)} 
              className="p-1 hover:bg-neutral-100 rounded-apple-xs cursor-pointer"
            >
              <X className="w-4 h-4 text-neutral-500" />
            </button>
          </div>

          <div className="p-6 space-y-6">
            {/* Group details */}
            <div className="text-center space-y-2">
              <div className="w-16 h-16 rounded-full bg-neutral-200 overflow-hidden mx-auto flex items-center justify-center border border-neutral-200">
                {conv.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={conv.avatarUrl} alt={conv.name} className="w-full h-full object-cover" />
                ) : (
                  <Users className="w-8 h-8 text-neutral-400" />
                )}
              </div>
              <div>
                <h4 className="text-sm font-semibold text-black">{conv.name}</h4>
                <p className="text-[10px] text-neutral-400">Created {new Date(initialConversation.messages[0]?.createdAt || new Date()).toLocaleDateString()}</p>
              </div>
            </div>

            {/* Invite Links code card */}
            <div className="bg-white border border-neutral-200 rounded-apple-lg p-4 space-y-2.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block border-b pb-1">Group Invite Code</span>
              <div className="flex items-center justify-between bg-neutral-50 border border-neutral-200 rounded-apple-sm px-3 py-2">
                <span className="font-mono text-xs text-neutral-700">{conv.inviteCode || "None"}</span>
                <div className="flex space-x-1.5">
                  <button 
                    onClick={copyInviteCode}
                    title="Copy Code" 
                    className="p-1 hover:bg-neutral-200 rounded-apple-xs cursor-pointer text-neutral-500 hover:text-black"
                  >
                    {copiedInvite ? <CheckCircle className="w-3.5 h-3.5 text-green-600" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                  
                  {(conv.role === "OWNER" || conv.role === "ADMIN") && (
                    <button 
                      onClick={handleRegenerateInvite}
                      title="Regenerate Invite Code" 
                      className="p-1 hover:bg-neutral-200 rounded-apple-xs cursor-pointer text-neutral-500 hover:text-black"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
              <span className="text-[10px] text-neutral-400 block leading-tight">Users can join by entering this code in the Chat Hub sidebar.</span>
            </div>

            {/* Group Settings Edit Form (Owner / Admin only) */}
            {(conv.role === "OWNER" || conv.role === "ADMIN") && (
              <div className="bg-white border border-neutral-200 rounded-apple-lg p-4 space-y-3">
                <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block border-b pb-1">Group Details Settings</span>
                <form onSubmit={handleGroupSettingsSave} className="space-y-3 text-xs">
                  <div>
                    <label className="block font-bold text-neutral-700 uppercase tracking-wider mb-1">Group Name</label>
                    <input
                      type="text"
                      value={editGroupName}
                      onChange={(e) => setEditGroupName(e.target.value)}
                      className="w-full bg-neutral-50 border border-neutral-200 rounded-apple-sm px-2.5 py-1.5 focus:outline-none focus:border-black text-black"
                      required
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-neutral-700 uppercase tracking-wider mb-1">Description</label>
                    <textarea
                      value={editGroupDesc}
                      onChange={(e) => setEditGroupDesc(e.target.value)}
                      rows={2}
                      className="w-full bg-neutral-50 border border-neutral-200 rounded-apple-sm px-2.5 py-1.5 focus:outline-none focus:border-black resize-none text-black"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-neutral-700 uppercase tracking-wider mb-1">Avatar Image URL</label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={editGroupAvatar}
                        onChange={(e) => setEditGroupAvatar(e.target.value)}
                        className="flex-1 bg-neutral-50 border border-neutral-200 rounded-apple-sm px-2.5 py-1.5 focus:outline-none focus:border-black text-black"
                        placeholder="https://..."
                      />
                      <input 
                        type="file" 
                        ref={groupAvatarInputRef} 
                        onChange={handleGroupAvatarUpload} 
                        className="hidden" 
                        accept="image/*"
                      />
                      <button
                        type="button"
                        onClick={() => groupAvatarInputRef.current?.click()}
                        className="bg-neutral-100 hover:bg-neutral-200 border border-neutral-200 text-neutral-700 rounded-apple-sm px-2.5 font-semibold flex items-center justify-center cursor-pointer"
                        title="Upload file"
                      >
                        <UploadCloud className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={isPending}
                    className="w-full bg-black text-white hover:bg-neutral-800 font-semibold py-1.5 rounded-apple-pill transition-colors cursor-pointer text-center"
                  >
                    Save Group Settings
                  </button>
                </form>
              </div>
            )}

            {/* Members List */}
            <div className="space-y-3">
              <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block border-b pb-1">Group Members ({conv.members.length})</span>
              <div className="space-y-2 pr-1">
                {conv.members.map((member) => {
                  const isTargetMe = member.userId === currentUserId;
                  const isCallerPrivileged = conv.role === "OWNER" || conv.role === "ADMIN";
                  
                  return (
                    <div key={member.userId} className="flex items-center justify-between text-xs p-2 bg-white border border-neutral-100 rounded-apple-sm">
                      <div className="flex items-center space-x-2.5 min-w-0">
                        <div className="w-7 h-7 rounded-full bg-neutral-100 overflow-hidden flex items-center justify-center border border-neutral-200 flex-shrink-0">
                          {member.avatarUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={member.avatarUrl} alt={member.username} className="w-full h-full object-cover" />
                          ) : (
                            <UserIcon className="w-3.5 h-3.5 text-neutral-400" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-black truncate">{member.name || member.username}</p>
                          <p className="text-[9px] text-neutral-500 font-mono">@{member.username}</p>
                        </div>
                      </div>
 
                      <div className="flex items-center space-x-1.5 flex-shrink-0">
                        <span className="text-[9px] font-bold uppercase bg-neutral-100 text-neutral-500 px-1 py-0.5 rounded-sm">
                          {member.role}
                        </span>
 
                        {isCallerPrivileged && !isTargetMe && (
                          <div className="relative group/actions inline-block">
                            <button className="p-1 hover:bg-neutral-100 rounded-apple-xs cursor-pointer text-neutral-400 hover:text-black">
                              <MoreVertical className="w-3.5 h-3.5" />
                            </button>
                            
                            <div className="absolute right-0 top-full bg-white border border-neutral-200 shadow-lg rounded-apple-sm py-1 z-50 hidden group-hover/actions:block w-28 text-left">
                              {member.role === "MEMBER" && (
                                <button
                                  onClick={() => handleMemberAction(member.userId, "PROMOTE")}
                                  className="w-full px-3 py-1.5 text-[10px] hover:bg-neutral-50 text-black block font-semibold flex items-center space-x-1"
                                >
                                  <Shield className="w-3 h-3 text-primary" />
                                  <span>Make Admin</span>
                                </button>
                              )}
                              {member.role === "ADMIN" && conv.role === "OWNER" && (
                                <button
                                  onClick={() => handleMemberAction(member.userId, "DEMOTE")}
                                  className="w-full px-3 py-1.5 text-[10px] hover:bg-neutral-50 text-black block font-semibold flex items-center space-x-1"
                                >
                                  <Shield className="w-3 h-3 text-neutral-500" />
                                  <span>Demote User</span>
                                </button>
                              )}
                              <button
                                onClick={() => handleMemberAction(member.userId, "KICK")}
                                className="w-full px-3 py-1.5 text-[10px] hover:bg-red-50 text-red-600 block font-semibold flex items-center space-x-1"
                              >
                                <UserMinus className="w-3 h-3" />
                                <span>Kick Member</span>
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Leave Group Confirmation Modal */}
      {isLeaveConfirmOpen && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
          <div className="bg-white border border-neutral-200 rounded-apple-lg max-w-sm w-full p-6 space-y-4 shadow-lg text-center">
            <h3 className="text-sm font-bold uppercase tracking-wider text-black">Leave Group Chat</h3>
            <p className="text-xs text-neutral-500 leading-relaxed">
              Are you sure you want to leave &quot;{conv.name}&quot;? You will no longer receive or send messages here.
            </p>
            <div className="flex space-x-3 pt-2">
              <button
                type="button"
                onClick={() => setIsLeaveConfirmOpen(false)}
                className="flex-1 bg-neutral-100 hover:bg-neutral-200 border border-neutral-300 text-black font-semibold text-xs py-2 rounded-apple-pill cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmLeaveGroup}
                className="flex-1 bg-red-600 hover:bg-red-700 text-white font-semibold text-xs py-2 rounded-apple-pill cursor-pointer"
              >
                Leave
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Owner Transfer and Leave Modal */}
      {isLeaveOwnerModalOpen && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
          <div className="bg-white border border-neutral-200 rounded-apple-lg max-w-sm w-full p-6 space-y-4 shadow-lg text-left">
            <div className="text-center space-y-2">
              <h3 className="text-sm font-bold uppercase tracking-wider text-black">Transfer Ownership</h3>
              <p className="text-xs text-neutral-500 leading-relaxed">
                As the owner of &quot;{conv.name}&quot;, you must appoint a new owner before leaving the group.
              </p>
            </div>

            <div className="space-y-3">
              <label className="block text-[10px] font-bold uppercase tracking-wider text-neutral-400 mb-1">Select New Owner</label>
              <select
                value={transferOwnerId}
                onChange={(e) => setTransferOwnerId(e.target.value)}
                className="w-full bg-neutral-50 border border-neutral-200 rounded-apple-sm px-3 py-2 text-xs focus:outline-none focus:border-black text-black"
              >
                {conv.members
                  .filter(m => m.userId !== currentUserId)
                  .map(m => (
                    <option key={m.userId} value={m.userId}>
                      {m.name || m.username} (@{m.username})
                    </option>
                  ))}
              </select>
            </div>

            <div className="flex space-x-3 pt-2">
              <button
                type="button"
                onClick={() => setIsLeaveOwnerModalOpen(false)}
                className="flex-1 bg-neutral-100 hover:bg-neutral-200 border border-neutral-300 text-black font-semibold text-xs py-2 rounded-apple-pill cursor-pointer text-center"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmLeaveGroupWithOwnerTransfer}
                className="flex-1 bg-black text-white hover:bg-neutral-800 font-semibold text-xs py-2 rounded-apple-pill cursor-pointer text-center"
              >
                Appoint & Leave
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
