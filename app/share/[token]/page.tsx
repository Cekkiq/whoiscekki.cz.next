import { db } from "@/lib/db";
import { notFound } from "next/navigation";
import ShareDownloadClient from "./ShareDownloadClient";

export default async function SharePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;

  const share = await db.fileShare.findUnique({
    where: { token },
    include: {
      file: {
        select: {
          originalName: true,
          mimeType: true,
          sizeInMb: true,
          createdAt: true,
        },
      },
    },
  });

  if (!share) {
    notFound();
  }

  // Check state:
  const isRevoked = share.isRevoked;
  const isExpired = share.expiresAt ? new Date(share.expiresAt) < new Date() : false;
  const isLimitReached = share.downloadLimit ? share.downloadsCount >= share.downloadLimit : false;
  const isPasswordProtected = !!share.passwordHash;

  return (
    <div className="min-h-screen bg-white text-black flex items-center justify-center p-4">
      <div className="max-w-md w-full border border-neutral-200 rounded-apple-lg p-8 space-y-6">
        {/* Logo/Branding */}
        <div className="border-b border-neutral-200 pb-4">
          <h1 className="text-xl font-bold tracking-tight text-black">whoiscekki.cz</h1>
          <p className="text-xs text-neutral-500 mt-1">Secure Public File Sharing</p>
        </div>

        {isRevoked ? (
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-red-600">Share Link Unavailable</h2>
            <p className="text-sm text-black">
              This share link has been disabled by the owner. The file is no longer accessible.
            </p>
            <div className="pt-4 border-t border-neutral-200">
              <a href="/" className="text-xs font-semibold hover:underline text-black">
                &larr; Back to Home
              </a>
            </div>
          </div>
        ) : isExpired ? (
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-red-600">Share Link Expired</h2>
            <p className="text-sm text-black">
              This share link has expired and the file is no longer available through this link.
            </p>
            <p className="text-xs text-neutral-500">
              The file itself remains securely stored on our servers.
            </p>
            <div className="pt-4 border-t border-neutral-200">
              <a href="/" className="text-xs font-semibold hover:underline text-black">
                &larr; Back to Home
              </a>
            </div>
          </div>
        ) : isLimitReached ? (
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-red-600">Download Limit Reached</h2>
            <p className="text-sm text-black">
              This file has reached its configured download limit and is no longer available for download.
            </p>
            <div className="pt-4 border-t border-neutral-200">
              <a href="/" className="text-xs font-semibold hover:underline text-black">
                &larr; Back to Home
              </a>
            </div>
          </div>
        ) : (
          <ShareDownloadClient
            token={token}
            fileName={share.file.originalName}
            fileSize={share.file.sizeInMb}
            createdAt={share.file.createdAt}
            isPasswordProtected={isPasswordProtected}
          />
        )}
      </div>
    </div>
  );
}
