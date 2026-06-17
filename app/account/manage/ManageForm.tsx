"use client";

import React, { useState, useTransition, useRef } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { startRegistration } from "@simplewebauthn/browser";
import ComingSoonModal from "@/components/ComingSoonModal";
import {
  updateProfile,
  changePassword,
  changeEmail,
  exportUserData,
  deleteUserAccount,
  getTOTPSetupDetails,
  enableTOTP,
  disableTOTP,
  generatePasskeyRegisterOptions,
  verifyPasskeyRegister,
  updatePasskeyPolicy,
  deletePasskey,
  // New actions:
  updateAdvancedProfile,
  updateAccountPreferences,
  updatePrivacySettings,
  updateNotificationSettings,
  revokeActiveSession,
  generateNewBackupCodes,
  disconnectOAuthProvider
} from "@/lib/actions/account";
import { 
  User, 
  Mail, 
  Key, 
  Shield, 
  Database, 
  Download, 
  Trash2, 
  Plus, 
  Check, 
  X,
  Bell,
  Eye,
  Settings,
  Globe,
  Monitor,
  UserCheck,
  UserX,
  Lock,
  Smartphone,
  History,
  Copy,
  UploadCloud,
  FileText
} from "lucide-react";

interface PasskeyItem {
  id: string;
  name: string | null;
  createdAt: Date | string;
}

interface ActiveSessionItem {
  id: string;
  userAgent: string | null;
  ipAddress: string | null;
  location: string | null;
  lastActive: string | Date;
  createdAt: string | Date;
}

interface SecurityLogItem {
  id: string;
  type: string;
  ipAddress: string | null;
  userAgent: string | null;
  location: string | null;
  createdAt: string | Date;
}

interface BackupCodeItem {
  id: string;
  code: string;
  isUsed: boolean;
  createdAt: string | Date;
}

interface UserProps {
  id: string;
  email: string;
  name: string | null;
  username: string | null;
  phoneNumber: string | null;
  role: string;
  isActive: boolean;
  mfaEnabled: boolean;
  passkeyPolicy: "STRICT" | "FAST";
  createdAt: string | Date;
  lastLoginAt: string | Date | null;
  passkeys: PasskeyItem[];
  
  // Profile columns
  avatarUrl: string | null;
  bannerUrl: string | null;
  bio: string | null;
  socialLinks: string | null;
  status: string;

  // Settings
  prefTheme: string;
  prefLanguage: string;
  prefTimezone: string;

  // Notifications
  notifyChat: boolean;
  notifyMention: boolean;
  notifyFriend: boolean;
  notifyFollow: boolean;
  notifyFile: boolean;
  notifySecurity: boolean;
  notifyEmail: boolean;
  notifyBrowser: boolean;

  // Privacy
  privacyWhoCanMessage: string;
  privacyWhoCanFindMe: string;
  privacyWhoCanViewProfile: string;
  privacyWhoCanViewActivity: string;
  privacyWhoCanSeeFollowers: string;
  privacyWhoCanSeeFollowing: string;
  privacySearchVisibility: boolean;
  activityVisibility: boolean;
  onlineStatusVisibility: boolean;

  // Audit and active tracking logs
  activeSessions: ActiveSessionItem[];
  securityLogs: SecurityLogItem[];
  backupCodes: BackupCodeItem[];

  // OAuth settings
  hasPassword?: boolean;
  oauthProvider?: string | null;
  oauthProviderId?: string | null;
}

interface ManageFormProps {
  user: UserProps;
}

type TabType = "profile" | "account" | "security" | "privacy" | "notifications";

