"use client";

import React, { useState, useTransition, useRef } from "react";
import { useRouter } from "next/navigation";
import { uploadFile, deleteFile, redeemStorageCode, createFileShare, updateFileShare, revokeFileShare, deleteFileShare } from "@/lib/actions/files";
import { 
  FileText, 
  Image as ImageIcon, 
  FileCode, 
  FileSpreadsheet, 
  Archive, 
  File as FileIcon, 
  Download, 
  Trash2, 
  UploadCloud, 
  HardDrive,
  Share2,
  Copy,
  Check,
  Lock,
  Unlock,
  Calendar,
  Hash,
  X,
  ExternalLink
} from "lucide-react";

interface FileDashboardProps {
  files: {
    id: string;
    originalName: string;
    mimeType: string;
    sizeInMb: number;
    createdAt: Date;
    share?: {
      id: string;
      token: string;
      isRevoked: boolean;
      expiresAt: Date | null;
      downloadLimit: number | null;
      downloadsCount: number;
      passwordHash: string | null;
    } | null;
  }[];
  storageUsed: number;
  storageLimit: number;
}

export default function FileDashboard({ 
  files, 
  storageUsed, 
  storageLimit 
}: FileDashboardProps) {
  const router = useRouter();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [deletingIds, setDeletingIds] = useState<Record<string, boolean>>({});
  
  // Voucher redemption states
  const [voucherCode, setVoucherCode] = useState("");
  const [isRedeeming, setIsRedeeming] = useState(false);

  // Share management states
  const [shareFile, setShareFile] = useState<any | null>(null);
  const [copiedFileId, setCopiedFileId] = useState<string | null>(null);
  const [sharePassword, setSharePassword] = useState("");
  const [removePassword, setRemovePassword] = useState(false);
  const [expirationOption, setExpirationOption] = useState("never");
  const [customExpiration, setCustomExpiration] = useState("");
  const [downloadLimitEnabled, setDownloadLimitEnabled] = useState(false);
  const [downloadLimitValue, setDownloadLimitValue] = useState<number | "">("");
  const [isRevokedState, setIsRevokedState] = useState(false);
  const [isSavingShare, setIsSavingShare] = useState(false);
  const [resetDownloads, setResetDownloads] = useState(false);
  const [regenerateToken, setRegenerateToken] = useState(false);

  const openShareModal = (file: any) => {
    setShareFile(file);
    setError(null);
    setSuccess(null);
    setResetDownloads(false);
    setRegenerateToken(false);
    if (file.share) {
      setIsRevokedState(file.share.isRevoked);
      setSharePassword("");
      setRemovePassword(false);
      
      if (file.share.expiresAt) {
        setExpirationOption("custom");
        const expDate = new Date(file.share.expiresAt);
        const tzOffset = expDate.getTimezoneOffset() * 60000;
        const localISOTime = (new Date(expDate.getTime() - tzOffset)).toISOString().slice(0, 16);
        setCustomExpiration(localISOTime);
      } else {
        setExpirationOption("never");
        setCustomExpiration("");
      }

      if (file.share.downloadLimit) {
        setDownloadLimitEnabled(true);
        setDownloadLimitValue(file.share.downloadLimit);
      } else {
        setDownloadLimitEnabled(false);
        setDownloadLimitValue("");
      }
    } else {
      setIsRevokedState(false);
      setSharePassword("");
      setRemovePassword(false);
      setExpirationOption("never");
      setCustomExpiration("");
      setDownloadLimitEnabled(false);
      setDownloadLimitValue("");
    }
  };

  const handleSaveShare = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shareFile) return;

    setIsSavingShare(true);
    setError(null);
    setSuccess(null);

    try {
      if (shareFile.share) {
        const result = await updateFileShare(shareFile.id, {
          password: sharePassword.trim() ? sharePassword : undefined,
          removePassword: removePassword,
          expirationOption,
          customExpiration: expirationOption === "custom" ? customExpiration : undefined,
          downloadLimit: downloadLimitEnabled && downloadLimitValue !== "" ? Number(downloadLimitValue) : null,
          isRevoked: isRevokedState,
          resetDownloads: resetDownloads,
          regenerateToken: regenerateToken,
        });

        if (result.error) {
          setError(result.error);
        } else {
          setSuccess(result.success || "Share settings updated successfully.");
          setShareFile(null);
          router.refresh();
        }
      } else {
        const result = await createFileShare(shareFile.id, {
          password: sharePassword.trim() ? sharePassword : undefined,
          expirationOption,
          customExpiration: expirationOption === "custom" ? customExpiration : undefined,
          downloadLimit: downloadLimitEnabled && downloadLimitValue !== "" ? Number(downloadLimitValue) : undefined,
        });

        if (result.error) {
          setError(result.error);
        } else {
          setSuccess(result.success || "Share link created successfully.");
          setShareFile(null);
          router.refresh();
        }
      }
    } catch (err) {
      console.error(err);
      setError("An unexpected error occurred while saving the share link.");
    } finally {
      setIsSavingShare(false);
    }
  };

  const handleDeleteShare = async () => {
    if (!shareFile || !shareFile.share) return;
    if (!confirm("Are you sure you want to delete this share link? This will permanently disable the current link, and you will have to create a new one to share again.")) return;

    setIsSavingShare(true);
    setError(null);
    setSuccess(null);

    try {
      const result = await deleteFileShare(shareFile.id);
      if (result.error) {
        setError(result.error);
      } else {
        setSuccess(result.success || "Share link deleted successfully.");
        setShareFile(null);
        router.refresh();
      }
    } catch (err) {
      console.error(err);
      setError("An unexpected error occurred while deleting the share link.");
    } finally {
      setIsSavingShare(false);
    }
  };

  const handleCopyLink = (token: string, fileId: string) => {
    const shareUrl = `${window.location.origin}/share/${token}`;
    navigator.clipboard.writeText(shareUrl).then(() => {
      setCopiedFileId(fileId);
      setTimeout(() => {
        setCopiedFileId(null);
      }, 2000);
    }).catch(err => {
      console.error("Clipboard copy failed:", err);
    });
  };
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const storagePercentage = Math.min((storageUsed / storageLimit) * 100, 100);

  const handleRedeemSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!voucherCode.trim()) return;

    setIsRedeeming(true);
    setError(null);
    setSuccess(null);

    try {
      const result = await redeemStorageCode(voucherCode);
      if (result.error) {
        setError(result.error);
      } else {
        setSuccess(result.success || "Voucher code redeemed successfully!");
        setVoucherCode("");
        router.refresh();
      }
    } catch (err) {
      console.error(err);
      setError("An unexpected error occurred during voucher redemption.");
    } finally {
      setIsRedeeming(false);
    }
  };

  // Helper to format file size
  const formatSize = (mb: number) => {
    if (mb < 0.1) {
      const kb = mb * 1024;
      return `${kb.toFixed(1)} KB`;
    }
    return `${mb.toFixed(2)} MB`;
  };

  // Helper to get matching file icon
  const getFileIcon = (mimeType: string) => {
    const type = mimeType.toLowerCase();
    if (type.includes("pdf") || type.includes("text") || type.includes("document")) {
      return <FileText className="w-5 h-5 text-black" />;
    }
    if (type.includes("image")) {
      return <ImageIcon className="w-5 h-5 text-black" />;
    }
    if (type.includes("json") || type.includes("javascript") || type.includes("code") || type.includes("html") || type.includes("css")) {
      return <FileCode className="w-5 h-5 text-black" />;
    }
    if (type.includes("spreadsheet") || type.includes("excel") || type.includes("csv")) {
      return <FileSpreadsheet className="w-5 h-5 text-black" />;
    }
    if (type.includes("zip") || type.includes("tar") || type.includes("rar") || type.includes("archive")) {
      return <Archive className="w-5 h-5 text-black" />;
    }
    return <FileIcon className="w-5 h-5 text-black" />;
  };

  // Drag and drop handlers
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      setSelectedFile(file);
      setError(null);
      setSuccess(null);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSelectedFile(file);
      setError(null);
      setSuccess(null);
    }
  };

  const triggerFileInput = () => {
    fileInputRef.current?.click();
  };

  // Handle upload
  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) return;

    setIsUploading(true);
    setError(null);
    setSuccess(null);

    try {
      const response = await fetch("/api/files/upload", {
        method: "POST",
        headers: {
          "x-filename": encodeURIComponent(selectedFile.name),
          "content-type": selectedFile.type || "application/octet-stream",
        },
        body: selectedFile, // sends raw file stream to server
      });

      const result = await response.json();
      if (!response.ok || result.error) {
        setError(result.error || "Failed to upload file.");
      } else {
        setSuccess(result.success || "File uploaded successfully!");
        setSelectedFile(null);
        if (fileInputRef.current) fileInputRef.current.value = "";
        router.refresh();
      }
    } catch (err) {
      console.error(err);
      setError("An unexpected error occurred during upload.");
    } finally {
      setIsUploading(false);
    }
  };

  // Handle delete
  const handleDeleteClick = async (fileId: string, filename: string) => {
    if (!confirm(`Are you sure you want to delete "${filename}"?`)) {
      return;
    }

    setDeletingIds(prev => ({ ...prev, [fileId]: true }));
    setError(null);
    setSuccess(null);

    try {
      const result = await deleteFile(fileId);
      if (result.error) {
        setError(result.error);
      } else {
        setSuccess(result.success || "File deleted successfully.");
        router.refresh();
      }
    } catch (err) {
      console.error(err);
      setError("An unexpected error occurred during deletion.");
    } finally {
      setDeletingIds(prev => ({ ...prev, [fileId]: false }));
    }
  };

  return (
    <div className="space-y-8 bg-white text-black">
      {/* Header */}
      <div className="border-b border-neutral-200 pb-6">
        <h2 className="text-3xl font-semibold tracking-tight text-black">
          Cloud File Manager
        </h2>
        <p className="text-sm text-black mt-1">
          Upload, download, and manage your private documents and assets.
        </p>
      </div>

      {/* Storage & Upload Zone Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        
        {/* Left Side: Stats & Upload Form */}
        <div className="md:col-span-1 space-y-6">
          {/* Storage Quota Card */}
          <div className="bg-white border border-neutral-200 rounded-apple-lg p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center space-x-2 text-black mb-4">
                <HardDrive className="w-5 h-5 text-black" />
                <span className="font-semibold text-[15px]">Storage Capacity</span>
              </div>
              <div className="flex justify-between items-baseline mb-2">
                <span className="text-2xl font-bold tracking-tight text-black">
                  {storageUsed.toFixed(1)} MB
                </span>
                <span className="text-xs text-black">
                  of {storageLimit} MB
                </span>
              </div>

              {/* Progress Bar */}
              <div className="w-full h-2 bg-neutral-100 rounded-full overflow-hidden border border-neutral-200 mb-3">
                <div
                  className="h-full bg-primary transition-all duration-500"
                  style={{ width: `${storagePercentage}%` }}
                />
              </div>
              
              <span className="text-xs font-semibold text-black block">
                {storagePercentage.toFixed(1)}% space consumed
              </span>
            </div>
          </div>

          {/* Upload Widget */}
          <div className="bg-white border border-neutral-200 rounded-apple-lg p-6">
            <h3 className="text-lg font-semibold tracking-tight mb-4 text-black">
              Upload Files
            </h3>
            
            <form onSubmit={handleUploadSubmit} className="space-y-4">
              <div
                onDragEnter={handleDrag}
                onDragOver={handleDrag}
                onDragLeave={handleDrag}
                onDrop={handleDrop}
                onClick={triggerFileInput}
                className={`border-2 border-dashed rounded-apple-lg p-6 text-center cursor-pointer transition-all flex flex-col items-center justify-center min-h-[140px] ${
                  dragActive 
                    ? "border-primary bg-primary/5" 
                    : "border-neutral-200 hover:border-black"
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  onChange={handleFileChange}
                  className="hidden"
                />
                
                <UploadCloud className="w-8 h-8 text-black mb-3" />
                {selectedFile ? (
                  <div className="text-sm font-semibold text-black truncate max-w-full px-2">
                    {selectedFile.name}
                    <span className="block text-xs font-normal text-neutral-500 mt-1">
                      {formatSize(selectedFile.size / (1024 * 1024))}
                    </span>
                  </div>
                ) : (
                  <div>
                    <p className="text-sm font-semibold text-black">
                      Drag files here or click to browse
                    </p>
                    <p className="text-xs text-neutral-500 mt-1">
                      Max file size based on available quota
                    </p>
                  </div>
                )}
              </div>

              {selectedFile && (
                <button
                  type="submit"
                  disabled={isUploading}
                  className="w-full bg-primary hover:bg-primary-focus text-white rounded-apple-pill py-2.5 px-4 text-sm font-medium transition-all active:scale-[0.98] disabled:opacity-50 flex justify-center items-center cursor-pointer"
                >
                  {isUploading ? (
                    <span className="inline-block animate-spin border-2 border-white border-t-transparent rounded-full w-4 h-4 mr-2" />
                  ) : null}
                  {isUploading ? "Uploading..." : "Start Upload"}
                </button>
              )}
            </form>
          </div>

          {/* Redeem Voucher Widget */}
          <div className="bg-white border border-neutral-200 rounded-apple-lg p-6">
            <h3 className="text-lg font-semibold tracking-tight mb-2 text-black">
              Redeem Storage Code
            </h3>
            <p className="text-xs text-neutral-500 mb-4">
              Enter a valid voucher code to expand your storage limit immediately.
            </p>
            
            <form onSubmit={handleRedeemSubmit} className="space-y-3">
              <input
                type="text"
                value={voucherCode}
                onChange={(e) => setVoucherCode(e.target.value)}
                disabled={isRedeeming}
                placeholder="e.g. 5GB-BONUS-AX91"
                className="w-full bg-white border border-neutral-200 rounded-apple-sm px-4 py-2.5 text-xs text-black focus:outline-none focus:border-primary transition-colors"
                required
              />
              <button
                type="submit"
                disabled={isRedeeming}
                className="w-full bg-black hover:bg-neutral-800 text-white rounded-apple-pill py-2.5 px-4 text-xs font-medium transition-all active:scale-[0.98] disabled:opacity-50 flex justify-center items-center cursor-pointer"
              >
                {isRedeeming ? "Redeeming..." : "Redeem Code"}
              </button>
            </form>
          </div>
        </div>

        {/* Right Side: Files Listing */}
        <div className="md:col-span-2 space-y-4">
          
          {/* Alerts */}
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

          <div className="bg-white border border-neutral-200 rounded-apple-lg overflow-hidden">
            <div className="p-6 border-b border-neutral-200 flex justify-between items-center bg-white">
              <h3 className="text-lg font-semibold tracking-tight text-black">
                Stored Assets ({files.length})
              </h3>
            </div>

            {files.length === 0 ? (
              <div className="p-12 text-center text-neutral-500">
                <FileIcon className="w-12 h-12 text-neutral-300 mx-auto mb-4" />
                <p className="text-sm font-semibold text-black">No files found</p>
                <p className="text-xs text-neutral-500 mt-1">
                  Upload your first file to get started with your secure storage.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
                <table className="w-full text-left border-collapse text-[13px]">
                  <thead>
                    <tr className="border-b border-neutral-200 text-black font-semibold bg-neutral-50/50">
                      <th className="py-3.5 px-3">Name</th>
                      <th className="py-3.5 px-3">Size</th>
                      <th className="py-3.5 px-3">Type</th>
                      <th className="py-3.5 px-3">Uploaded</th>
                      <th className="py-3.5 px-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {files.map((file) => (
                      <tr key={file.id} className="hover:bg-neutral-50/50 transition-colors">
                        <td className="py-4 px-3 font-semibold text-black max-w-[180px] truncate">
                          <div className="flex items-center space-x-3">
                            {getFileIcon(file.mimeType)}
                            <span className="truncate" title={file.originalName}>
                              {file.originalName}
                            </span>
                          </div>
                        </td>
                        <td className="py-4 px-3 font-mono text-black">
                          {formatSize(file.sizeInMb)}
                        </td>
                        <td className="py-4 px-3 text-black truncate max-w-[100px]">
                          {file.mimeType.split("/")[1] || file.mimeType}
                        </td>
                        <td className="py-4 px-3 text-black">
                          {new Date(file.createdAt).toLocaleDateString()}
                        </td>
                        <td className="py-4 px-3 text-right">
                          <div className="flex items-center justify-end space-x-2">
                            {/* Share Action */}
                            {file.share && !file.share.isRevoked && (!file.share.expiresAt || new Date(file.share.expiresAt) > new Date()) && (!file.share.downloadLimit || file.share.downloadsCount < file.share.downloadLimit) ? (
                              <>
                                {/* Copy Download Link */}
                                <button
                                  onClick={() => handleCopyLink(file.share!.token, file.id)}
                                  className="p-1.5 hover:bg-neutral-100 border border-neutral-200 rounded-apple-sm text-black transition-all inline-flex items-center cursor-pointer"
                                  title="Copy share link"
                                >
                                  {copiedFileId === file.id ? (
                                    <Check className="w-4.5 h-4.5 text-green-600" />
                                  ) : (
                                    <Copy className="w-4.5 h-4.5 text-black" />
                                  )}
                                </button>
                                
                                {/* Manage Share Button */}
                                <button
                                  onClick={() => openShareModal(file)}
                                  className="px-2.5 py-1.5 bg-white hover:bg-neutral-50 border border-neutral-200 rounded-apple-sm text-[11px] font-semibold text-black transition-all inline-flex items-center cursor-pointer"
                                  title="Manage share settings"
                                >
                                  <Share2 className="w-3.5 h-3.5 mr-1 text-black" />
                                  Manage
                                </button>
                              </>
                            ) : (
                              /* Share Button */
                              <button
                                onClick={() => openShareModal(file)}
                                className="px-2.5 py-1.5 bg-black hover:bg-white text-white hover:text-black border border-black rounded-apple-sm text-[11px] font-semibold transition-all inline-flex items-center cursor-pointer"
                                title="Share file publicly"
                              >
                                <Share2 className="w-3.5 h-3.5 mr-1" />
                                Share
                              </button>
                            )}

                            {/* Download Action */}
                            <a
                              href={`/api/files/download?id=${file.id}`}
                              className="p-1.5 hover:bg-neutral-100 border border-neutral-200 rounded-apple-sm text-black transition-all inline-flex items-center"
                              title="Download file"
                            >
                              <Download className="w-4 h-4 text-black" />
                            </a>

                            {/* Delete Action */}
                            <button
                              onClick={() => handleDeleteClick(file.id, file.originalName)}
                              disabled={deletingIds[file.id]}
                              className="p-1.5 hover:bg-red-50 border border-neutral-200 hover:border-red-200 rounded-apple-sm text-red-600 transition-all inline-flex items-center disabled:opacity-50 cursor-pointer"
                              title="Delete file"
                            >
                              {deletingIds[file.id] ? (
                                <span className="inline-block animate-spin border-2 border-red-600 border-t-transparent rounded-full w-4 h-4" />
                              ) : (
                                <Trash2 className="w-4 h-4 text-red-600" />
                              )}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
        
      </div>

      {/* Share Configuration Modal */}
      {shareFile && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4 backdrop-blur-xs animate-fade-in">
          <div className="bg-white border border-neutral-200 rounded-apple-lg max-w-md w-full p-6 shadow-md relative text-black">
            
            {/* Close Button */}
            <button
              type="button"
              onClick={() => setShareFile(null)}
              className="absolute top-4 right-4 p-1 text-black hover:bg-neutral-100 rounded-apple-sm transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-xl font-bold tracking-tight mb-2 text-black">
              {shareFile.share ? "Manage File Share" : "Share File Publicly"}
            </h3>
            <p className="text-xs text-neutral-500 mb-6 truncate" title={shareFile.originalName}>
              File: <span className="font-semibold text-black">{shareFile.originalName}</span>
            </p>

            <form onSubmit={handleSaveShare} className="space-y-6">
              
              {/* Active / Revoked status (Only show if share exists) */}
              {shareFile.share && (
                <div className="border border-neutral-200 rounded-apple-sm p-4 bg-neutral-50/30">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-semibold text-black uppercase tracking-wider">Public Share Link</span>
                    <span className={`px-2 py-0.5 text-[10px] font-bold rounded-apple-pill border ${
                      isRevokedState 
                        ? "bg-red-50 text-red-600 border-red-200" 
                        : (shareFile.share.expiresAt && new Date(shareFile.share.expiresAt) < new Date())
                          ? "bg-red-50 text-red-600 border-red-200"
                          : (shareFile.share.downloadLimit && shareFile.share.downloadsCount >= shareFile.share.downloadLimit)
                            ? "bg-red-50 text-red-600 border-red-200"
                            : "bg-green-50 text-green-600 border-green-200"
                    }`}>
                      {isRevokedState 
                        ? "Revoked/Disabled" 
                        : (shareFile.share.expiresAt && new Date(shareFile.share.expiresAt) < new Date())
                          ? "Expired"
                          : (shareFile.share.downloadLimit && shareFile.share.downloadsCount >= shareFile.share.downloadLimit)
                            ? "Limit Reached"
                            : "Active"
                      }
                    </span>
                  </div>
                  
                  {/* Share Stats */}
                  <div className="grid grid-cols-2 gap-2 text-xs text-black font-mono">
                    <div>Downloads: <span className="font-semibold">{shareFile.share.downloadsCount} / {shareFile.share.downloadLimit || "∞"}</span></div>
                    {shareFile.share.expiresAt && (
                      <div className="truncate" title={new Date(shareFile.share.expiresAt).toLocaleString()}>
                        Expires: <span className="font-semibold">{new Date(shareFile.share.expiresAt).toLocaleDateString()}</span>
                      </div>
                    )}
                  </div>

                  <div className="mt-4 flex items-center">
                    <input
                      id="revoke-toggle"
                      type="checkbox"
                      checked={!isRevokedState}
                      onChange={(e) => setIsRevokedState(!e.target.checked)}
                      className="mr-2 h-4 w-4 rounded border-neutral-200 text-black focus:ring-black cursor-pointer"
                    />
                    <label htmlFor="revoke-toggle" className="text-xs font-semibold text-black cursor-pointer">
                      Enable Public Access
                    </label>
                  </div>

                  <div className="mt-4 pt-3 border-t border-neutral-200 space-y-2">
                    <div className="flex items-center">
                      <input
                        id="reset-downloads-checkbox"
                        type="checkbox"
                        checked={resetDownloads}
                        onChange={(e) => setResetDownloads(e.target.checked)}
                        className="mr-2 h-4 w-4 rounded border-neutral-200 text-black focus:ring-black cursor-pointer"
                      />
                      <label htmlFor="reset-downloads-checkbox" className="text-xs text-black cursor-pointer">
                        Reset downloads counter to 0
                      </label>
                    </div>

                    <div className="flex items-center">
                      <input
                        id="regenerate-token-checkbox"
                        type="checkbox"
                        checked={regenerateToken}
                        onChange={(e) => setRegenerateToken(e.target.checked)}
                        className="mr-2 h-4 w-4 rounded border-neutral-200 text-black focus:ring-black cursor-pointer"
                      />
                      <label htmlFor="regenerate-token-checkbox" className="text-xs text-black cursor-pointer">
                        Generate new share URL (changes current link)
                      </label>
                    </div>
                  </div>
                </div>
              )}

              {/* Expiration Settings */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-black uppercase tracking-wider mb-1.5 flex items-center">
                  <Calendar className="w-3.5 h-3.5 mr-1" /> Expiration
                </label>
                <select
                  value={expirationOption}
                  onChange={(e) => setExpirationOption(e.target.value)}
                  className="w-full bg-white border border-neutral-200 rounded-apple-sm px-3 py-2 text-sm text-black focus:outline-none focus:border-black transition-colors"
                >
                  <option value="never">No Expiration</option>
                  <option value="1h">1 Hour</option>
                  <option value="24h">24 Hours</option>
                  <option value="7d">7 Days</option>
                  <option value="30d">30 Days</option>
                  <option value="custom">Custom Date & Time</option>
                </select>

                {expirationOption === "custom" && (
                  <input
                    type="datetime-local"
                    value={customExpiration}
                    onChange={(e) => setCustomExpiration(e.target.value)}
                    className="w-full bg-white border border-neutral-200 rounded-apple-sm px-3 py-2 text-sm text-black focus:outline-none focus:border-black transition-colors mt-2"
                    required
                  />
                )}
              </div>

              {/* Password Protection */}
              <div className="space-y-2">
                <div className="flex items-center">
                  <Lock className="w-3.5 h-3.5 mr-1" />
                  <span className="text-xs font-semibold text-black uppercase tracking-wider">Password Protection</span>
                </div>
                
                {shareFile.share && shareFile.share.passwordHash && (
                  <div className="flex items-center mb-2">
                    <input
                      id="remove-pwd-checkbox"
                      type="checkbox"
                      checked={removePassword}
                      onChange={(e) => {
                        setRemovePassword(e.target.checked);
                        if (e.target.checked) setSharePassword("");
                      }}
                      className="mr-2 h-4 w-4 rounded border-neutral-200 text-black focus:ring-black cursor-pointer"
                    />
                    <label htmlFor="remove-pwd-checkbox" className="text-xs font-semibold text-red-600 cursor-pointer">
                      Remove password protection
                    </label>
                  </div>
                )}

                {(!shareFile.share || !shareFile.share.passwordHash || !removePassword) && (
                  <div>
                    <input
                      type="password"
                      value={sharePassword}
                      onChange={(e) => setSharePassword(e.target.value)}
                      placeholder={shareFile.share && shareFile.share.passwordHash ? "Enter new password (optional)" : "Set password (optional)"}
                      className="w-full bg-white border border-neutral-200 rounded-apple-sm px-3 py-2 text-sm text-black focus:outline-none focus:border-black transition-colors"
                      disabled={removePassword}
                    />
                    <p className="text-[10px] text-neutral-500 mt-1">
                      Leave empty to not require password verification.
                    </p>
                  </div>
                )}
              </div>

              {/* Download Limits */}
              <div className="space-y-2">
                <div className="flex items-center">
                  <Hash className="w-3.5 h-3.5 mr-1" />
                  <span className="text-xs font-semibold text-black uppercase tracking-wider">Download Limit</span>
                </div>
                
                <div className="flex items-center mb-2">
                  <input
                    id="limit-downloads-toggle"
                    type="checkbox"
                    checked={downloadLimitEnabled}
                    onChange={(e) => {
                      setDownloadLimitEnabled(e.target.checked);
                      if (!e.target.checked) setDownloadLimitValue("");
                    }}
                    className="mr-2 h-4 w-4 rounded border-neutral-200 text-black focus:ring-black cursor-pointer"
                  />
                  <label htmlFor="limit-downloads-toggle" className="text-xs font-semibold text-black cursor-pointer">
                    Limit total downloads
                  </label>
                </div>

                {downloadLimitEnabled && (
                  <input
                    type="number"
                    min="1"
                    value={downloadLimitValue}
                    onChange={(e) => setDownloadLimitValue(e.target.value === "" ? "" : Number(e.target.value))}
                    placeholder="e.g. 10"
                    className="w-full bg-white border border-neutral-200 rounded-apple-sm px-3 py-2 text-sm text-black focus:outline-none focus:border-black transition-colors"
                    required
                  />
                )}
              </div>

              {/* Footer Buttons */}
              <div className="pt-4 border-t border-neutral-200 flex flex-col sm:flex-row sm:justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShareFile(null)}
                  className="bg-white hover:bg-neutral-100 border border-neutral-200 text-black rounded-apple-pill py-2 px-4 text-xs font-semibold transition-all active:scale-[0.98] cursor-pointer"
                >
                  Cancel
                </button>
                {shareFile.share && (
                  <button
                    type="button"
                    onClick={handleDeleteShare}
                    className="bg-white hover:bg-red-50 border border-red-200 text-red-600 rounded-apple-pill py-2 px-4 text-xs font-semibold transition-all active:scale-[0.98] cursor-pointer sm:mr-auto"
                    title="Delete share link permanently"
                  >
                    Delete Share Link
                  </button>
                )}
                <button
                  type="submit"
                  disabled={isSavingShare}
                  className="bg-black hover:bg-white border border-black text-white hover:text-black rounded-apple-pill py-2 px-4 text-xs font-semibold transition-all active:scale-[0.98] cursor-pointer"
                >
                  {isSavingShare ? "Saving..." : shareFile.share ? "Save Changes" : "Create Link"}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}
    </div>
  );
}
