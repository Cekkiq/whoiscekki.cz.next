import React from "react";

interface VersionInfoProps {
  className?: string;
}

export function VersionInfo({ className = "" }: VersionInfoProps) {
  return (
    <div className={`text-xs text-neutral-400 font-mono space-y-0.5 ${className}`}>
      <p className="font-semibold text-neutral-700">WhoIsCekki Platform</p>
      <p>Version 1.0.0</p>
      <p>Build 2026.06.17</p>
    </div>
  );
}
