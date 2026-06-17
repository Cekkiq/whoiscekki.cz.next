import Link from "next/link";
import { Compass } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-[85vh] bg-parchment text-black flex items-center justify-center p-4 antialiased">
      <div className="max-w-2xl w-full bg-white border border-hairline rounded-apple-lg p-8 md:p-12 shadow-sm text-center space-y-8">
        
        {/* Hero Icon & Code */}
        <div className="space-y-3 flex flex-col items-center">
          <div className="w-16 h-16 bg-neutral-50 rounded-full border border-hairline flex items-center justify-center text-black">
            <Compass className="w-8 h-8 text-black" />
          </div>
          <h1 className="text-7xl md:text-8xl font-semibold tracking-tighter text-black">
            404
          </h1>
          <span className="px-3 py-1 bg-surface-pearl text-xs font-semibold rounded-apple-pill border border-divider-soft text-ink-muted-80">
            Client Errors (4xx)
          </span>
        </div>

        {/* Message info */}
        <div className="space-y-3 max-w-lg mx-auto">
          <h2 className="text-2xl font-bold tracking-tight text-black">
            Not Found
          </h2>
          <p className="text-sm font-semibold text-neutral-500 uppercase tracking-wider">
            Resource does not exist
          </p>
          <p className="text-sm text-black leading-relaxed mt-2 pt-2 border-t border-divider-soft">
            The page or file you are trying to reach could not be found. It may have been renamed, removed, or never existed.
          </p>
        </div>

        {/* Solution box */}
        <div className="bg-neutral-50 border border-divider-soft rounded-apple-md p-4 text-xs max-w-lg mx-auto text-left space-y-1">
          <span className="font-semibold text-black uppercase tracking-wider text-[10px]">Suggested Fix</span>
          <p className="text-black leading-relaxed">Double-check the spelling of the URL, or use the navigation link below to return home.</p>
        </div>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row justify-center items-center gap-3 pt-4 border-t border-divider-soft">
          <Link
            href="/fileaccess"
            className="w-full sm:w-auto bg-black hover:bg-neutral-800 border border-black text-white hover:text-white rounded-apple-pill py-2.5 px-6 text-sm font-semibold transition-all active:scale-[0.98] text-center"
          >
            Back to Dashboard
          </Link>
          <Link
            href="/error"
            className="w-full sm:w-auto bg-white hover:bg-neutral-50 border border-hairline text-black rounded-apple-pill py-2.5 px-6 text-sm font-semibold transition-all active:scale-[0.98] text-center"
          >
            Browse All Errors
          </Link>
        </div>
      </div>
    </div>
  );
}
