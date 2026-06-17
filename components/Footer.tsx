"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Shield, FileText, HelpCircle, Activity, Flag, Info } from "lucide-react";

export default function Footer() {
  const pathname = usePathname();

  // Hide footer inside the Chat interface to prevent outer page scrolling
  if (pathname?.startsWith("/chat")) {
    return null;
  }

  return (
    <footer className="w-full bg-white text-black py-8 border-t border-neutral-200 mt-auto select-none">
      <div className="max-w-5xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-4 text-xs font-normal">
        
        {/* Branding & Copyright */}
        <div className="flex items-center space-x-2.5">
          <span className="font-semibold text-neutral-800 font-mono">whoiscekki.cz</span>
          <span className="text-neutral-400">&bull;</span>
          <span className="text-neutral-500 font-mono">&copy; 2026 Tadeáš Grigori. All rights reserved.</span>
        </div>

        {/* Navigation Links */}
        <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
          <Link 
            href="/about" 
            className="text-neutral-500 hover:text-black hover:underline transition-colors flex items-center gap-1"
          >
            <Info className="w-3.5 h-3.5" />
            <span>About</span>
          </Link>
          <Link 
            href="/privacy" 
            className="text-neutral-500 hover:text-black hover:underline transition-colors flex items-center gap-1"
          >
            <Shield className="w-3.5 h-3.5" />
            <span>Privacy Policy</span>
          </Link>
          <Link 
            href="/terms" 
            className="text-neutral-500 hover:text-black hover:underline transition-colors flex items-center gap-1"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Terms</span>
          </Link>
          <Link 
            href="/help" 
            className="text-neutral-500 hover:text-black hover:underline transition-colors flex items-center gap-1"
          >
            <HelpCircle className="w-3.5 h-3.5" />
            <span>Help</span>
          </Link>
          <Link 
            href="/status" 
            className="text-neutral-500 hover:text-black hover:underline transition-colors flex items-center gap-1"
          >
            <Activity className="w-3.5 h-3.5" />
            <span>Status</span>
          </Link>
          <Link 
            href="/report" 
            className="text-neutral-500 hover:text-black hover:underline transition-colors flex items-center gap-1"
          >
            <Flag className="w-3.5 h-3.5" />
            <span>Report</span>
          </Link>
        </div>

      </div>
    </footer>
  );
}
