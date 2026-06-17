"use client";

import React, { useState, useTransition } from "react";
import { submitReport } from "@/lib/actions/report";
import { CheckCircle2, ShieldAlert } from "lucide-react";
import { useRouter } from "next/navigation";

interface ReportFormProps {
  initialType?: string;
  initialTargetId?: string;
}

export default function ReportForm({ initialType = "", initialTargetId = "" }: ReportFormProps) {
  const router = useRouter();
  const [type, setType] = useState(initialType || "USER");
  const [targetId, setTargetId] = useState(initialTargetId || "");
  const [reason, setReason] = useState("SPAM");
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [submittedId, setSubmittedId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!targetId.trim()) {
      setError("Please specify the target identifier or ID.");
      return;
    }

    if (description.length < 5) {
      setError("Please describe the issue in at least 5 characters.");
      return;
    }

    startTransition(async () => {
      try {
        const res = await submitReport({
          type: type as any,
          targetId: targetId.trim(),
          reason: reason as any,
          description: description.trim(),
        });

        if (res.error) {
          setError(res.error);
        } else if (res.success && res.reportId) {
          setSuccess(res.message || "Report submitted successfully.");
          setSubmittedId(res.reportId);
          setTargetId("");
          setDescription("");
          router.refresh();
        }
      } catch (err) {
        setError("An unexpected error occurred. Please try again.");
      }
    });
  };

  if (success && submittedId) {
    return (
      <div className="p-6 bg-emerald-50 border border-emerald-200 rounded-apple-lg text-emerald-950 space-y-4 animate-fade-in">
        <div className="flex items-center gap-3">
          <CheckCircle2 className="w-8 h-8 text-emerald-600 shrink-0" />
          <div>
            <h3 className="font-semibold text-sm">Report Saved Successfully</h3>
            <p className="text-xs text-emerald-800">
              Thank you for helping secure our workspace platform.
            </p>
          </div>
        </div>
        <div className="bg-white/80 p-3 rounded border border-emerald-100 font-mono text-[10px] space-y-1">
          <p><strong>REPORT ID:</strong> {submittedId}</p>
          <p><strong>STATUS:</strong> PENDING MODERATION</p>
        </div>
        <div className="pt-2">
          <button
            onClick={() => {
              setSuccess(null);
              setSubmittedId(null);
            }}
            className="text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-apple-pill transition-colors cursor-pointer"
          >
            Submit Another Report
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div className="p-4 bg-red-50 border border-red-200 text-xs text-red-950 rounded-apple-sm font-semibold">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-neutral-500 mb-1.5">
            What are you reporting?
          </label>
          <select
            value={type}
            onChange={(e) => setType(e.target.value)}
            disabled={isPending}
            className="w-full bg-white border border-neutral-250 rounded-apple-sm px-3 py-2 text-xs text-black focus:outline-none focus:border-black disabled:opacity-50"
          >
            <option value="USER">User Account</option>
            <option value="PROFILE">Public Profile</option>
            <option value="MESSAGE">Chat Message</option>
            <option value="CHAT_CONTENT">Direct Message/Group Chat</option>
            <option value="FILE">Uploaded File</option>
            <option value="SHARED_LINK">Shared Access Link</option>
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-neutral-500 mb-1.5">
            Reason for report
          </label>
          <select
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            disabled={isPending}
            className="w-full bg-white border border-neutral-250 rounded-apple-sm px-3 py-2 text-xs text-black focus:outline-none focus:border-black disabled:opacity-50"
          >
            <option value="SPAM">Spam or mass requests</option>
            <option value="HARASSMENT">Harassment or targeting</option>
            <option value="ABUSE">Abuse or hate speech</option>
            <option value="INAPPROPRIATE_CONTENT">Inappropriate or graphic content</option>
            <option value="MALICIOUS_FILES">Malicious files or phishing</option>
            <option value="OTHER">Other violation</option>
          </select>
        </div>
      </div>

      <div>
        <label className="block text-[11px] font-bold uppercase tracking-wider text-neutral-500 mb-1.5">
          Target ID / Username / Link Token
        </label>
        <input
          type="text"
          value={targetId}
          onChange={(e) => setTargetId(e.target.value)}
          disabled={isPending}
          placeholder={
            type === "USER" || type === "PROFILE"
              ? "username or user-id"
              : type === "MESSAGE"
              ? "message-id (e.g. cku1...)"
              : type === "FILE"
              ? "file-id (e.g. clf2...)"
              : "identifier or URL link token"
          }
          className="w-full bg-white border border-neutral-250 rounded-apple-sm px-4 py-2.5 text-xs text-black focus:outline-none focus:border-black disabled:opacity-50"
          required
        />
        <span className="text-[10px] text-neutral-400 mt-1 block">
          Ensure you enter the exact unique ID or username associated with the violation.
        </span>
      </div>

      <div>
        <label className="block text-[11px] font-bold uppercase tracking-wider text-neutral-500 mb-1.5">
          Detailed Description
        </label>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          disabled={isPending}
          rows={4}
          placeholder="Please explain the details of the violation, e.g. dates, times, specific messages, or contents uploaded..."
          className="w-full bg-white border border-neutral-250 rounded-apple-sm px-4 py-2.5 text-xs text-black focus:outline-none focus:border-black disabled:opacity-50 resize-y"
          required
        />
      </div>

      <button
        type="submit"
        disabled={isPending}
        className="w-full bg-red-600 text-white hover:bg-red-700 transition-colors rounded-apple-pill py-2.5 px-6 text-xs font-semibold cursor-pointer disabled:opacity-50 mt-2 flex items-center justify-center gap-1.5"
      >
        <ShieldAlert className="w-4 h-4" />
        <span>{isPending ? "Submitting Report..." : "Submit Violation Report"}</span>
      </button>
    </form>
  );
}
