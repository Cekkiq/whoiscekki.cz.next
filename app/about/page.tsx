import React from "react";
import Link from "next/link";
import { Server, Shield, MessageSquare, HardDrive, Cpu, ExternalLink } from "lucide-react";
import { VersionInfo } from "@/components/VersionInfo";

export default function AboutPage() {
  return (
    <div className="flex-grow flex flex-col bg-white text-black py-16 px-6 sm:px-12 select-none">
      <div className="max-w-3xl mx-auto space-y-12">
        
        {/* Header Section */}
        <div className="border-b border-neutral-200 pb-8 space-y-4">
          <h1 className="text-4xl font-semibold tracking-tight text-black">About the Platform</h1>
          <p className="text-base text-neutral-600 max-w-xl leading-relaxed">
            whoiscekki.cz is a unified, high-performance personal workspace, secure cloud storage vault, and real-time chat hub built for team coordination.
          </p>
        </div>

        {/* Feature Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-primary">
              <HardDrive className="w-5 h-5" />
              <h2 className="text-base font-semibold text-black">Secure File Access</h2>
            </div>
            <p className="text-xs text-neutral-500 leading-relaxed">
              Store large files, configure password protection, enforce custom download limits, and generate secure time-expiring share link tokens instantly.
            </p>
          </div>

          <div className="space-y-3">
            <div className="flex items-center gap-2 text-primary">
              <MessageSquare className="w-5 h-5" />
              <h2 className="text-base font-semibold text-black">Real-time Messaging</h2>
            </div>
            <p className="text-xs text-neutral-500 leading-relaxed">
              Coordinate in direct messaging threads and multi-user group chat channels with support for markdown, attachments, reactions, and live pings.
            </p>
          </div>

          <div className="space-y-3">
            <div className="flex items-center gap-2 text-primary">
              <Shield className="w-5 h-5" />
              <h2 className="text-base font-semibold text-black">Cryptographic Safety</h2>
            </div>
            <p className="text-xs text-neutral-500 leading-relaxed">
              Enhanced credential validation using salted bcrypt hashing, device session controls, verification tokens, WebAuthn Passkeys, and Multi-Factor Auth.
            </p>
          </div>

          <div className="space-y-3">
            <div className="flex items-center gap-2 text-primary">
              <Cpu className="w-5 h-5" />
              <h2 className="text-base font-semibold text-black">Dynamic Tech Stack</h2>
            </div>
            <p className="text-xs text-neutral-500 leading-relaxed">
              Powered by Next.js, Prisma, Tailwind CSS, SQLite, and state-of-the-art server components for lighting-fast performance.
            </p>
          </div>
        </div>

        {/* Technical details & version */}
        <div className="bg-neutral-50 border border-neutral-200 rounded-apple-lg p-6 space-y-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-neutral-200/60 pb-4">
            <div>
              <h3 className="text-sm font-semibold text-black">System Specifications</h3>
              <p className="text-xs text-neutral-500 mt-0.5">Build details and deployment parameters</p>
            </div>
            <VersionInfo />
          </div>

          <div className="flex justify-between items-center text-xs text-neutral-600">
            <span>Need legal details?</span>
            <div className="flex gap-4">
              <Link href="/privacy" className="text-primary hover:underline font-semibold flex items-center gap-0.5">
                <span>Privacy</span>
                <ExternalLink className="w-3 h-3" />
              </Link>
              <Link href="/terms" className="text-primary hover:underline font-semibold flex items-center gap-0.5">
                <span>Terms</span>
                <ExternalLink className="w-3 h-3" />
              </Link>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
