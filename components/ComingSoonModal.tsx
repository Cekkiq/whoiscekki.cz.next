"use client";

import React from "react";
import { Info, X } from "lucide-react";

interface ComingSoonModalProps {
  isOpen: boolean;
  onClose: () => void;
  featureName: string;
  message?: string;
}

export default function ComingSoonModal({
  isOpen,
  onClose,
  featureName,
  message,
}: ComingSoonModalProps) {
  if (!isOpen) return null;

  const displayMessage =
    message || `${featureName} is coming soon. This feature is currently under development.`;

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-neutral-900/40 backdrop-blur-xs transition-opacity duration-300"
        onClick={onClose}
      />

      {/* Modal Container */}
      <div className="relative w-full max-w-sm bg-white border border-neutral-200 rounded-[18px] p-6 shadow-2xl z-10 transition-transform duration-300 animate-in fade-in zoom-in-95 duration-200">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-neutral-400 hover:text-black transition-colors p-1 rounded-full hover:bg-neutral-100"
          aria-label="Close"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex flex-col items-center text-center space-y-4 pt-2">
          {/* Icon */}
          <div className="w-12 h-12 bg-neutral-50 rounded-full flex items-center justify-center border border-neutral-100 text-black">
            <Info className="w-5 h-5 text-neutral-600" />
          </div>

          {/* Heading */}
          <h4 className="text-base font-semibold text-black tracking-tight">
            Coming Soon
          </h4>

          {/* Message */}
          <p className="text-xs text-neutral-500 leading-relaxed max-w-[280px]">
            {displayMessage}
          </p>

          {/* Dismiss button */}
          <button
            onClick={onClose}
            className="w-full bg-black text-white hover:bg-neutral-800 transition-colors rounded-full py-2.5 px-6 text-xs font-semibold cursor-pointer mt-2"
          >
            Dismiss
          </button>
        </div>
      </div>
    </div>
  );
}
