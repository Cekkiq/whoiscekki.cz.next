"use client";

import React, { useState, useTransition, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { 
  updateUserByAdmin, 
  deleteUserByAdmin, 
  generateStorageCode,
  verifyUserEmailManually,
  deleteStorageCode,
  impersonateUser,
  stopImpersonating,
  updateReportStatusByAdmin
} from "@/lib/actions/admin";
import { 
  Users, 
  Ticket, 
  Trash2, 
  Edit, 
  ShieldAlert, 
  ShieldCheck, 
  Lock, 
  Unlock, 
  Plus,
  Coins,
  Check,
  UserCheck,
  Search,
  Filter,
  Eye,
  Hourglass,
  XCircle,
  AlertTriangle,
  FileText
} from "lucide-react";

interface UserRecord {
  id: string;
  email: string;
  name: string | null;
  role: string;
  fileStorageLimit: number;
  fileStorageUsed: number;
  createdAt: Date;
  emailVerified: Date | null;
}

interface VoucherRecord {
  id: string;
  code: string;
  storageAmountMb: number;
  isUsed: boolean;
  createdAt: Date;
  createdBy?: {
    name: string | null;
    email: string;
  } | null;
}

interface ReportRecord {
  id: string;
  reporterId: string;
  reporter: {
    id: string;
    name: string | null;
    email: string;
    username: string | null;
  };
  type: string;
  targetId: string;
  reason: string;
  description: string;
  status: string;
  adminNotes: string | null;
  createdAt: Date;
  updatedAt: Date;
}

interface AdminDashboardProps {
  users: UserRecord[];
  vouchers: VoucherRecord[];
  reports: ReportRecord[];
  currentUserId: string;
  currentUserRole: string;
  isImpersonated?: boolean;
}

export default function AdminDashboard({
  users,
  vouchers,
  reports = [],
  currentUserId,
  currentUserRole,
  isImpersonated = false,
}: AdminDashboardProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"users" | "vouchers" | "reports">("users");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  
  // Voucher Generation State
  const [voucherCode, setVoucherCode] = useState("");
  const [voucherAmount, setVoucherAmount] = useState(1024); // Default 1GB
  const [isGenerating, startGenTransition] = useTransition();

  // User editing inline states
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editRole, setEditRole] = useState("USER");
  const [editLimit, setEditLimit] = useState(5120);
  const [isSaving, startSaveTransition] = useTransition();

  // Reports state management
  const [reportSearch, setReportSearch] = useState("");
  const [reportStatusFilter, setReportStatusFilter] = useState<string>("ALL");
  const [reportTypeFilter, setReportTypeFilter] = useState<string>("ALL");
  const [selectedReportId, setSelectedReportId] = useState<string | null>(null);
  const [adminNotesText, setAdminNotesText] = useState("");
  const [isUpdatingReport, startUpdateReportTransition] = useTransition();

  const handleUpdateReportStatus = async (reportId: string, status: "PENDING" | "REVIEWING" | "RESOLVED" | "REJECTED") => {
    setError(null);
    setSuccess(null);
    startUpdateReportTransition(async () => {
      try {
        const res = await updateReportStatusByAdmin(reportId, status, adminNotesText);
        if (res.error) {
          setError(res.error);
        } else {
          setSuccess(res.success || "Report status updated successfully.");
          setSelectedReportId(null);
          setAdminNotesText("");
          router.refresh();
        }
      } catch (err) {
        console.error(err);
        setError("Failed to update report status.");
      }
    });
  };

  // User deleting loading state
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Manual verification loading state
  const [verifyingId, setVerifyingId] = useState<string | null>(null);

  const handleVerifyEmail = async (userId: string) => {
    setVerifyingId(userId);
    setError(null);
    setSuccess(null);

    try {
      const res = await verifyUserEmailManually(userId);
      if (res.error) {
        setError(res.error);
      } else {
        setSuccess(res.success || "Email verified successfully.");
        router.refresh();
      }
    } catch (err) {
      console.error(err);
      setError("An unexpected error occurred during manual verification.");
    } finally {
      setVerifyingId(null);
    }
  };

  // Impersonation states
  const [isImpersonatingUser, startImpersonateTransition] = useTransition();
  const [isStoppingImpersonation, startStopImpersonateTransition] = useTransition();
  const [isDeletingVoucher, startDeleteVoucherTransition] = useTransition();

  const handleImpersonate = async (userId: string) => {
    setError(null);
    setSuccess(null);
    startImpersonateTransition(async () => {
      try {
        const res = await impersonateUser(userId);
        if (res.error) {
          setError(res.error);
        } else {
          setSuccess(res.success || "Now impersonating user.");
          router.push("/account/manage");
          router.refresh();
        }
      } catch (err) {
        console.error(err);
        setError("An unexpected error occurred during impersonation.");
      }
    });
  };

  const handleStopImpersonating = async () => {
    setError(null);
    setSuccess(null);
    startStopImpersonateTransition(async () => {
      try {
        const res = await stopImpersonating();
        if (res.error) {
          setError(res.error);
        } else {
          setSuccess(res.success || "Impersonation session terminated.");
          router.push("/admin");
          router.refresh();
        }
      } catch (err) {
        console.error(err);
        setError("An unexpected error occurred while stopping impersonation.");
      }
    });
  };

  const handleDeleteVoucher = async (codeId: string) => {
    if (!confirm("Are you sure you want to permanently delete this voucher code? It will be rendered permanently invalid.")) {
      return;
    }
    setError(null);
    setSuccess(null);
    startDeleteVoucherTransition(async () => {
      try {
        const res = await deleteStorageCode(codeId);
        if (res.error) {
          setError(res.error);
        } else {
          setSuccess(res.success || "Voucher deleted successfully.");
          router.refresh();
        }
      } catch (err) {
        console.error(err);
        setError("An unexpected error occurred while deleting the voucher.");
      }
    });
  };

  const isHeadAdmin = currentUserRole === "HEADADMIN";

  const handleStartEdit = (user: UserRecord) => {
    setEditingUserId(user.id);
    setEditName(user.name || "");
    setEditRole(user.role);
    setEditLimit(user.fileStorageLimit);
    setError(null);
    setSuccess(null);
  };

  const handleCancelEdit = () => {
    setEditingUserId(null);
  };

  const handleSaveEdit = async (userId: string) => {
    setError(null);
    setSuccess(null);

    startSaveTransition(async () => {
      try {
        const res = await updateUserByAdmin(userId, {
          name: editName,
          role: editRole,
          fileStorageLimit: editLimit,
        });

        if (res.error) {
          setError(res.error);
        } else {
          setSuccess(res.success || "User updated successfully.");
          setEditingUserId(null);
          router.refresh();
        }
      } catch (err) {
        console.error(err);
        setError("An unexpected error occurred while saving user settings.");
      }
    });
  };

  const handleDeleteUser = async (userId: string, email: string) => {
    if (!confirm(`Are you sure you want to completely delete the account for "${email}"? All associated files will be physically purged from disk.`)) {
      return;
    }

    setDeletingId(userId);
    setError(null);
    setSuccess(null);

    try {
      const res = await deleteUserByAdmin(userId);
      if (res.error) {
        setError(res.error);
      } else {
        setSuccess(res.success || "User deleted successfully.");
        router.refresh();
      }
    } catch (err) {
      console.error(err);
      setError("An unexpected error occurred during user deletion.");
    } finally {
      setDeletingId(null);
    }
  };

  const handleGenerateVoucher = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!voucherCode.trim()) {
      setError("Please specify a voucher code.");
      return;
    }

    startGenTransition(async () => {
      try {
        const res = await generateStorageCode(voucherCode, voucherAmount);
        if (res.error) {
          setError(res.error);
        } else {
          setSuccess(res.success || "Voucher code generated successfully.");
          setVoucherCode("");
          router.refresh();
        }
      } catch (err) {
        console.error(err);
        setError("An unexpected error occurred during voucher generation.");
      }
    });
  };

  // Helper to suggest random voucher codes
  const suggestVoucherCode = () => {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let code = "BONUS-";
    for (let i = 0; i < 6; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setVoucherCode(code);
  };

  return (
    <div className="space-y-8 bg-white text-black">
      {isImpersonated && (
        <div className="border border-black p-4 bg-white text-black flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <UserCheck className="w-5 h-5 text-black" />
            <span className="text-sm font-semibold uppercase tracking-wider">
              Active Impersonation Session
            </span>
          </div>
          <button
            onClick={handleStopImpersonating}
            disabled={isStoppingImpersonation}
            className="px-3 py-1 bg-black text-white hover:bg-white hover:text-black border border-black transition-colors text-xs font-bold uppercase tracking-wider rounded-apple-sm cursor-pointer disabled:opacity-50"
          >
            {isStoppingImpersonation ? "Returning..." : "Return to HeadAdmin"}
          </button>
        </div>
      )}

      {/* Title */}
      <div className="border-b border-neutral-200 pb-6 flex flex-col md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="text-3xl font-semibold tracking-tight text-black">
            System Administration
          </h2>
          <p className="text-sm text-black mt-1">
            Manage user profiles, enforce storage limits, and create storage codes.
          </p>
        </div>
        <div className="mt-4 md:mt-0 flex space-x-2">
          <button
            onClick={() => setActiveTab("users")}
            className={`px-4 py-2 text-xs font-semibold rounded-apple-pill transition-all cursor-pointer flex items-center space-x-1.5 ${
              activeTab === "users" 
                ? "bg-black text-white" 
                : "bg-white border border-neutral-200 text-black hover:border-black"
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Accounts</span>
          </button>
          <button
            onClick={() => setActiveTab("vouchers")}
            className={`px-4 py-2 text-xs font-semibold rounded-apple-pill transition-all cursor-pointer flex items-center space-x-1.5 ${
              activeTab === "vouchers" 
                ? "bg-black text-white" 
                : "bg-white border border-neutral-200 text-black hover:border-black"
            }`}
          >
            <Ticket className="w-4 h-4" />
            <span>Vouchers</span>
          </button>
          <button
            onClick={() => setActiveTab("reports")}
            className={`px-4 py-2 text-xs font-semibold rounded-apple-pill transition-all cursor-pointer flex items-center space-x-1.5 ${
              activeTab === "reports" 
                ? "bg-black text-white" 
                : "bg-white border border-neutral-200 text-black hover:border-black"
            }`}
          >
            <ShieldAlert className="w-4 h-4" />
            <span>Reports</span>
          </button>
        </div>
      </div>

      {/* Global Alerts */}
      {error && (
        <div className="p-4 rounded-apple-sm text-sm border bg-red-50 border-red-200 text-red-700">
          {error}
        </div>
      )}

      {success && (
        <div className="p-4 rounded-apple-sm text-sm border bg-green-50 border-green-200 text-green-700">
          {success}
        </div>
      )}

      {/* Users Tab */}
      {activeTab === "users" && (
        <div className="bg-white border border-neutral-200 rounded-apple-lg overflow-hidden">
          <div className="p-6 border-b border-neutral-200 bg-white">
            <h3 className="text-lg font-semibold tracking-tight text-black">
              System Accounts Matrix
            </h3>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[13px]">
              <thead>
                <tr className="border-b border-neutral-200 text-black font-semibold bg-neutral-50/50">
                  <th className="py-3.5 px-6">User Identity</th>
                  <th className="py-3.5 px-6">Role</th>
                  <th className="py-3.5 px-6">Quota Usage</th>
                  <th className="py-3.5 px-6">Registered</th>
                  <th className="py-3.5 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {users.map((user) => {
                  const isUserProtected = user.role === "ADMIN" || user.role === "HEADADMIN";
                  // Current Admin user cannot edit/delete self, Admin or HeadAdmin
                  const isRestrictedForCaller = !isHeadAdmin && isUserProtected;
                  const isSelf = user.id === currentUserId;

                  const isEditing = editingUserId === user.id;

                  const percentUsed = Math.min((user.fileStorageUsed / user.fileStorageLimit) * 100, 100);

                  return (
                    <tr key={user.id} className="hover:bg-neutral-50/50 transition-colors">
                      {/* Name / Email */}
                      <td className="py-4 px-6 font-medium text-black">
                        {isEditing ? (
                          <div className="space-y-1">
                            <input
                              type="text"
                              value={editName}
                              onChange={(e) => setEditName(e.target.value)}
                              disabled={isSaving}
                              className="w-full bg-white border border-neutral-200 rounded-apple-sm px-2 py-1 text-xs text-black"
                              placeholder="Display Name"
                            />
                            <span className="text-[11px] text-neutral-400 font-mono block">
                              {user.email}
                            </span>
                          </div>
                        ) : (
                          <div className="flex flex-col">
                            <span className="font-semibold text-black flex items-center space-x-1.5">
                              <span>{user.name || "Unnamed User"}</span>
                              {isSelf && (
                                <span className="bg-neutral-100 text-neutral-700 text-[9px] font-bold px-1.5 py-0.5 rounded-full">
                                  You
                                </span>
                              )}
                            </span>
                            <span className="text-xs text-neutral-400 font-mono">{user.email}</span>
                            {!user.emailVerified && (
                              <div className="mt-1.5">
                                {isRestrictedForCaller ? (
                                  <span className="text-[10px] text-neutral-400 font-semibold uppercase tracking-wider">
                                    Verification Pending (Locked)
                                  </span>
                                ) : (
                                  <button
                                    onClick={() => handleVerifyEmail(user.id)}
                                    disabled={verifyingId === user.id}
                                    className="px-2 py-0.5 bg-black text-white border border-black hover:bg-white hover:text-black transition-colors text-[10px] font-bold uppercase tracking-wider rounded-apple-xs cursor-pointer disabled:opacity-50 inline-flex items-center"
                                    title="Verify user email manually"
                                  >
                                    {verifyingId === user.id ? "Verifying..." : "Verify Email"}
                                  </button>
                                )}
                              </div>
                            )}
                          </div>
                        )}
                      </td>

                      {/* Role Badge */}
                      <td className="py-4 px-6 text-black">
                        {isEditing ? (
                          <select
                            value={editRole}
                            onChange={(e) => setEditRole(e.target.value)}
                            disabled={isSaving || !isHeadAdmin}
                            className="bg-white border border-neutral-200 rounded-apple-sm px-2 py-1 text-xs text-black"
                          >
                            <option value="USER">USER</option>
                            <option value="ADMIN">ADMIN</option>
                            <option value="HEADADMIN">HEADADMIN</option>
                          </select>
                        ) : (
                          <div className="flex items-center space-x-1">
                            {user.role === "HEADADMIN" ? (
                              <span className="bg-red-50 border border-red-200 text-red-700 text-[10px] font-bold px-2 py-0.5 rounded-apple-xs flex items-center space-x-1">
                                <ShieldAlert className="w-3 h-3" />
                                <span>HEADADMIN</span>
                              </span>
                            ) : user.role === "ADMIN" ? (
                              <span className="bg-primary/10 border border-primary/20 text-primary text-[10px] font-bold px-2 py-0.5 rounded-apple-xs flex items-center space-x-1">
                                <ShieldCheck className="w-3 h-3" />
                                <span>ADMIN</span>
                              </span>
                            ) : (
                              <span className="bg-neutral-100 border border-neutral-200 text-neutral-700 text-[10px] font-semibold px-2 py-0.5 rounded-apple-xs">
                                USER
                              </span>
                            )}
                          </div>
                        )}
                      </td>

                      {/* Quota Progress */}
                      <td className="py-4 px-6 text-black min-w-[150px]">
                        {isEditing ? (
                          <div className="space-y-1">
                            <div className="flex items-center space-x-1.5">
                              <input
                                type="number"
                                value={editLimit}
                                onChange={(e) => setEditLimit(Number(e.target.value))}
                                disabled={isSaving}
                                className="w-20 bg-white border border-neutral-200 rounded-apple-sm px-2 py-1 text-xs text-black"
                                min={0}
                              />
                              <span className="text-xs text-black font-semibold">MB</span>
                            </div>
                            <span className="text-[10px] text-neutral-400 block font-mono">
                              Used: {user.fileStorageUsed} MB
                            </span>
                          </div>
                        ) : (
                          <div className="space-y-1 max-w-[160px]">
                            <div className="flex justify-between text-[11px] font-semibold text-black">
                              <span>{user.fileStorageUsed} / {user.fileStorageLimit} MB</span>
                              <span>{percentUsed.toFixed(0)}%</span>
                            </div>
                            <div className="w-full h-1.5 bg-neutral-100 rounded-full overflow-hidden border border-neutral-200">
                              <div
                                className="h-full bg-primary"
                                style={{ width: `${percentUsed}%` }}
                              />
                            </div>
                          </div>
                        )}
                      </td>

                      {/* Registration Date */}
                      <td className="py-4 px-6 text-black font-mono text-xs">
                        {new Date(user.createdAt).toLocaleDateString()}
                      </td>

                      {/* Inline Actions */}
                      <td className="py-4 px-6 text-right">
                        {isEditing ? (
                          <div className="flex items-center justify-end space-x-2">
                            <button
                              onClick={() => handleSaveEdit(user.id)}
                              disabled={isSaving}
                              className="px-2.5 py-1 bg-black text-white hover:bg-neutral-800 text-[11px] font-semibold rounded-apple-sm cursor-pointer disabled:opacity-50"
                            >
                              Save
                            </button>
                            <button
                              onClick={handleCancelEdit}
                              disabled={isSaving}
                              className="px-2.5 py-1 bg-white border border-neutral-200 hover:border-black text-[11px] font-semibold text-black rounded-apple-sm cursor-pointer disabled:opacity-50"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center justify-end space-x-1.5">
                            {isRestrictedForCaller ? (
                              <div className="inline-flex items-center text-neutral-400 space-x-1 select-none pr-2" title="Protected account - modification restricted">
                                <Lock className="w-3.5 h-3.5" />
                                <span className="text-[10px] font-semibold uppercase">Locked</span>
                              </div>
                            ) : (
                              <>
                                {isHeadAdmin && !isSelf && (
                                  <button
                                    onClick={() => handleImpersonate(user.id)}
                                    disabled={isImpersonatingUser}
                                    className="px-2 py-1 bg-white text-black hover:bg-black hover:text-white border border-black transition-colors text-[10px] font-bold uppercase tracking-wider rounded-apple-sm cursor-pointer disabled:opacity-50 inline-flex items-center"
                                    title="Log in as this user"
                                  >
                                    Login As
                                  </button>
                                )}
                                <button
                                  onClick={() => handleStartEdit(user)}
                                  className="p-1.5 hover:bg-neutral-100 border border-neutral-200 rounded-apple-sm text-black transition-all inline-flex items-center cursor-pointer"
                                  title="Edit user settings"
                                  disabled={isSelf}
                                >
                                  <Edit className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => handleDeleteUser(user.id, user.email)}
                                  disabled={deletingId === user.id || isSelf}
                                  className="p-1.5 hover:bg-red-50 border border-neutral-200 hover:border-red-200 rounded-apple-sm text-red-600 transition-all inline-flex items-center disabled:opacity-50 cursor-pointer"
                                  title="Delete user account"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Vouchers Tab */}
      {activeTab === "vouchers" && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          
          {/* Create Code Form */}
          <div className="md:col-span-1 bg-white border border-neutral-200 rounded-apple-lg p-6">
            <h3 className="text-lg font-semibold tracking-tight mb-2 text-black flex items-center space-x-2">
              <Coins className="w-5 h-5 text-black" />
              <span>Generate Voucher</span>
            </h3>
            <p className="text-xs text-neutral-500 mb-6">
              Create secure alphanumeric voucher codes to expand user storage capacity.
            </p>

            <form onSubmit={handleGenerateVoucher} className="space-y-4">
              <div>
                <div className="flex justify-between items-center mb-1.5">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-black">
                    Voucher Code
                  </label>
                  <button
                    type="button"
                    onClick={suggestVoucherCode}
                    className="text-xs text-primary hover:underline cursor-pointer"
                  >
                    Suggest code
                  </button>
                </div>
                <input
                  type="text"
                  value={voucherCode}
                  onChange={(e) => setVoucherCode(e.target.value)}
                  placeholder="e.g. 5GB-BONUS-AX91"
                  className="w-full bg-white border border-neutral-200 rounded-apple-sm px-4 py-2.5 text-xs text-black uppercase focus:outline-none focus:border-primary transition-colors"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-black mb-1.5">
                  Storage Amount (MB)
                </label>
                <input
                  type="number"
                  value={voucherAmount}
                  onChange={(e) => setVoucherAmount(Number(e.target.value))}
                  placeholder="e.g. 5120"
                  className="w-full bg-white border border-neutral-200 rounded-apple-sm px-4 py-2.5 text-xs text-black focus:outline-none focus:border-primary transition-colors"
                  min={1}
                  required
                />
              </div>

              <button
                type="submit"
                disabled={isGenerating}
                className="w-full bg-black hover:bg-neutral-800 text-white rounded-apple-pill py-2.5 px-4 text-xs font-medium transition-all active:scale-[0.98] disabled:opacity-50 flex justify-center items-center cursor-pointer"
              >
                {isGenerating ? (
                  <span className="inline-block animate-spin border-2 border-white border-t-transparent rounded-full w-4 h-4 mr-2" />
                ) : <Plus className="w-4 h-4 mr-1.5" />}
                {isGenerating ? "Generating..." : "Create Voucher"}
              </button>
            </form>
          </div>

          {/* List of Vouchers */}
          <div className="md:col-span-2 bg-white border border-neutral-200 rounded-apple-lg overflow-hidden">
            <div className="p-6 border-b border-neutral-200 bg-white">
              <h3 className="text-lg font-semibold tracking-tight text-black">
                Existing Voucher History
              </h3>
            </div>

            {vouchers.length === 0 ? (
              <div className="p-12 text-center text-neutral-500">
                <Ticket className="w-12 h-12 text-neutral-300 mx-auto mb-4" />
                <p className="text-sm font-semibold text-black">No vouchers found</p>
                <p className="text-xs text-neutral-500 mt-1">
                  Generate your first voucher code on the left sidebar.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-[13px]">
                  <thead>
                    <tr className="border-b border-neutral-200 text-black font-semibold bg-neutral-50/50">
                      <th className="py-3.5 px-6">Code</th>
                      <th className="py-3.5 px-6">Value</th>
                      <th className="py-3.5 px-6">Status</th>
                      <th className="py-3.5 px-6">Creator</th>
                      <th className="py-3.5 px-6">Created</th>
                      <th className="py-3.5 px-6 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {vouchers.map((v) => (
                      <tr key={v.id} className="hover:bg-neutral-50/50 transition-colors">
                        <td className="py-4 px-6 font-semibold text-black font-mono">
                          {v.code}
                        </td>
                        <td className="py-4 px-6 font-semibold text-black font-mono">
                          {v.storageAmountMb} MB
                        </td>
                        <td className="py-4 px-6 text-black">
                          {v.isUsed ? (
                            <span className="bg-neutral-100 border border-neutral-200 text-neutral-500 text-[10px] font-semibold px-2 py-0.5 rounded-apple-xs">
                              REDEEMED
                            </span>
                          ) : (
                            <span className="bg-green-50 border border-green-200 text-green-700 text-[10px] font-bold px-2 py-0.5 rounded-apple-xs">
                              ACTIVE
                            </span>
                          )}
                        </td>
                        <td className="py-4 px-6 text-black">
                          {v.createdBy ? (
                            <div className="flex flex-col">
                              <span className="font-semibold">{v.createdBy.name || "System Admin"}</span>
                              <span className="text-[10px] text-neutral-400 font-mono">{v.createdBy.email}</span>
                            </div>
                          ) : (
                            <span className="text-neutral-400 italic">System</span>
                          )}
                        </td>
                        <td className="py-4 px-6 text-black font-mono text-xs">
                          {new Date(v.createdAt).toLocaleDateString()}
                        </td>
                        <td className="py-4 px-6 text-right">
                          {!v.isUsed ? (
                            <button
                              onClick={() => handleDeleteVoucher(v.id)}
                              disabled={isDeletingVoucher}
                              className="px-2 py-1 bg-white border border-black text-black hover:bg-black hover:text-white transition-colors text-[10px] font-bold uppercase tracking-wider rounded-apple-xs cursor-pointer disabled:opacity-50 inline-flex items-center"
                              title="Delete this active voucher"
                            >
                              <Trash2 className="w-3 h-3 mr-1" />
                              Delete
                            </button>
                          ) : (
                            <span className="text-[11px] text-neutral-400 uppercase font-semibold">Redeemed</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Reports Tab */}
      {activeTab === "reports" && (
        <div className="space-y-6 bg-white text-black">
          {/* Header & Search/Filter Controls */}
          <div className="bg-white border border-neutral-200 rounded-apple-lg p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h3 className="text-lg font-semibold tracking-tight text-black">
                  User Violation Reports
                </h3>
                <p className="text-xs text-neutral-500 mt-0.5">
                  Review reported users, chats, files, and links. Mutate status flags and log audit records.
                </p>
              </div>
            </div>

            {/* Filter controls */}
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              {/* Search input */}
              <div className="sm:col-span-2 relative flex items-center">
                <Search className="absolute left-3 w-4 h-4 text-neutral-400 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Search by ID, reporter username/email, reason or target..."
                  value={reportSearch}
                  onChange={(e) => setReportSearch(e.target.value)}
                  className="w-full bg-white border border-neutral-250 rounded-apple-sm pl-9 pr-4 py-2 text-xs text-black focus:outline-none focus:border-black"
                />
              </div>

              {/* Status filter select */}
              <div className="relative flex items-center">
                <Filter className="absolute left-3 w-3.5 h-3.5 text-neutral-400 pointer-events-none" />
                <select
                  value={reportStatusFilter}
                  onChange={(e) => setReportStatusFilter(e.target.value)}
                  className="w-full bg-white border border-neutral-250 rounded-apple-sm pl-8 pr-3 py-2 text-xs text-black focus:outline-none focus:border-black appearance-none"
                >
                  <option value="ALL">All Statuses</option>
                  <option value="PENDING">Pending</option>
                  <option value="REVIEWING">Reviewing</option>
                  <option value="RESOLVED">Resolved</option>
                  <option value="REJECTED">Rejected</option>
                </select>
              </div>

              {/* Type filter select */}
              <div className="relative flex items-center">
                <Filter className="absolute left-3 w-3.5 h-3.5 text-neutral-400 pointer-events-none" />
                <select
                  value={reportTypeFilter}
                  onChange={(e) => setReportTypeFilter(e.target.value)}
                  className="w-full bg-white border border-neutral-250 rounded-apple-sm pl-8 pr-3 py-2 text-xs text-black focus:outline-none focus:border-black appearance-none"
                >
                  <option value="ALL">All Targets</option>
                  <option value="USER">User Account</option>
                  <option value="PROFILE">Public Profile</option>
                  <option value="MESSAGE">Chat Message</option>
                  <option value="CHAT_CONTENT">Direct/Group Chat</option>
                  <option value="FILE">Uploaded File</option>
                  <option value="SHARED_LINK">Shared Access Link</option>
                </select>
              </div>
            </div>
          </div>

          {/* List of Reports */}
          <div className="bg-white border border-neutral-200 rounded-apple-lg overflow-hidden">
            {/* Filter matching logic */}
            {(() => {
              const filtered = reports.filter((r) => {
                if (reportStatusFilter !== "ALL" && r.status !== reportStatusFilter) return false;
                if (reportTypeFilter !== "ALL" && r.type !== reportTypeFilter) return false;
                if (reportSearch.trim()) {
                  const s = reportSearch.toLowerCase();
                  return (
                    r.id.toLowerCase().includes(s) ||
                    r.targetId.toLowerCase().includes(s) ||
                    r.description.toLowerCase().includes(s) ||
                    r.reason.toLowerCase().includes(s) ||
                    r.reporter.email.toLowerCase().includes(s) ||
                    (r.reporter.username || "").toLowerCase().includes(s) ||
                    (r.reporter.name || "").toLowerCase().includes(s)
                  );
                }
                return true;
              });

              if (filtered.length === 0) {
                return (
                  <div className="p-12 text-center text-neutral-500">
                    <ShieldAlert className="w-12 h-12 text-neutral-300 mx-auto mb-4" />
                    <p className="text-sm font-semibold text-black">No matching reports found</p>
                    <p className="text-xs text-neutral-500 mt-1">
                      Adjust your search or filter values above.
                    </p>
                  </div>
                );
              }

              return (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-[13px]">
                    <thead>
                      <tr className="border-b border-neutral-200 text-black font-semibold bg-neutral-50/50">
                        <th className="py-3.5 px-6">Report details</th>
                        <th className="py-3.5 px-6">Reporter</th>
                        <th className="py-3.5 px-6">Reason</th>
                        <th className="py-3.5 px-6">Status</th>
                        <th className="py-3.5 px-6 font-mono text-xs">Submitted</th>
                        <th className="py-3.5 px-6 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-100">
                      {filtered.map((r) => (
                        <tr key={r.id} className="hover:bg-neutral-50/50 transition-colors">
                          <td className="py-4 px-6 text-black">
                            <div className="flex flex-col">
                              <span className="font-semibold text-neutral-800">{r.type}</span>
                              <span className="text-[10.5px] text-neutral-400 font-mono tracking-tight max-w-[150px] truncate" title={r.targetId}>
                                ID: {r.targetId}
                              </span>
                            </div>
                          </td>
                          <td className="py-4 px-6 text-black">
                            <div className="flex flex-col">
                              <span className="font-semibold">{r.reporter.name || `@${r.reporter.username}`}</span>
                              <span className="text-[10px] text-neutral-400 font-mono">{r.reporter.email}</span>
                            </div>
                          </td>
                          <td className="py-4 px-6 text-black">
                            <div className="flex flex-col max-w-[200px]">
                              <span className="font-semibold text-red-600 text-[11px] font-mono tracking-tight">{r.reason}</span>
                              <span className="text-[11px] text-neutral-500 truncate" title={r.description}>
                                {r.description}
                              </span>
                            </div>
                          </td>
                          <td className="py-4 px-6">
                            {r.status === "PENDING" && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-apple-xs text-[10px] font-semibold bg-neutral-100 text-neutral-600 border border-neutral-200">
                                <Hourglass className="w-2.5 h-2.5" />
                                <span>PENDING</span>
                              </span>
                            )}
                            {r.status === "REVIEWING" && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-apple-xs text-[10px] font-bold bg-blue-50 text-blue-600 border border-blue-200">
                                <Eye className="w-2.5 h-2.5 animate-pulse" />
                                <span>REVIEWING</span>
                              </span>
                            )}
                            {r.status === "RESOLVED" && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-apple-xs text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-255">
                                <ShieldCheck className="w-2.5 h-2.5" />
                                <span>RESOLVED</span>
                              </span>
                            )}
                            {r.status === "REJECTED" && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-apple-xs text-[10px] font-semibold bg-red-50 text-red-600 border border-red-200">
                                <XCircle className="w-2.5 h-2.5" />
                                <span>REJECTED</span>
                              </span>
                            )}
                          </td>
                          <td className="py-4 px-6 font-mono text-xs text-neutral-500">
                            {new Date(r.createdAt).toLocaleDateString()}
                          </td>
                          <td className="py-4 px-6 text-right">
                            <button
                              onClick={() => {
                                setSelectedReportId(r.id);
                                setAdminNotesText(r.adminNotes || "");
                              }}
                              className="px-2.5 py-1 bg-white border border-neutral-300 text-neutral-800 hover:border-black transition-colors text-[11px] font-semibold rounded-apple-sm cursor-pointer"
                            >
                              Details &rarr;
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {/* Report Details Modal overlay */}
      {selectedReportId && (() => {
        const report = reports.find((r) => r.id === selectedReportId);
        if (!report) return null;
        return (
          <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center p-6 z-[100] select-none text-black">
            <div className="bg-white rounded-apple-lg border border-neutral-200 max-w-lg w-full overflow-hidden shadow-2xl animate-scale-in">
              <div className="p-6 border-b border-neutral-100 flex justify-between items-center bg-neutral-50">
                <div className="flex items-center gap-2 text-red-600">
                  <ShieldAlert className="w-5 h-5" />
                  <h3 className="font-semibold text-sm">Report Details</h3>
                </div>
                <button
                  onClick={() => setSelectedReportId(null)}
                  className="text-neutral-400 hover:text-black font-semibold text-lg cursor-pointer"
                >
                  &times;
                </button>
              </div>

              <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto text-xs leading-normal">
                {/* ID & Date */}
                <div className="grid grid-cols-2 gap-4 border-b border-neutral-100 pb-3">
                  <div>
                    <span className="block font-bold text-neutral-400 uppercase tracking-wider text-[9.5px]">Report ID</span>
                    <span className="font-mono text-neutral-700">{report.id}</span>
                  </div>
                  <div>
                    <span className="block font-bold text-neutral-400 uppercase tracking-wider text-[9.5px]">Submitted</span>
                    <span className="text-neutral-700">{new Date(report.createdAt).toLocaleString()}</span>
                  </div>
                </div>

                {/* Reporter Info */}
                <div className="border-b border-neutral-100 pb-3">
                  <span className="block font-bold text-neutral-400 uppercase tracking-wider text-[9.5px] mb-1">Reporter</span>
                  <div className="p-2 bg-neutral-50 border border-neutral-200 rounded">
                    <p className="font-semibold text-neutral-800">
                      {report.reporter.name || "No name"} (@{report.reporter.username || "username"})
                    </p>
                    <p className="text-neutral-500 font-mono">{report.reporter.email}</p>
                    <p className="text-[10px] text-neutral-400">Reporter ID: {report.reporter.id}</p>
                  </div>
                </div>

                {/* Target Information */}
                <div className="border-b border-neutral-100 pb-3">
                  <span className="block font-bold text-neutral-400 uppercase tracking-wider text-[9.5px] mb-1">Report Target</span>
                  <div className="p-2 bg-neutral-50 border border-neutral-200 rounded space-y-1.5">
                    <p>
                      <strong>Type:</strong> <span className="font-mono text-neutral-700">{report.type}</span>
                    </p>
                    <p>
                      <strong>Target Identifier:</strong> <span className="font-mono text-neutral-700 break-all">{report.targetId}</span>
                    </p>
                    {/* Context Links for Admins to quickly view the content */}
                    {report.type === "USER" && (
                      <Link
                        href={`/profile/${report.targetId}`}
                        target="_blank"
                        className="inline-block text-primary underline text-[10px] font-semibold"
                      >
                        View Public Profile Page &rarr;
                      </Link>
                    )}
                    {report.type === "PROFILE" && (
                      <Link
                        href={`/profile/${report.targetId}`}
                        target="_blank"
                        className="inline-block text-primary underline text-[10px] font-semibold"
                      >
                        View Public Profile Page &rarr;
                      </Link>
                    )}
                    {report.type === "MESSAGE" && (
                      <Link
                        href={`/chat`}
                        target="_blank"
                        className="inline-block text-primary underline text-[10px] font-semibold"
                      >
                        Open Chat Hub to check threads &rarr;
                      </Link>
                    )}
                    {report.type === "FILE" && (
                      <Link
                        href={`/fileaccess`}
                        target="_blank"
                        className="inline-block text-primary underline text-[10px] font-semibold"
                      >
                        Open File Access system &rarr;
                      </Link>
                    )}
                  </div>
                </div>

                {/* Reason & Content Description */}
                <div>
                  <span className="block font-bold text-neutral-400 uppercase tracking-wider text-[9.5px] mb-1">Reason & Description</span>
                  <div className="p-2.5 bg-red-50/50 border border-red-150 rounded space-y-2">
                    <p>
                      <strong>Reason Code:</strong> <span className="text-red-700 font-mono font-bold">{report.reason}</span>
                    </p>
                    <p className="text-neutral-700 leading-relaxed font-normal whitespace-pre-wrap">
                      {report.description}
                    </p>
                  </div>
                </div>

                {/* Status Update / Notes Form */}
                <div className="space-y-2 border-t border-neutral-100 pt-3">
                  <label className="block font-bold text-neutral-400 uppercase tracking-wider text-[9.5px]">Moderator Notes</label>
                  <textarea
                    value={adminNotesText}
                    onChange={(e) => setAdminNotesText(e.target.value)}
                    placeholder="Enter internal logging comments, moderation logs, actions taken..."
                    rows={3}
                    className="w-full bg-white border border-neutral-250 rounded-apple-sm p-2 text-xs focus:outline-none focus:border-black"
                  />
                </div>
              </div>

              {/* Action Buttons */}
              <div className="p-6 bg-neutral-50 border-t border-neutral-100 flex flex-wrap gap-2 justify-end">
                <button
                  onClick={() => handleUpdateReportStatus(report.id, "REVIEWING")}
                  disabled={isUpdatingReport}
                  className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded text-xs font-semibold cursor-pointer disabled:opacity-50"
                >
                  Mark Reviewing
                </button>
                <button
                  onClick={() => handleUpdateReportStatus(report.id, "RESOLVED")}
                  disabled={isUpdatingReport}
                  className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-xs font-semibold cursor-pointer disabled:opacity-50"
                >
                  Resolve
                </button>
                <button
                  onClick={() => handleUpdateReportStatus(report.id, "REJECTED")}
                  disabled={isUpdatingReport}
                  className="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded text-xs font-semibold cursor-pointer disabled:opacity-50"
                >
                  Reject
                </button>
                <button
                  onClick={() => setSelectedReportId(null)}
                  className="px-3 py-1.5 bg-white border border-neutral-300 text-neutral-700 hover:border-black rounded text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        );
      })()}

    </div>
  );
}
