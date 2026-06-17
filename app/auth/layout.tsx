import React from "react";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex-grow flex flex-col justify-center items-center bg-white text-black px-4 py-12">
      <div className="w-full max-w-[440px] bg-white border border-neutral-200 rounded-apple-lg p-8 md:p-10 flex flex-col">
        {/* Minimalist Logo / Brand Header */}
        <div className="mb-8 text-center">
          <span className="font-semibold text-lg tracking-widest uppercase text-black select-none">
            whoiscekki.cz
          </span>
        </div>
        {children}
      </div>
      <div className="mt-8 text-center text-xs text-neutral-400">
        &copy; {new Date().getFullYear()} whoiscekki.cz. All rights reserved.
      </div>
    </div>
  );
}