export default function ManageForm({ user }: ManageFormProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<TabType>("profile");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [isComingSoonOpen, setIsComingSoonOpen] = useState(false);

  // Avatar and Banner Refs
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const bannerInputRef = useRef<HTMLInputElement>(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [uploadingBanner, setUploadingBanner] = useState(false);

  // 1. Profile Settings State
  const [username, setUsername] = useState(user.username || "");
  const [displayName, setDisplayName] = useState(user.name || "");
  const [avatarUrl, setAvatarUrl] = useState(user.avatarUrl || "");
  const [bannerUrl, setBannerUrl] = useState(user.bannerUrl || "");
  const [bio, setBio] = useState(user.bio || "");
  const [status, setStatus] = useState(user.status || "ONLINE");
  
  // Social links
  const initialSocials = user.socialLinks ? JSON.parse(user.socialLinks) : {};
  const [github, setGithub] = useState(initialSocials.github || "");
  const [twitter, setTwitter] = useState(initialSocials.twitter || "");
  const [website, setWebsite] = useState(initialSocials.website || "");

  // 2. Account Preferences & Auth State
  const [newEmail, setNewEmail] = useState("");
  const [emailPassword, setEmailPassword] = useState("");
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [prefTheme, setPrefTheme] = useState(user.prefTheme || "LIGHT");
  const [prefLanguage, setPrefLanguage] = useState(user.prefLanguage || "en");
  const [prefTimezone, setPrefTimezone] = useState(user.prefTimezone || "UTC");
  const [deletePassword, setDeletePassword] = useState("");

  // 3. Security tab - MFA Setup
  const [totpSetup, setTotpSetup] = useState<{ secret: string; qrCodeUrl: string } | null>(null);
  const [totpCode, setTotpCode] = useState("");
  const [totpDisablePassword, setTotpDisablePassword] = useState("");
  const [isSettingUpTotp, startTotpSetupTransition] = useTransition();
  const [newPasskeyName, setNewPasskeyName] = useState("");
  const [isRegisteringPasskey, startPasskeyRegisterTransition] = useTransition();
  const [backupCodes, setBackupCodes] = useState<string[]>(user.backupCodes.map(b => b.code));

  // 4. Privacy Settings State
  const [privacyWhoCanMessage, setPrivacyWhoCanMessage] = useState(user.privacyWhoCanMessage || "EVERYONE");
  const [privacyWhoCanFindMe, setPrivacyWhoCanFindMe] = useState(user.privacyWhoCanFindMe || "EVERYONE");
  const [privacyWhoCanViewProfile, setPrivacyWhoCanViewProfile] = useState(user.privacyWhoCanViewProfile || "EVERYONE");
  const [privacyWhoCanViewActivity, setPrivacyWhoCanViewActivity] = useState(user.privacyWhoCanViewActivity || "EVERYONE");
  const [privacyWhoCanSeeFollowers, setPrivacyWhoCanSeeFollowers] = useState(user.privacyWhoCanSeeFollowers || "EVERYONE");
  const [privacyWhoCanSeeFollowing, setPrivacyWhoCanSeeFollowing] = useState(user.privacyWhoCanSeeFollowing || "EVERYONE");
  const [privacySearchVisibility, setPrivacySearchVisibility] = useState(user.privacySearchVisibility);
  const [activityVisibility, setActivityVisibility] = useState(user.activityVisibility);
  const [onlineStatusVisibility, setOnlineStatusVisibility] = useState(user.onlineStatusVisibility);

  // 5. Notification Settings State
  const [notifyChat, setNotifyChat] = useState(user.notifyChat);
  const [notifyMention, setNotifyMention] = useState(user.notifyMention);
  const [notifyFriend, setNotifyFriend] = useState(user.notifyFriend);
  const [notifyFollow, setNotifyFollow] = useState(user.notifyFollow);
  const [notifyFile, setNotifyFile] = useState(user.notifyFile);
  const [notifySecurity, setNotifySecurity] = useState(user.notifySecurity);
  const [notifyEmail, setNotifyEmail] = useState(user.notifyEmail);
  const [notifyBrowser, setNotifyBrowser] = useState(user.notifyBrowser);

  const clearMessages = () => {
    setError(null);
    setSuccess(null);
  };

  const handleTabChange = (tab: TabType) => {
    setActiveTab(tab);
    clearMessages();
  };

  // UPLOAD AVATAR / BANNER
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, type: "avatar" | "banner") => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (type === "avatar") setUploadingAvatar(true);
    else setUploadingBanner(true);
    setError(null);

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
      if (data.error) {
        setError(data.error);
      } else if (data.file) {
        const url = `/api/files/download?id=${data.file.id}`;
        if (type === "avatar") setAvatarUrl(url);
        else setBannerUrl(url);
        setSuccess(`${type === "avatar" ? "Avatar" : "Banner"} uploaded successfully. Click Save to store changes.`);
      }
    } catch (err) {
      setError("File upload failed.");
    } finally {
      setUploadingAvatar(false);
      setUploadingBanner(false);
    }
  };

  // 1. SAVE ADVANCED PROFILE
  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    clearMessages();
    startTransition(async () => {
      const socialLinksJson = JSON.stringify({ github, twitter, website });
      const res = await updateAdvancedProfile({
        username,
        name: displayName,
        avatarUrl,
        bannerUrl,
        bio,
        status,
        socialLinks: socialLinksJson
      });

      if (res.error) {
        setError(res.error);
      } else {
        setSuccess(res.success || "Profile details updated.");
        router.refresh();
      }
    });
  };

  // 2. SAVE ACCOUNT PREFERENCES & CORE ACTIONS
  const handleSavePreferences = (e: React.FormEvent) => {
    e.preventDefault();
    clearMessages();
    startTransition(async () => {
      const res = await updateAccountPreferences({
        prefTheme,
        prefLanguage,
        prefTimezone
      });
      if (res.error) {
        setError(res.error);
      } else {
        setSuccess(res.success || "Account preferences updated.");
        router.refresh();
      }
    });
  };

  const handleChangeEmailSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    clearMessages();
    startTransition(async () => {
      const res = await changeEmail(emailPassword, newEmail);
      if (res.error) {
        setError(res.error);
      } else {
        setSuccess(res.success || "Verification email sent to new address.");
        setNewEmail("");
        setEmailPassword("");
        router.refresh();
      }
    });
  };

  const handleChangePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    clearMessages();
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    startTransition(async () => {
      const res = await changePassword({ oldPassword, newPassword });
      if (res.error) {
        setError(res.error);
      } else {
        setSuccess(res.success || "Password changed.");
        setOldPassword("");
        setNewPassword("");
        setConfirmPassword("");
      }
    });
  };

  const handleConnectProvider = (provider: "google" | "github") => {
    clearMessages();
    if (provider === "google") {
      setIsComingSoonOpen(true);
      return;
    }
    startTransition(async () => {
      try {
        await signIn(provider, { callbackUrl: "/account/manage" });
      } catch (err: any) {
        setError(`Failed to trigger connection: ${err.message || err}`);
      }
    });
  };

  const handleDisconnectProvider = (provider: "google" | "github") => {
    if (!confirm(`Are you sure you want to disconnect your ${provider === "google" ? "Google" : "GitHub"} account?`)) {
      return;
    }
    clearMessages();
    startTransition(async () => {
      const res = await disconnectOAuthProvider(provider);
      if (res.error) {
        setError(res.error);
      } else {
        setSuccess(res.success || "Account disconnected successfully.");
        router.refresh();
      }
    });
  };

  // 3. SECURITY - MFA / SESSIONS / AUDIT
  const handleInitTOTP = () => {
    clearMessages();
    startTotpSetupTransition(async () => {
      const res = await getTOTPSetupDetails();
      if (res.error) {
        setError(res.error);
      } else if (res.secret && res.qrCodeUrl) {
        setTotpSetup({ secret: res.secret, qrCodeUrl: res.qrCodeUrl });
      }
    });
  };

  const handleEnableTOTP = (e: React.FormEvent) => {
    e.preventDefault();
    clearMessages();
    if (!totpSetup || !totpCode) return;
    startTransition(async () => {
      const res = await enableTOTP(totpCode, totpSetup.secret);
      if (res.error) {
        setError(res.error);
      } else {
        setSuccess(res.success || "2FA TOTP Enabled!");
        setTotpSetup(null);
        setTotpCode("");
        router.refresh();
      }
    });
  };

  const handleDisableTOTP = (e: React.FormEvent) => {
    e.preventDefault();
    clearMessages();
    startTransition(async () => {
      const res = await disableTOTP(totpDisablePassword);
      if (res.error) {
        setError(res.error);
      } else {
        setSuccess(res.success || "2FA Disabled.");
        setTotpDisablePassword("");
        router.refresh();
      }
    });
  };

  const handleRegisterPasskey = (e: React.FormEvent) => {
    e.preventDefault();
    clearMessages();
    if (!newPasskeyName.trim()) return;

    startPasskeyRegisterTransition(async () => {
      const optsRes = await generatePasskeyRegisterOptions();
      if (optsRes.error || !optsRes.options) {
        setError(optsRes.error || "Failed to generate passkey options.");
        return;
      }

      try {
        const attestationResponse = await startRegistration(optsRes.options as any);
        const verifyRes = await verifyPasskeyRegister(attestationResponse, newPasskeyName);
        if (verifyRes.error) {
          setError(verifyRes.error);
        } else {
          setSuccess(verifyRes.success || "Passkey registered!");
          setNewPasskeyName("");
          router.refresh();
        }
      } catch (err: any) {
        setError(err.message || "Passkey registration cancelled.");
      }
    });
  };

  const handleDeletePasskeyItem = (id: string) => {
    if (!confirm("Are you sure you want to delete this passkey?")) return;
    clearMessages();
    startTransition(async () => {
      const res = await deletePasskey(id);
      if (res.error) setError(res.error);
      else {
        setSuccess(res.success || "Passkey deleted.");
        router.refresh();
      }
    });
  };

  const handleTogglePasskeyPolicy = (currentPolicy: "STRICT" | "FAST") => {
    const target = currentPolicy === "STRICT" ? "FAST" : "STRICT";
    clearMessages();
    startTransition(async () => {
      const res = await updatePasskeyPolicy(target);
      if (res.error) setError(res.error);
      else {
        setSuccess(res.success || "Policy updated.");
        router.refresh();
      }
    });
  };

  const handleGenerateBackupCodes = () => {
    clearMessages();
    startTransition(async () => {
      const res = await generateNewBackupCodes();
      if (res.error) setError(res.error);
      else {
        setBackupCodes(res.codes || []);
        setSuccess(res.success || "New backup codes generated.");
      }
    });
  };

  const handleRevokeSession = (sessionId: string) => {
    clearMessages();
    startTransition(async () => {
      const res = await revokeActiveSession(sessionId);
      if (res.error) setError(res.error);
      else {
        setSuccess(res.success || "Session revoked.");
        router.refresh();
      }
    });
  };

  // 4. PRIVACY SETTINGS
  const handleSavePrivacy = (e: React.FormEvent) => {
    e.preventDefault();
    clearMessages();
    startTransition(async () => {
      const res = await updatePrivacySettings({
        privacyWhoCanMessage,
        privacyWhoCanFindMe,
        privacyWhoCanViewProfile,
        privacyWhoCanViewActivity,
        privacyWhoCanSeeFollowers,
        privacyWhoCanSeeFollowing,
        privacySearchVisibility,
        activityVisibility,
        onlineStatusVisibility
      });
      if (res.error) setError(res.error);
      else {
        setSuccess(res.success || "Privacy settings updated.");
        router.refresh();
      }
    });
  };

  // 5. NOTIFICATION SETTINGS
  const handleSaveNotifications = (e: React.FormEvent) => {
    e.preventDefault();
    clearMessages();
    startTransition(async () => {
      const res = await updateNotificationSettings({
        notifyChat,
        notifyMention,
        notifyFriend,
        notifyFollow,
        notifyFile,
        notifySecurity,
        notifyEmail,
        notifyBrowser
      });
      if (res.error) setError(res.error);
      else {
        setSuccess(res.success || "Notification preferences updated.");
        router.refresh();
      }
    });
  };

  // CORE DATA EXPORT & DELETE
  const handleExportData = () => {
    clearMessages();
    startTransition(async () => {
      const res = await exportUserData();
      if (res.error) {
        setError(res.error);
      } else if (res.data) {
        const blob = new Blob([JSON.stringify(res.data, null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `user-data-${user.id}.json`;
        a.click();
        setSuccess("Account archive downloaded successfully.");
      }
    });
  };

  const handleDeleteAccountSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirm("CRITICAL WARNING: Account deletion is absolute and cannot be undone. Are you sure?")) return;
    clearMessages();
    startTransition(async () => {
      const res = await deleteUserAccount(deletePassword);
      if (res.error) {
        setError(res.error);
      } else {
        alert("Account purged successfully. Redirecting...");
        window.location.href = "/";
      }
    });
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
      
      {/* Sidebar Navigation */}
      <div className="space-y-1">
        <button
          onClick={() => handleTabChange("profile")}
          className={`w-full text-left px-4 py-2.5 rounded-apple-sm text-xs font-semibold flex items-center space-x-3 transition-colors cursor-pointer ${
            activeTab === "profile" ? "bg-black text-white" : "text-neutral-600 hover:bg-neutral-50 hover:text-black"
          }`}
        >
          <User className="w-4 h-4" />
          <span>Profile Settings</span>
        </button>

        <button
          onClick={() => handleTabChange("account")}
          className={`w-full text-left px-4 py-2.5 rounded-apple-sm text-xs font-semibold flex items-center space-x-3 transition-colors cursor-pointer ${
            activeTab === "account" ? "bg-black text-white" : "text-neutral-600 hover:bg-neutral-50 hover:text-black"
          }`}
        >
          <Settings className="w-4 h-4" />
          <span>Account & Preferences</span>
        </button>

        <button
          onClick={() => handleTabChange("security")}
          className={`w-full text-left px-4 py-2.5 rounded-apple-sm text-xs font-semibold flex items-center space-x-3 transition-colors cursor-pointer ${
            activeTab === "security" ? "bg-black text-white" : "text-neutral-600 hover:bg-neutral-50 hover:text-black"
          }`}
        >
          <Shield className="w-4 h-4" />
          <span>Security & 2FA</span>
        </button>

        <button
          onClick={() => handleTabChange("privacy")}
          className={`w-full text-left px-4 py-2.5 rounded-apple-sm text-xs font-semibold flex items-center space-x-3 transition-colors cursor-pointer ${
            activeTab === "privacy" ? "bg-black text-white" : "text-neutral-600 hover:bg-neutral-50 hover:text-black"
          }`}
        >
          <Eye className="w-4 h-4" />
          <span>Privacy Control</span>
        </button>

        <button
          onClick={() => handleTabChange("notifications")}
          className={`w-full text-left px-4 py-2.5 rounded-apple-sm text-xs font-semibold flex items-center space-x-3 transition-colors cursor-pointer ${
            activeTab === "notifications" ? "bg-black text-white" : "text-neutral-600 hover:bg-neutral-50 hover:text-black"
          }`}
        >
          <Bell className="w-4 h-4" />
          <span>Notifications</span>
        </button>
      </div>

      {/* Main Form Content */}
      <div className="md:col-span-3 space-y-6">
        
        {/* Status Messages */}
        {error && (
          <div className="p-4 border border-neutral-200 text-xs font-bold text-red-600 bg-red-50 rounded-apple-sm">
            {error}
          </div>
        )}
        {success && (
          <div className="p-4 border border-neutral-200 text-xs font-bold text-green-700 bg-green-50 rounded-apple-sm">
            {success}
          </div>
        )}

        {/* TAB 1: PROFILE SETTINGS */}
        {activeTab === "profile" && (
          <form onSubmit={handleSaveProfile} className="space-y-6">
            <div className="bg-white border border-neutral-200 rounded-apple-lg p-6 space-y-4">
              <h3 className="text-sm font-bold uppercase tracking-wider text-black border-b pb-2">Public Profile settings</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-black mb-1.5">Username (URL Slug)</label>
                  <div className="relative flex items-center">
                    <span className="absolute left-3.5 text-neutral-400 font-mono text-xs select-none">@</span>
                    <input
                      type="text"
                      value={username}
                      onChange={(e) => setUsername(e.target.value.replace(/^@/, "").trim())}
                      className="w-full bg-white border border-neutral-200 rounded-apple-sm pl-8 pr-4 py-2.5 text-xs text-black focus:outline-none focus:border-black"
                      placeholder="cekkie"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-black mb-1.5">Display Name</label>
                  <input
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="w-full bg-white border border-neutral-200 rounded-apple-sm px-4 py-2.5 text-xs text-black focus:outline-none focus:border-black"
                    placeholder="Greg"
                    required
                  />
                </div>
              </div>

              {/* Avatar upload */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-black mb-1.5">Avatar Image URL</label>
                  <div className="flex space-x-2">
                    <input
                      type="text"
                      value={avatarUrl}
                      onChange={(e) => setAvatarUrl(e.target.value)}
                      className="w-full bg-white border border-neutral-200 rounded-apple-sm px-4 py-2.5 text-xs text-black focus:outline-none focus:border-black"
                      placeholder="https://..."
                    />
                    <input 
                      type="file" 
                      ref={avatarInputRef} 
                      onChange={(e) => handleFileUpload(e, "avatar")} 
                      className="hidden" 
                      accept="image/*"
                    />
                    <button
                      type="button"
                      disabled={uploadingAvatar}
                      onClick={() => avatarInputRef.current?.click()}
                      className="bg-neutral-100 hover:bg-neutral-200 border border-neutral-200 rounded-apple-sm px-4 text-xs font-semibold cursor-pointer disabled:opacity-50 flex items-center justify-center space-x-1.5 whitespace-nowrap"
                    >
                      <UploadCloud className="w-3.5 h-3.5" />
                      <span>{uploadingAvatar ? "..." : "Upload"}</span>
                    </button>
                  </div>
                </div>

                {/* Banner Upload */}
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-black mb-1.5">Banner Image URL</label>
                  <div className="flex space-x-2">
                    <input
                      type="text"
                      value={bannerUrl}
                      onChange={(e) => setBannerUrl(e.target.value)}
                      className="w-full bg-white border border-neutral-200 rounded-apple-sm px-4 py-2.5 text-xs text-black focus:outline-none focus:border-black"
                      placeholder="https://..."
                    />
                    <input 
                      type="file" 
                      ref={bannerInputRef} 
                      onChange={(e) => handleFileUpload(e, "banner")} 
                      className="hidden" 
                      accept="image/*"
                    />
                    <button
                      type="button"
                      disabled={uploadingBanner}
                      onClick={() => bannerInputRef.current?.click()}
                      className="bg-neutral-100 hover:bg-neutral-200 border border-neutral-200 rounded-apple-sm px-4 text-xs font-semibold cursor-pointer disabled:opacity-50 flex items-center justify-center space-x-1.5 whitespace-nowrap"
                    >
                      <UploadCloud className="w-3.5 h-3.5" />
                      <span>{uploadingBanner ? "..." : "Upload"}</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Bio */}
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-black mb-1.5">Biography (Bio)</label>
                <textarea
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  rows={3}
                  className="w-full bg-white border border-neutral-200 rounded-apple-sm px-4 py-2.5 text-xs text-black focus:outline-none focus:border-black resize-none"
                  placeholder="Tell us about yourself..."
                />
              </div>

              {/* Status and Socials */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-black mb-1.5">Default Status</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                    className="w-full bg-white border border-neutral-200 rounded-apple-sm px-4 py-2.5 text-xs text-black focus:outline-none focus:border-black"
                  >
                    <option value="ONLINE">Online</option>
                    <option value="IDLE">Idle</option>
                    <option value="DND">Do Not Disturb</option>
                    <option value="OFFLINE">Invisible / Offline</option>
                  </select>
                </div>

                <div className="space-y-3">
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-black">Social Networks</label>
                  
                  <div className="flex items-center space-x-2">
                    <span className="w-16 text-[10px] font-bold uppercase tracking-wider text-neutral-400">Github</span>
                    <input
                      type="text"
                      value={github}
                      onChange={(e) => setGithub(e.target.value)}
                      placeholder="Username"
                      className="flex-1 bg-white border border-neutral-200 rounded-apple-sm px-3 py-1.5 text-xs focus:outline-none focus:border-black"
                    />
                  </div>

                  <div className="flex items-center space-x-2">
                    <span className="w-16 text-[10px] font-bold uppercase tracking-wider text-neutral-400">Twitter</span>
                    <input
                      type="text"
                      value={twitter}
                      onChange={(e) => setTwitter(e.target.value)}
                      placeholder="Username"
                      className="flex-1 bg-white border border-neutral-200 rounded-apple-sm px-3 py-1.5 text-xs focus:outline-none focus:border-black"
                    />
                  </div>

                  <div className="flex items-center space-x-2">
                    <span className="w-16 text-[10px] font-bold uppercase tracking-wider text-neutral-400">Website</span>
                    <input
                      type="text"
                      value={website}
                      onChange={(e) => setWebsite(e.target.value)}
                      placeholder="domain.com"
                      className="flex-1 bg-white border border-neutral-200 rounded-apple-sm px-3 py-1.5 text-xs focus:outline-none focus:border-black"
                    />
                  </div>
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={isPending}
                  className="bg-black text-white hover:bg-neutral-800 text-xs font-semibold py-2.5 px-6 rounded-apple-pill cursor-pointer transition-colors"
                >
                  Save Profile Changes
                </button>
              </div>

            </div>
          </form>
        )}

        {/* TAB 2: ACCOUNT SETTINGS & CORE PREFERENCES */}
        {activeTab === "account" && (
          <div className="space-y-6">
            
            {/* Core Preferences */}
            <form onSubmit={handleSavePreferences} className="bg-white border border-neutral-200 rounded-apple-lg p-6 space-y-4">
              <h3 className="text-sm font-bold uppercase tracking-wider text-black border-b pb-2">Global Preferences</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs">
                <div>
                  <label className="block font-bold text-black mb-1.5">System Theme</label>
                  <select
                    value={prefTheme}
                    onChange={(e) => setPrefTheme(e.target.value)}
                    className="w-full bg-white border border-neutral-200 rounded-apple-sm px-3 py-2 text-xs"
                  >
                    <option value="LIGHT">Light Theme</option>
                    <option value="DARK">Dark Theme</option>
                    <option value="SYSTEM">Follow System Preferences</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-black mb-1.5">Language</label>
                  <select
                    value={prefLanguage}
                    onChange={(e) => setPrefLanguage(e.target.value)}
                    className="w-full bg-white border border-neutral-200 rounded-apple-sm px-3 py-2 text-xs"
                  >
                    <option value="en">English (US)</option>
                    <option value="cz">Czech (Čeština)</option>
                    <option value="de">German (Deutsch)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-black mb-1.5">Timezone</label>
                  <select
                    value={prefTimezone}
                    onChange={(e) => setPrefTimezone(e.target.value)}
                    className="w-full bg-white border border-neutral-200 rounded-apple-sm px-3 py-2 text-xs"
                  >
                    <option value="UTC">Coordinated Universal Time (UTC)</option>
                    <option value="Europe/Prague">Prague / Europe (CET)</option>
                    <option value="America/New_York">New York / USA (EST)</option>
                    <option value="Asia/Tokyo">Tokyo / Japan (JST)</option>
                  </select>
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={isPending}
                  className="bg-black text-white hover:bg-neutral-800 text-xs font-semibold py-2.5 px-6 rounded-apple-pill cursor-pointer"
                >
                  Save Preferences
                </button>
              </div>
            </form>

            {/* Email update */}
            <form onSubmit={handleChangeEmailSubmit} className="bg-white border border-neutral-200 rounded-apple-lg p-6 space-y-4">
              <h3 className="text-sm font-bold uppercase tracking-wider text-black border-b pb-2">Change Email Address</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
                <div>
                  <label className="block font-bold text-black mb-1.5">New Email Address</label>
                  <input
                    type="email"
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    className="w-full bg-white border border-neutral-200 rounded-apple-sm px-4 py-2.5"
                    placeholder="new@domain.com"
                    required
                  />
                </div>

                <div>
                  <label className="block font-bold text-black mb-1.5">Current Password</label>
                  <input
                    type="password"
                    value={emailPassword}
                    onChange={(e) => setEmailPassword(e.target.value)}
                    className="w-full bg-white border border-neutral-200 rounded-apple-sm px-4 py-2.5"
                    placeholder="••••••••"
                    required
                  />
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={isPending}
                  className="bg-black text-white hover:bg-neutral-800 text-xs font-semibold py-2.5 px-6 rounded-apple-pill cursor-pointer"
                >
                  Change Email
                </button>
              </div>
            </form>

            {/* Password update */}
            <form onSubmit={handleChangePasswordSubmit} className="bg-white border border-neutral-200 rounded-apple-lg p-6 space-y-4">
              <h3 className="text-sm font-bold uppercase tracking-wider text-black border-b pb-2">
                {user.hasPassword ? "Update Password" : "Set Account Password"}
              </h3>
              
              <div className={`grid grid-cols-1 ${user.hasPassword ? 'md:grid-cols-3' : 'md:grid-cols-2'} gap-6 text-xs`}>
                {user.hasPassword && (
                  <div>
                    <label className="block font-bold text-black mb-1.5">Current Password</label>
                    <input
                      type="password"
                      value={oldPassword}
                      onChange={(e) => setOldPassword(e.target.value)}
                      className="w-full bg-white border border-neutral-200 rounded-apple-sm px-4 py-2.5"
                      placeholder="••••••••"
                      required
                    />
                  </div>
                )}

                <div>
                  <label className="block font-bold text-black mb-1.5">New Password</label>
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full bg-white border border-neutral-200 rounded-apple-sm px-4 py-2.5"
                    placeholder="••••••••"
                    required
                  />
                </div>

                <div>
                  <label className="block font-bold text-black mb-1.5">Confirm New Password</label>
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full bg-white border border-neutral-200 rounded-apple-sm px-4 py-2.5"
                    placeholder="••••••••"
                    required
                  />
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={isPending}
                  className="bg-black text-white hover:bg-neutral-800 text-xs font-semibold py-2.5 px-6 rounded-apple-pill cursor-pointer"
                >
                  {user.hasPassword ? "Update Password" : "Set Password"}
                </button>
              </div>
            </form>

            {/* Connected Accounts */}
            <div className="bg-white border border-neutral-200 rounded-apple-lg p-6 space-y-4">
              <h3 className="text-sm font-bold uppercase tracking-wider text-black border-b pb-2">Connected Accounts</h3>
              <p className="text-xs text-neutral-500 leading-relaxed">
                Connect your Google or GitHub account to log in without a password.
              </p>
              
              <div className="space-y-4">
                {/* Google Connection */}
                <div className="flex items-center justify-between p-4 bg-neutral-50 border border-neutral-200 rounded-apple-sm text-xs">
                  <div className="flex items-center space-x-3">
                    <svg className="w-5 h-5" viewBox="0 0 24 24">
                      <path
                        fill="#4285F4"
                        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l3.66-2.85z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.85c.87-2.6 3.3-4.53 6.16-4.53z"
                      />
                    </svg>
                    <div>
                      <p className="font-semibold text-black">Google</p>
                      <p className="text-neutral-500 text-[11px] mt-0.5 font-mono">
                        {user.oauthProvider === "google" ? "CONNECTED" : "NOT CONNECTED"}
                      </p>
                    </div>
                  </div>
                  {user.oauthProvider === "google" ? (
                    <button
                      onClick={() => handleDisconnectProvider("google")}
                      disabled={isPending}
                      className="bg-neutral-100 hover:bg-neutral-200 border border-neutral-200 text-black text-xs font-semibold rounded-apple-pill px-4 py-2 cursor-pointer disabled:opacity-50"
                    >
                      Disconnect
                    </button>
                  ) : (
                    <button
                      onClick={() => handleConnectProvider("google")}
                      disabled={isPending}
                      className="bg-black text-white hover:bg-neutral-800 text-xs font-semibold rounded-apple-pill px-4 py-2 cursor-pointer disabled:opacity-50"
                    >
                      Connect
                    </button>
                  )}
                </div>

                {/* GitHub Connection */}
                <div className="flex items-center justify-between p-4 bg-neutral-50 border border-neutral-200 rounded-apple-sm text-xs">
                  <div className="flex items-center space-x-3">
                    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
                      <path fillRule="evenodd" clipRule="evenodd" d="M12 2C6.477 2 2 6.477 2 12c0 4.42 2.865 8.167 6.839 9.49.5.092.682-.217.682-.482 0-.237-.008-.866-.013-1.7-2.782.603-3.369-1.34-3.369-1.34-.454-1.156-1.11-1.464-1.11-1.464-.908-.62.069-.608.069-.608 1.003.07 1.531 1.03 1.531 1.03.892 1.529 2.341 1.087 2.91.831.092-.646.35-1.086.636-1.336-2.22-.253-4.555-1.11-4.555-4.943 0-1.091.39-1.984 1.029-2.683-.103-.253-.446-1.27.098-2.647 0 0 .84-.269 2.75 1.025A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.294 2.747-1.025 2.747-1.025.546 1.377.203 2.394.1 2.647.64.699 1.028 1.592 1.028 2.683 0 3.842-2.339 4.687-4.566 4.935.359.309.678.919.678 1.852 0 1.336-.012 2.415-.012 2.743 0 .267.18.579.688.481C19.137 20.164 22 16.418 22 12c0-5.523-4.477-10-10-10z" />
                    </svg>
                    <div>
                      <p className="font-semibold text-black">GitHub</p>
                      <p className="text-neutral-500 text-[11px] mt-0.5 font-mono">
                        {user.oauthProvider === "github" ? "CONNECTED" : "NOT CONNECTED"}
                      </p>
                    </div>
                  </div>
                  {user.oauthProvider === "github" ? (
                    <button
                      onClick={() => handleDisconnectProvider("github")}
                      disabled={isPending}
                      className="bg-neutral-100 hover:bg-neutral-200 border border-neutral-200 text-black text-xs font-semibold rounded-apple-pill px-4 py-2 cursor-pointer disabled:opacity-50"
                    >
                      Disconnect
                    </button>
                  ) : (
                    <button
                      onClick={() => handleConnectProvider("github")}
                      disabled={isPending}
                      className="bg-black text-white hover:bg-neutral-800 text-xs font-semibold rounded-apple-pill px-4 py-2 cursor-pointer disabled:opacity-50"
                    >
                      Connect
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Danger Zone */}
            <div className="bg-white border border-red-200 rounded-apple-lg p-6 space-y-6">
              <h3 className="text-sm font-bold uppercase tracking-wider text-red-600 border-b border-red-100 pb-2">Danger Zone</h3>
              
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 text-xs">
                <div>
                  <h4 className="font-semibold text-black">Export Profile Archive</h4>
                  <p className="text-neutral-500 mt-0.5">Download a copy of your account profile metadata and log lists in JSON format.</p>
                </div>
                <button
                  onClick={handleExportData}
                  disabled={isPending}
                  className="bg-neutral-100 hover:bg-neutral-200 border border-neutral-200 text-black text-xs font-semibold rounded-apple-pill px-4 py-2 flex items-center space-x-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download Archive</span>
                </button>
              </div>

              <div className="border-t border-neutral-100 pt-6">
                <form onSubmit={handleDeleteAccountSubmit} className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 text-xs">
                  <div>
                    <h4 className="font-semibold text-red-600">Permanently Delete Account</h4>
                    <p className="text-neutral-500 mt-0.5">Purge your account. This erases all profiles, disk space contents, and DM records.</p>
                  </div>
                  <div className="flex space-x-2 w-full md:w-auto">
                    <input
                      type="password"
                      placeholder="Password"
                      value={deletePassword}
                      onChange={(e) => setDeletePassword(e.target.value)}
                      className="bg-white border border-neutral-200 rounded-apple-sm px-3 py-2 text-xs w-full md:w-32"
                      required
                    />
                    <button
                      type="submit"
                      disabled={isPending}
                      className="bg-red-600 hover:bg-red-700 text-white font-semibold text-xs rounded-apple-pill px-4 py-2 cursor-pointer transition-colors"
                    >
                      Delete Account
                    </button>
                  </div>
                </form>
              </div>
            </div>

          </div>
        )}

        {/* TAB 3: SECURITY, MFA, SESSIONS, AUDIT */}
        {activeTab === "security" && (
          <div className="space-y-6">
            
            {/* MFA Setup Card */}
            <div className="bg-white border border-neutral-200 rounded-apple-lg p-6 space-y-4">
              <h3 className="text-sm font-bold uppercase tracking-wider text-black border-b pb-2">Two-Factor Authentication (MFA)</h3>
              
              {!user.mfaEnabled ? (
                <div className="space-y-4">
                  <p className="text-xs text-neutral-500 leading-relaxed">
                    Protect your personal cloud dashboard from unauthorized access. Scan the security QR code with apps like Google Authenticator or Authy to configure.
                  </p>
                  
                  {!totpSetup ? (
                    <button
                      onClick={handleInitTOTP}
                      disabled={isSettingUpTotp}
                      className="bg-black text-white hover:bg-neutral-800 text-xs font-semibold py-2.5 px-6 rounded-apple-pill cursor-pointer"
                    >
                      {isSettingUpTotp ? "Generating keys..." : "Set Up 2FA"}
                    </button>
                  ) : (
                    <form onSubmit={handleEnableTOTP} className="space-y-4">
                      <div className="p-4 bg-neutral-50 border border-neutral-200 rounded-apple-sm flex flex-col md:flex-row items-center gap-6">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={totpSetup.qrCodeUrl} alt="TOTP QR Code" className="w-36 h-36 border border-neutral-200 bg-white p-1" />
                        <div className="space-y-3 text-xs flex-1">
                          <p className="font-semibold text-black">Scan QR or enter secret manual key:</p>
                          <code className="bg-white border border-neutral-200 rounded-sm px-2.5 py-1 font-mono select-all text-xs block">{totpSetup.secret}</code>
                          <div>
                            <label className="block font-bold text-black mb-1">Enter Verification Code</label>
                            <input
                              type="text"
                              maxLength={6}
                              placeholder="123456"
                              value={totpCode}
                              onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, ""))}
                              className="bg-white border border-neutral-200 rounded-apple-sm px-3 py-1.5 font-mono text-center tracking-widest text-sm w-32 focus:outline-none focus:border-black"
                              required
                            />
                          </div>
                        </div>
                      </div>
                      <div className="flex space-x-2">
                        <button type="submit" className="bg-black text-white hover:bg-neutral-800 text-xs font-semibold py-2.5 px-6 rounded-apple-pill cursor-pointer">
                          Verify & Activate
                        </button>
                        <button type="button" onClick={() => setTotpSetup(null)} className="bg-neutral-100 hover:bg-neutral-200 border border-neutral-200 text-black text-xs font-semibold py-2.5 px-6 rounded-apple-pill cursor-pointer">
                          Cancel
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              ) : (
                <form onSubmit={handleDisableTOTP} className="space-y-4 text-xs">
                  <p className="text-xs text-neutral-500">2FA is currently active. To deactivate, confirm with account password.</p>
                  <div className="flex space-x-2 max-w-sm">
                    <input
                      type="password"
                      placeholder="Password"
                      value={totpDisablePassword}
                      onChange={(e) => setTotpDisablePassword(e.target.value)}
                      className="bg-white border border-neutral-200 rounded-apple-sm px-3 py-2 text-xs w-full"
                      required
                    />
                    <button type="submit" className="bg-red-600 hover:bg-red-700 text-white font-semibold rounded-apple-pill px-6 py-2 cursor-pointer transition-colors whitespace-nowrap">
                      Disable 2FA
                    </button>
                  </div>
                </form>
              )}
            </div>

            {/* Backup Codes Card */}
            <div className="bg-white border border-neutral-200 rounded-apple-lg p-6 space-y-4">
              <div className="flex justify-between items-center border-b pb-2">
                <h3 className="text-sm font-bold uppercase tracking-wider text-black">Emergency Backup Codes</h3>
                <button
                  onClick={handleGenerateBackupCodes}
                  disabled={isPending}
                  className="bg-neutral-100 hover:bg-neutral-200 border border-neutral-200 text-black text-[10px] font-bold uppercase tracking-wider rounded-apple-sm px-3 py-1.5 cursor-pointer"
                >
                  Generate Codes
                </button>
              </div>
              <p className="text-xs text-neutral-500 leading-relaxed">
                If you lose your mobile 2FA device, you can bypass validation by entering a backup code. Keep these in a safe place.
              </p>

              {backupCodes.length > 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-neutral-50 border border-neutral-200 rounded-apple-sm p-4 font-mono text-center text-xs">
                  {backupCodes.map((code, idx) => (
                    <div key={idx} className="bg-white border border-neutral-100 py-1.5 rounded-sm select-all">
                      {code}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-neutral-400 italic">No backup codes active. Click generate to construct codes.</p>
              )}
            </div>

            {/* Passkeys Enrollment Card */}
            <div className="bg-white border border-neutral-200 rounded-apple-lg p-6 space-y-6">
              <h3 className="text-sm font-bold uppercase tracking-wider text-black border-b pb-2">Passkeys (FIDO2 / WebAuthn)</h3>
              
              <div className="flex justify-between items-center text-xs bg-neutral-50 border border-neutral-200 rounded-apple-sm p-4">
                <div>
                  <h4 className="font-semibold text-black">Passkey Verification Policy</h4>
                  <p className="text-neutral-500 mt-0.5">
                    {user.passkeyPolicy === "STRICT" 
                      ? "Strict MFA: Passkeys act as the second authentication factor." 
                      : "Optional/Fast Sign-in: Sign in passwordless instantly."}
                  </p>
                </div>
                <button
                  onClick={() => handleTogglePasskeyPolicy(user.passkeyPolicy)}
                  disabled={isPending}
                  className="bg-white hover:bg-neutral-100 border border-neutral-300 text-black text-[10px] font-bold uppercase tracking-wider rounded-apple-sm px-3.5 py-2 cursor-pointer"
                >
                  Toggle Policy
                </button>
              </div>

              {/* Add Passkey form */}
              <form onSubmit={handleRegisterPasskey} className="space-y-4">
                <div className="flex space-x-2 max-w-sm">
                  <input
                    type="text"
                    placeholder="My Phone, Macbook YubiKey..."
                    value={newPasskeyName}
                    onChange={(e) => setNewPasskeyName(e.target.value)}
                    className="bg-white border border-neutral-200 rounded-apple-sm px-3 py-2 text-xs w-full"
                    required
                  />
                  <button
                    type="submit"
                    disabled={isRegisteringPasskey}
                    className="bg-black text-white hover:bg-neutral-800 text-xs font-semibold rounded-apple-pill px-6 py-2 cursor-pointer transition-colors whitespace-nowrap"
                  >
                    Add Passkey
                  </button>
                </div>
              </form>

              {/* List of enrolled passkeys */}
              <div className="space-y-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block">Enrolled passkeys ({user.passkeys.length})</span>
                {user.passkeys.length > 0 ? (
                  <div className="divide-y divide-neutral-100 border border-neutral-200 rounded-apple-lg overflow-hidden bg-white">
                    {user.passkeys.map((pk) => (
                      <div key={pk.id} className="p-3.5 flex items-center justify-between text-xs">
                        <div className="flex items-center space-x-3">
                          <Smartphone className="w-4 h-4 text-neutral-400" />
                          <div>
                            <p className="font-semibold text-black">{pk.name || "Unnamed Passkey"}</p>
                            <p className="text-[10px] text-neutral-400">Created {new Date(pk.createdAt).toLocaleDateString()}</p>
                          </div>
                        </div>
                        <button
                          onClick={() => handleDeletePasskeyItem(pk.id)}
                          className="p-1 text-neutral-400 hover:text-red-600 rounded-apple-xs hover:bg-neutral-50 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-neutral-400 italic">No passkeys enrolled yet.</p>
                )}
              </div>
            </div>

            {/* Active Sessions List */}
            <div className="bg-white border border-neutral-200 rounded-apple-lg p-6 space-y-4">
              <h3 className="text-sm font-bold uppercase tracking-wider text-black border-b pb-2">Active Sessions & Logged Devices</h3>
              <p className="text-xs text-neutral-500">Devices currently authenticated to your account dashboard.</p>
              
              <div className="divide-y divide-neutral-100 border border-neutral-200 rounded-apple-lg overflow-hidden bg-white">
                {user.activeSessions.length > 0 ? (
                  user.activeSessions.map((session) => (
                    <div key={session.id} className="p-4 flex items-center justify-between text-xs">
                      <div className="space-y-1">
                        <div className="flex items-center space-x-2">
                          <span className="font-semibold text-black">{session.userAgent || "Unknown Browser"}</span>
                          <span className="bg-green-100 text-green-700 text-[9px] px-1.5 py-0.5 rounded-sm uppercase font-bold">Active</span>
                        </div>
                        <p className="text-[10px] text-neutral-400">{session.ipAddress || "Localhost"} — {session.location || "Prague, CZ"}</p>
                        <p className="text-[10px] text-neutral-400">Last activity: {new Date(session.lastActive).toLocaleString()}</p>
                      </div>
                      <button
                        onClick={() => handleRevokeSession(session.id)}
                        className="bg-neutral-50 hover:bg-red-50 text-red-600 border border-neutral-200 hover:border-red-200 font-semibold text-[10px] rounded-apple-sm px-3 py-1.5 cursor-pointer"
                      >
                        Revoke
                      </button>
                    </div>
                  ))
                ) : (
                  <div className="p-4 text-center text-xs text-neutral-400 italic">No active session tracker.</div>
                )}
              </div>
            </div>

            {/* Security Log history */}
            <div className="bg-white border border-neutral-200 rounded-apple-lg p-6 space-y-4">
              <h3 className="text-sm font-bold uppercase tracking-wider text-black border-b pb-2">Security Audit Log</h3>
              <p className="text-xs text-neutral-500">Security history audits logged in the database.</p>
              
              <div className="max-h-60 overflow-y-auto divide-y divide-neutral-100 border border-neutral-200 rounded-apple-lg overflow-hidden bg-white pr-1">
                {user.securityLogs.length > 0 ? (
                  user.securityLogs.map((log) => (
                    <div key={log.id} className="p-3 flex items-center justify-between text-xs">
                      <div>
                        <p className="font-semibold text-neutral-800">{log.type}</p>
                        <p className="text-[10px] text-neutral-400">{log.ipAddress} — {log.userAgent}</p>
                      </div>
                      <span className="text-[10px] text-neutral-400 font-mono">
                        {new Date(log.createdAt).toLocaleString()}
                      </span>
                    </div>
                  ))
                ) : (
                  <div className="p-4 text-center text-xs text-neutral-400 italic">No logs generated.</div>
                )}
              </div>
            </div>

          </div>
        )}

        {/* TAB 4: PRIVACY CONTROL */}
        {activeTab === "privacy" && (
          <form onSubmit={handleSavePrivacy} className="space-y-6">
            <div className="bg-white border border-neutral-200 rounded-apple-lg p-6 space-y-6">
              <h3 className="text-sm font-bold uppercase tracking-wider text-black border-b pb-2">Privacy settings</h3>
              
              {/* Privacy selectors */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
                <div>
                  <label className="block font-bold text-black mb-1.5">Who can message you directly?</label>
                  <select
                    value={privacyWhoCanMessage}
                    onChange={(e) => setPrivacyWhoCanMessage(e.target.value)}
                    className="w-full bg-white border border-neutral-200 rounded-apple-sm px-3 py-2 text-xs"
                  >
                    <option value="EVERYONE">Everyone</option>
                    <option value="FRIENDS">Friends Only</option>
                    <option value="NOONE">No One</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-black mb-1.5">Who can find you by email/name?</label>
                  <select
                    value={privacyWhoCanFindMe}
                    onChange={(e) => setPrivacyWhoCanFindMe(e.target.value)}
                    className="w-full bg-white border border-neutral-200 rounded-apple-sm px-3 py-2 text-xs"
                  >
                    <option value="EVERYONE">Everyone</option>
                    <option value="FRIENDS">Friends Only</option>
                    <option value="NOONE">No One</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-black mb-1.5">Who can view your profile metrics?</label>
                  <select
                    value={privacyWhoCanViewProfile}
                    onChange={(e) => setPrivacyWhoCanViewProfile(e.target.value)}
                    className="w-full bg-white border border-neutral-200 rounded-apple-sm px-3 py-2 text-xs"
                  >
                    <option value="EVERYONE">Everyone (Public)</option>
                    <option value="FRIENDS">Friends Only</option>
                    <option value="NOONE">No One (Private)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-black mb-1.5">Who can view your file uploads history?</label>
                  <select
                    value={privacyWhoCanViewActivity}
                    onChange={(e) => setPrivacyWhoCanViewActivity(e.target.value)}
                    className="w-full bg-white border border-neutral-200 rounded-apple-sm px-3 py-2 text-xs"
                  >
                    <option value="EVERYONE">Everyone</option>
                    <option value="FRIENDS">Friends Only</option>
                    <option value="NOONE">No One (Only Me)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-black mb-1.5">Who can see your followers list?</label>
                  <select
                    value={privacyWhoCanSeeFollowers}
                    onChange={(e) => setPrivacyWhoCanSeeFollowers(e.target.value)}
                    className="w-full bg-white border border-neutral-200 rounded-apple-sm px-3 py-2 text-xs"
                  >
                    <option value="EVERYONE">Everyone</option>
                    <option value="FRIENDS">Friends Only</option>
                    <option value="NOONE">Only Me</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-black mb-1.5">Who can see your following list?</label>
                  <select
                    value={privacyWhoCanSeeFollowing}
                    onChange={(e) => setPrivacyWhoCanSeeFollowing(e.target.value)}
                    className="w-full bg-white border border-neutral-200 rounded-apple-sm px-3 py-2 text-xs"
                  >
                    <option value="EVERYONE">Everyone</option>
                    <option value="FRIENDS">Friends Only</option>
                    <option value="NOONE">Only Me</option>
                  </select>
                </div>
              </div>

              {/* Toggles */}
              <div className="space-y-3 pt-3 border-t border-neutral-100">
                <div className="flex items-center justify-between p-3 bg-neutral-50 rounded-apple-sm border border-neutral-200 text-xs">
                  <div>
                    <p className="font-semibold text-black">Public Search Index visibility</p>
                    <p className="text-neutral-500 mt-0.5">Allow search systems to display your username in search lists.</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={privacySearchVisibility}
                    onChange={(e) => setPrivacySearchVisibility(e.target.checked)}
                    className="w-4 h-4 cursor-pointer accent-black"
                  />
                </div>

                <div className="flex items-center justify-between p-3 bg-neutral-50 rounded-apple-sm border border-neutral-200 text-xs">
                  <div>
                    <p className="font-semibold text-black">Display recent activity log</p>
                    <p className="text-neutral-500 mt-0.5">Expose your recent actions timeline dynamically on your public page.</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={activityVisibility}
                    onChange={(e) => setActivityVisibility(e.target.checked)}
                    className="w-4 h-4 cursor-pointer accent-black"
                  />
                </div>

                <div className="flex items-center justify-between p-3 bg-neutral-50 rounded-apple-sm border border-neutral-200 text-xs">
                  <div>
                    <p className="font-semibold text-black">Expose Online indicator</p>
                    <p className="text-neutral-500 mt-0.5">Show other users when you are active on the site.</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={onlineStatusVisibility}
                    onChange={(e) => setOnlineStatusVisibility(e.target.checked)}
                    className="w-4 h-4 cursor-pointer accent-black"
                  />
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={isPending}
                  className="bg-black text-white hover:bg-neutral-800 text-xs font-semibold py-2.5 px-6 rounded-apple-pill cursor-pointer"
                >
                  Save Privacy Controls
                </button>
              </div>

            </div>
          </form>
        )}

        {/* TAB 5: NOTIFICATIONS */}
        {activeTab === "notifications" && (
          <form onSubmit={handleSaveNotifications} className="space-y-6">
            <div className="bg-white border border-neutral-200 rounded-apple-lg p-6 space-y-6 text-xs">
              <h3 className="text-sm font-bold uppercase tracking-wider text-black border-b pb-2">Notification Preferences</h3>
              
              <div className="space-y-3.5">
                
                <div className="flex items-center justify-between p-3.5 bg-neutral-50 border border-neutral-200 rounded-apple-sm">
                  <div>
                    <p className="font-semibold text-black">Chat message alerts</p>
                    <p className="text-neutral-500 mt-0.5">Send notification center alerts for standard chat messages.</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={notifyChat}
                    onChange={(e) => setNotifyChat(e.target.checked)}
                    className="w-4 h-4 cursor-pointer accent-black"
                  />
                </div>

                <div className="flex items-center justify-between p-3.5 bg-neutral-50 border border-neutral-200 rounded-apple-sm">
                  <div>
                    <p className="font-semibold text-black">Mention alerts</p>
                    <p className="text-neutral-500 mt-0.5">Trigger notification triggers when someone mentions your username.</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={notifyMention}
                    onChange={(e) => setNotifyMention(e.target.checked)}
                    className="w-4 h-4 cursor-pointer accent-black"
                  />
                </div>

                <div className="flex items-center justify-between p-3.5 bg-neutral-50 border border-neutral-200 rounded-apple-sm">
                  <div>
                    <p className="font-semibold text-black">Friend requests & acceptances</p>
                    <p className="text-neutral-500 mt-0.5">Trigger notifications for incoming friend proposals.</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={notifyFriend}
                    onChange={(e) => setNotifyFriend(e.target.checked)}
                    className="w-4 h-4 cursor-pointer accent-black"
                  />
                </div>

                <div className="flex items-center justify-between p-3.5 bg-neutral-50 border border-neutral-200 rounded-apple-sm">
                  <div>
                    <p className="font-semibold text-black">New followers</p>
                    <p className="text-neutral-500 mt-0.5">Log notification logs when a user follows your feed.</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={notifyFollow}
                    onChange={(e) => setNotifyFollow(e.target.checked)}
                    className="w-4 h-4 cursor-pointer accent-black"
                  />
                </div>

                <div className="flex items-center justify-between p-3.5 bg-neutral-50 border border-neutral-200 rounded-apple-sm">
                  <div>
                    <p className="font-semibold text-black">Shared files updates</p>
                    <p className="text-neutral-500 mt-0.5">Log notification logs when you receive access to shared files.</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={notifyFile}
                    onChange={(e) => setNotifyFile(e.target.checked)}
                    className="w-4 h-4 cursor-pointer accent-black"
                  />
                </div>

                <div className="flex items-center justify-between p-3.5 bg-neutral-50 border border-neutral-200 rounded-apple-sm">
                  <div>
                    <p className="font-semibold text-black">Security alerts</p>
                    <p className="text-neutral-500 mt-0.5">Warn on login successes, password adjustments, or MFA deactivations.</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={notifySecurity}
                    onChange={(e) => setNotifySecurity(e.target.checked)}
                    className="w-4 h-4 cursor-pointer accent-black"
                  />
                </div>

                <div className="flex items-center justify-between p-3.5 bg-neutral-50 border border-neutral-200 rounded-apple-sm">
                  <div>
                    <p className="font-semibold text-black">Email reports</p>
                    <p className="text-neutral-500 mt-0.5">Forward periodic summaries and verification details via Resend emails.</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={notifyEmail}
                    onChange={(e) => setNotifyEmail(e.target.checked)}
                    className="w-4 h-4 cursor-pointer accent-black"
                  />
                </div>

                <div className="flex items-center justify-between p-3.5 bg-neutral-50 border border-neutral-200 rounded-apple-sm">
                  <div>
                    <p className="font-semibold text-black">Browser push notifications</p>
                    <p className="text-neutral-500 mt-0.5">Enable native desktop/browser toast notifications.</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={notifyBrowser}
                    onChange={(e) => setNotifyBrowser(e.target.checked)}
                    className="w-4 h-4 cursor-pointer accent-black"
                  />
                </div>

              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={isPending}
                  className="bg-black text-white hover:bg-neutral-800 text-xs font-semibold py-2.5 px-6 rounded-apple-pill cursor-pointer"
                >
                  Save Notification Toggles
                </button>
              </div>

            </div>
          </form>
        )}

      </div>
      <ComingSoonModal
        isOpen={isComingSoonOpen}
        onClose={() => setIsComingSoonOpen(false)}
        featureName="Google Connection"
        message="Google Sign-In is coming soon. This feature is currently under development."
      />
    </div>
  );
}
