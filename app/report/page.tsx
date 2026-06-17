import React from "react";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import Link from "next/link";
import { AlertOctagon, HelpCircle, ShieldAlert, CheckCircle2, Eye, Hourglass, ShieldCheck, XCircle } from "lucide-react";
import ReportForm from "./ReportForm";

export const dynamic = "force-dynamic";

export default async function ReportPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string; targetId?: string }>;
}) {
  const session = await auth();
  const user = session?.user;
  const params = await searchParams;

  if (!user) {
    return (
      <div className="flex-grow flex flex-col bg-[#f5f5f7] items-center justify-center p-6 select-none text-black">
        <div className="max-w-md w-full bg-white rounded-apple-lg border border-neutral-200 p-8 text-center space-y-6">
          <div className="w-12 h-12 rounded-full bg-amber-50 border border-amber-200 flex items-center justify-center mx-auto text-amber-500">
            <AlertOctagon className="w-6 h-6" />
          </div>
          <div className="space-y-2">
            <h1 className="text-xl font-semibold tracking-tight">Authentication Required</h1>
            <p className="text-sm text-neutral-500 leading-normal">
              You must be logged in to access the platform report system and flag content for review.
            </p>
          </div>
          <div className="pt-2">
            <Link
              href={`/auth/login?redirect=/report`}
              className="inline-flex justify-center items-center w-full bg-black text-white hover:bg-neutral-800 transition-colors rounded-apple-pill py-2.5 px-6 text-xs font-semibold cursor-pointer"
            >
              Sign In to Continue
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Retrieve user's previous reports
  const reports = await db.report.findMany({
    where: { reporterId: user.id },
    orderBy: { createdAt: "desc" },
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "PENDING":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-apple-pill text-[10px] font-semibold bg-neutral-100 text-neutral-600 border border-neutral-200">
            <Hourglass className="w-2.5 h-2.5" />
            <span>Pending</span>
          </span>
        );
      case "REVIEWING":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-apple-pill text-[10px] font-semibold bg-blue-50 text-blue-600 border border-blue-100">
            <Eye className="w-2.5 h-2.5 animate-pulse" />
            <span>Reviewing</span>
          </span>
        );
      case "RESOLVED":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-apple-pill text-[10px] font-semibold bg-emerald-50 text-emerald-600 border border-emerald-100">
            <ShieldCheck className="w-2.5 h-2.5" />
            <span>Resolved</span>
          </span>
        );
      case "REJECTED":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-apple-pill text-[10px] font-semibold bg-red-50 text-red-600 border border-red-100">
            <XCircle className="w-2.5 h-2.5" />
            <span>Rejected</span>
          </span>
        );
      default:
        return null;
    }
  };

  return (
    <div className="flex-grow flex flex-col bg-[#f5f5f7] text-black py-16 px-6 sm:px-12 select-none">
      <div className="max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-8">
        
        {/* Left Column: Submission Form */}
        <div className="md:col-span-2 space-y-6">
          <div className="bg-white rounded-apple-lg border border-neutral-200 p-6 sm:p-8 space-y-6">
            <div className="flex items-center space-x-3 text-red-600">
              <ShieldAlert className="w-7 h-7" />
              <h1 className="text-2xl font-semibold tracking-tight text-black">Submit a Report</h1>
            </div>
            <p className="text-xs text-neutral-500 leading-normal border-b border-neutral-100 pb-4">
              Help us keep whoiscekki.cz safe. Use this form to report platform activities, malicious uploads, chats, or user profiles violating our acceptable use guidelines.
            </p>

            <ReportForm 
              initialType={params.type} 
              initialTargetId={params.targetId} 
            />
          </div>
        </div>

        {/* Right Column: User's History / Info */}
        <div className="space-y-6">
          {/* Guidelines info card */}
          <div className="bg-white rounded-apple-lg border border-neutral-200 p-6 space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-400 flex items-center gap-1.5">
              <HelpCircle className="w-3.5 h-3.5 text-neutral-400" />
              <span>Reporting Guide</span>
            </h3>
            <ul className="text-xs text-neutral-600 space-y-2.5 leading-relaxed">
              <li>
                <strong>Target IDs:</strong> Retrieve IDs from message option menus, file share info displays, or user account metadata.
              </li>
              <li>
                <strong>Anonymity:</strong> Moderators see the reporter identity to prevent spam reports, but the reported party will never see who reported them.
              </li>
              <li>
                <strong>Statuses:</strong> Pending reviews are typically resolved within 24 hours.
              </li>
            </ul>
          </div>

          {/* User's Reports list */}
          <div className="bg-white rounded-apple-lg border border-neutral-200 p-6 space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-400">
              Your Reports ({reports.length})
            </h3>
            {reports.length === 0 ? (
              <p className="text-xs text-neutral-400 italic">No reports submitted yet.</p>
            ) : (
              <div className="space-y-3.5 max-h-[300px] overflow-y-auto pr-1">
                {reports.map((report) => (
                  <div key={report.id} className="p-3 bg-neutral-50 border border-neutral-150 rounded-apple-sm text-xs space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="font-mono text-[10px] font-bold text-neutral-500">
                        ID: {report.id.substring(0, 8)}...
                      </span>
                      {getStatusBadge(report.status)}
                    </div>
                    <div className="space-y-0.5">
                      <p className="font-semibold text-neutral-800">
                        {report.type} &bull; {report.reason}
                      </p>
                      <p className="text-[10px] text-neutral-400">
                        Submitted: {new Date(report.createdAt).toLocaleDateString()}
                      </p>
                      {report.adminNotes && (
                        <div className="mt-2 p-2 bg-neutral-100 border border-neutral-200 rounded text-[10px] text-neutral-600">
                          <strong className="text-neutral-700">Moderator note:</strong> {report.adminNotes}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
