"use client";

import React, { useState, useRef } from "react";
import { verifyPassword } from "@/lib/actions/files";
import { Lock, Download, AlertTriangle } from "lucide-react";

interface ShareDownloadClientProps {
  token: string;
  fileName: string;
  fileSize: number;
  createdAt: Date;
  isPasswordProtected: boolean;
}

export default function ShareDownloadClient({
  token,
  fileName,
  fileSize,
  createdAt,
  isPasswordProtected,
}: ShareDownloadClientProps) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isVerifying, setIsVerifying] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  const handleDownloadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (isPasswordProtected) {
      if (!password.trim()) {
        setError("Please enter the password.");
        return;
      }

      setIsVerifying(true);
      try {
        const result = await verifyPassword(token, password);
        if (result.error) {
          setError(result.error);
          setIsVerifying(false);
          return;
        }
      } catch (err) {
        console.error(err);
        setError("Failed to verify password.");
        setIsVerifying(false);
        return;
      }
      setIsVerifying(false);
    }

    // Submit the native HTML form to trigger file download via POST (avoids password in URL/GET log)
    if (formRef.current) {
      formRef.current.submit();
    }
  };

  const formatSize = (mb: number) => {
    if (mb < 0.1) {
      const kb = mb * 1024;
      return `${kb.toFixed(1)} KB`;
    }
    return `${mb.toFixed(2)} MB`;
  };

  return (
    <div className="space-y-6">
      {/* File Info */}
      <div className="bg-neutral-50 border border-neutral-200 rounded-apple-sm p-4 space-y-2">
        <div className="text-xs font-semibold text-black uppercase tracking-wider">Shared File</div>
        <div className="text-lg font-bold text-black break-all">{fileName}</div>
        <div className="flex gap-4 text-xs text-neutral-500 font-mono">
          <div>Size: <span className="font-semibold text-black">{formatSize(fileSize)}</span></div>
          <div>Shared: <span className="font-semibold text-black">{new Date(createdAt).toLocaleDateString()}</span></div>
        </div>
      </div>

      <form ref={formRef} action="/api/files/download" method="POST" onSubmit={handleDownloadSubmit} className="space-y-6">
        {/* Hidden inputs to pass data to download endpoint */}
        <input type="hidden" name="token" value={token} />
        {isPasswordProtected && (
          <input type="hidden" name="password" value={password} />
        )}

        {/* Password input */}
        {isPasswordProtected && (
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-black uppercase tracking-wider flex items-center">
              <Lock className="w-3.5 h-3.5 mr-1 text-black" /> Password Required
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password to access download"
              className="w-full bg-white border border-neutral-200 rounded-apple-sm px-3 py-2 text-sm text-black focus:outline-none focus:border-black transition-colors"
              required
            />
            {error && (
              <p className="text-xs text-red-600 font-semibold">{error}</p>
            )}
          </div>
        )}

        {/* Public Download Disclaimer */}
        <div className="border border-neutral-200 rounded-apple-sm p-4 space-y-2 bg-white">
          <div className="flex items-center space-x-1.5 text-black font-semibold text-xs uppercase tracking-wider">
            <AlertTriangle className="w-4 h-4 text-black" />
            <span>Disclaimer</span>
          </div>
          <p className="text-[11px] text-black leading-relaxed">
            Disclaimer:
            <br />
            The &quot;whoiscekki.cz&quot; website does not guarantee that this file is free from malware, viruses, or other harmful content.
            Download and open this file at your own risk.
          </p>
        </div>

        {/* Download Button */}
        <button
          type="submit"
          disabled={isVerifying}
          className="w-full bg-black hover:bg-white border border-black text-white hover:text-black rounded-apple-pill py-3 px-4 text-sm font-semibold transition-all active:scale-[0.98] disabled:opacity-50 flex justify-center items-center cursor-pointer"
        >
          <Download className="w-4 h-4 mr-2" />
          {isVerifying ? "Verifying..." : "Download File"}
        </button>
      </form>
    </div>
  );
}
