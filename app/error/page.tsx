"use client";

import React, { useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  AlertCircle,
  Lock,
  CreditCard,
  ShieldAlert,
  Compass,
  Slash,
  Clock,
  RefreshCw,
  Trash2,
  FileX,
  Link2,
  FileWarning,
  Coffee,
  Flame,
  Server,
  Construction,
  Network,
  Activity,
  Hourglass,
  FileCode,
  Search,
  ArrowLeft,
  ChevronRight
} from "lucide-react";

interface ErrorDetail {
  code: string;
  title: string;
  description: string;
  category: "Client Errors (4xx)" | "Server Errors (5xx)";
  longDescription: string;
  suggestion: string;
  icon: React.ComponentType<any>;
}

const ERRORS: Record<string, ErrorDetail> = {
  "400": {
    code: "400",
    title: "Bad Request",
    description: "Invalid request from client",
    category: "Client Errors (4xx)",
    longDescription: "The server could not understand the request due to malformed syntax. Please verify your query parameters, headers, or request body data.",
    suggestion: "Check your input formatting or request configuration and try again.",
    icon: AlertCircle,
  },
  "401": {
    code: "401",
    title: "Unauthorized",
    description: "Authentication required",
    category: "Client Errors (4xx)",
    longDescription: "The requested resource requires user authentication. Access is denied because valid credentials are not provided.",
    suggestion: "Please log in to your account or provide a valid auth token to gain access.",
    icon: Lock,
  },
  "402": {
    code: "402",
    title: "Payment Required",
    description: "Reserved for payment systems",
    category: "Client Errors (4xx)",
    longDescription: "This code is reserved for future use or indicates that a payment is required to proceed with this request.",
    suggestion: "Complete the required subscription or checkout flow to unlock access.",
    icon: CreditCard,
  },
  "403": {
    code: "403",
    title: "Forbidden",
    description: "Access denied",
    category: "Client Errors (4xx)",
    longDescription: "You do not have the required permissions or roles to view this resource. The request was valid, but the server is refusing action.",
    suggestion: "If you believe this is an error, please contact the site administrator to check your role.",
    icon: ShieldAlert,
  },
  "404": {
    code: "404",
    title: "Not Found",
    description: "Resource does not exist",
    category: "Client Errors (4xx)",
    longDescription: "The page or file you are trying to reach could not be found. It may have been renamed, removed, or never existed.",
    suggestion: "Double-check the spelling of the URL, or use the navigation link below to return home.",
    icon: Compass,
  },
  "405": {
    code: "405",
    title: "Method Not Allowed",
    description: "HTTP method not supported",
    category: "Client Errors (4xx)",
    longDescription: "The HTTP method used for the request (such as GET, POST, PUT, DELETE) is not permitted on this resource.",
    suggestion: "Verify that the API route or page is being accessed using the correct HTTP method.",
    icon: Slash,
  },
  "408": {
    code: "408",
    title: "Request Timeout",
    description: "Client took too long",
    category: "Client Errors (4xx)",
    longDescription: "The client did not produce a request within the time limit that the server was prepared to wait.",
    suggestion: "Check your network speed and stability, then try reloading the page.",
    icon: Clock,
  },
  "409": {
    code: "409",
    title: "Conflict",
    description: "Request conflicts with current state",
    category: "Client Errors (4xx)",
    longDescription: "The request could not be completed because it conflicts with the current state of the resource (e.g. concurrent edits).",
    suggestion: "Refresh your dashboard to synchronize data and try submitting your request again.",
    icon: RefreshCw,
  },
  "410": {
    code: "410",
    title: "Gone",
    description: "Resource permanently removed",
    category: "Client Errors (4xx)",
    longDescription: "The requested resource is no longer available at this address, and no forwarding address is configured.",
    suggestion: "This resource has been permanently deleted. Please look for alternative resources.",
    icon: Trash2,
  },
  "413": {
    code: "413",
    title: "Payload Too Large",
    description: "Request body too large",
    category: "Client Errors (4xx)",
    longDescription: "The request body or uploaded file size exceeds the strict limits defined on the server.",
    suggestion: "Compress your files or limit the size of your upload payload before trying again.",
    icon: FileX,
  },
  "414": {
    code: "414",
    title: "URI Too Long",
    description: "URL too long",
    category: "Client Errors (4xx)",
    longDescription: "The URL requested by your browser is longer than the server is willing to interpret or process.",
    suggestion: "Reduce the size of search parameters or nested query variables in the URL query string.",
    icon: Link2,
  },
  "415": {
    code: "415",
    title: "Unsupported Media Type",
    description: "File/content type not supported",
    category: "Client Errors (4xx)",
    longDescription: "The media format of the request payload or file is not supported or allowed by the server.",
    suggestion: "Convert your file or data body to a supported format (e.g. PNG, JPEG, PDF, or TXT).",
    icon: FileWarning,
  },
  "418": {
    code: "418",
    title: "I'm a Teapot",
    description: "Joke status code",
    category: "Client Errors (4xx)",
    longDescription: "The HTTP 418 client error response code indicates that the server refuses to brew coffee because it is, permanently, a teapot.",
    suggestion: "Please try brewing tea instead, or use a certified coffee machine.",
    icon: Coffee,
  },
  "429": {
    code: "429",
    title: "Too Many Requests",
    description: "Rate limit exceeded",
    category: "Client Errors (4xx)",
    longDescription: "You have sent too many requests in a given amount of time. Rate limiting protections have been triggered.",
    suggestion: "Please wait a few minutes before reloading or continuing your actions.",
    icon: Flame,
  },
  "500": {
    code: "500",
    title: "Internal Server Error",
    description: "Generic server error",
    category: "Server Errors (5xx)",
    longDescription: "The server encountered an unexpected condition or runtime crash that prevented it from fulfilling the request.",
    suggestion: "This is a server-side problem. Please try again later, or contact our support team.",
    icon: Server,
  },
  "501": {
    code: "501",
    title: "Not Implemented",
    description: "Feature not implemented",
    category: "Server Errors (5xx)",
    longDescription: "The server does not support the functionality required to fulfill your request.",
    suggestion: "This action is currently unsupported. Verify if you are accessing a preview feature.",
    icon: Construction,
  },
  "502": {
    code: "502",
    title: "Bad Gateway",
    description: "Invalid response from upstream server",
    category: "Server Errors (5xx)",
    longDescription: "The proxy server received an invalid or corrupt response from the upstream application server.",
    suggestion: "A backend service may be temporarily down. Wait a few moments and refresh.",
    icon: Network,
  },
  "503": {
    code: "503",
    title: "Service Unavailable",
    description: "Server temporarily unavailable",
    category: "Server Errors (5xx)",
    longDescription: "The server is temporarily unable to handle requests, either due to overloading or scheduled maintenance.",
    suggestion: "We are currently optimizing services. Please check back in a few minutes.",
    icon: Activity,
  },
  "504": {
    code: "504",
    title: "Gateway Timeout",
    description: "Upstream server timed out",
    category: "Server Errors (5xx)",
    longDescription: "The gateway or proxy server timed out while waiting for a response from the upstream application node.",
    suggestion: "The server is taking too long to respond. Try again in a moment.",
    icon: Hourglass,
  },
  "505": {
    code: "505",
    title: "HTTP Version Not Supported",
    description: "Unsupported HTTP version",
    category: "Server Errors (5xx)",
    longDescription: "The server does not support the HTTP protocol version that was specified in the request.",
    suggestion: "Upgrade your client browser or adjust your request headers to a compatible HTTP version.",
    icon: FileCode,
  },
};

function ErrorPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const code = searchParams.get("code");

  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState<"all" | "4xx" | "5xx">("all");

  // If a specific code is requested and exists in our dictionary
  if (code && ERRORS[code]) {
    const error = ERRORS[code];
    const IconComponent = error.icon;

    return (
      <div className="min-h-[85vh] bg-parchment text-black flex items-center justify-center p-4 antialiased">
        <div className="max-w-2xl w-full bg-white border border-hairline rounded-apple-lg p-8 md:p-12 shadow-sm text-center space-y-8 animate-fade-in">
          
          {/* Back link */}
          <div className="text-left">
            <button
              onClick={() => router.push("/error")}
              className="text-xs font-semibold text-primary hover:text-primary-focus flex items-center cursor-pointer transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5 mr-1" /> Back to Error Library
            </button>
          </div>

          {/* Hero Icon & Code */}
          <div className="space-y-3 flex flex-col items-center">
            <div className="w-16 h-16 bg-neutral-50 rounded-full border border-hairline flex items-center justify-center text-black">
              <IconComponent className="w-8 h-8 text-black" />
            </div>
            <h1 className="text-7xl md:text-8xl font-semibold tracking-tighter text-black">
              {error.code}
            </h1>
            <span className="px-3 py-1 bg-surface-pearl text-xs font-semibold rounded-apple-pill border border-divider-soft text-ink-muted-80">
              {error.category}
            </span>
          </div>

          {/* Message info */}
          <div className="space-y-3 max-w-lg mx-auto">
            <h2 className="text-2xl font-bold tracking-tight text-black">
              {error.title}
            </h2>
            <p className="text-sm font-semibold text-neutral-500 uppercase tracking-wider">
              {error.description}
            </p>
            <p className="text-sm text-black leading-relaxed mt-2 pt-2 border-t border-divider-soft">
              {error.longDescription}
            </p>
          </div>

          {/* Solution box */}
          <div className="bg-neutral-50 border border-divider-soft rounded-apple-md p-4 text-xs max-w-lg mx-auto text-left space-y-1">
            <span className="font-semibold text-black uppercase tracking-wider text-[10px]">Suggested Fix</span>
            <p className="text-black leading-relaxed">{error.suggestion}</p>
          </div>

          {/* Actions */}
          <div className="flex flex-col sm:flex-row justify-center items-center gap-3 pt-4 border-t border-divider-soft">
            <Link
              href="/fileaccess"
              className="w-full sm:w-auto bg-black hover:bg-neutral-800 border border-black text-white hover:text-white rounded-apple-pill py-2.5 px-6 text-sm font-semibold transition-all active:scale-[0.98] text-center"
            >
              Back to Dashboard
            </Link>
            <button
              onClick={() => router.push("/error")}
              className="w-full sm:w-auto bg-white hover:bg-neutral-50 border border-hairline text-black rounded-apple-pill py-2.5 px-6 text-sm font-semibold transition-all active:scale-[0.98] text-center cursor-pointer"
            >
              Browse All Errors
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Filter errors list
  const filteredErrors = Object.values(ERRORS).filter((error) => {
    const matchesSearch = 
      error.code.includes(searchQuery) ||
      error.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      error.description.toLowerCase().includes(searchQuery.toLowerCase());
    
    if (activeTab === "4xx") {
      return matchesSearch && error.code.startsWith("4");
    }
    if (activeTab === "5xx") {
      return matchesSearch && error.code.startsWith("5");
    }
    return matchesSearch;
  });

  return (
    <div className="min-h-screen bg-parchment text-black py-12 px-4 antialiased">
      <div className="max-w-5xl mx-auto space-y-8">
        
        {/* Page Header */}
        <div className="space-y-3">
          <span className="text-xs font-semibold text-primary uppercase tracking-wider">whoiscekki.cz Status Library</span>
          <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-black">
            HTTP Status & Error Codes
          </h1>
          <p className="text-sm text-neutral-500 max-w-xl leading-relaxed">
            Click on any error card below to see what its custom layout and user error messages look like. 
            All pages are optimized for the clean, high-contrast gallery design.
          </p>
        </div>

        {/* Filter controls */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pt-4 border-t border-hairline">
          
          {/* Tabs */}
          <div className="flex bg-neutral-200/50 p-1 rounded-apple-md w-fit">
            <button
              onClick={() => setActiveTab("all")}
              className={`px-4 py-1.5 text-xs font-semibold rounded-apple-sm transition-all cursor-pointer ${
                activeTab === "all" ? "bg-white text-black shadow-xs" : "text-neutral-500 hover:text-black"
              }`}
            >
              All Statuses
            </button>
            <button
              onClick={() => setActiveTab("4xx")}
              className={`px-4 py-1.5 text-xs font-semibold rounded-apple-sm transition-all cursor-pointer ${
                activeTab === "4xx" ? "bg-white text-black shadow-xs" : "text-neutral-500 hover:text-black"
              }`}
            >
              Client (4xx)
            </button>
            <button
              onClick={() => setActiveTab("5xx")}
              className={`px-4 py-1.5 text-xs font-semibold rounded-apple-sm transition-all cursor-pointer ${
                activeTab === "5xx" ? "bg-white text-black shadow-xs" : "text-neutral-500 hover:text-black"
              }`}
            >
              Server (5xx)
            </button>
          </div>

          {/* Search box */}
          <div className="relative max-w-md w-full">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search code or description..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-white border border-hairline rounded-apple-pill pl-9 pr-4 py-2 text-sm text-black focus:outline-none focus:border-black transition-all"
            />
          </div>
        </div>

        {/* Cards Grid */}
        {filteredErrors.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredErrors.map((error) => {
              const Icon = error.icon;
              return (
                <div
                  key={error.code}
                  onClick={() => router.push(`/error?code=${error.code}`)}
                  className="bg-white border border-hairline hover:border-neutral-400 rounded-apple-lg p-6 flex flex-col justify-between space-y-4 hover:shadow-xs transition-all active:scale-[0.99] cursor-pointer group"
                >
                  <div className="space-y-3">
                    {/* Header */}
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <div className="p-1.5 bg-neutral-50 border border-divider-soft rounded-apple-sm text-black">
                          <Icon className="w-4.5 h-4.5 text-black" />
                        </div>
                        <span className="text-xl font-bold tracking-tight text-black">
                          {error.code}
                        </span>
                      </div>
                      <span className={`px-2 py-0.5 text-[9px] font-semibold tracking-wider rounded-apple-pill uppercase border ${
                        error.code.startsWith("4") 
                          ? "bg-blue-50/50 text-primary border-blue-100" 
                          : "bg-red-50/50 text-red-600 border-red-100"
                      }`}>
                        {error.code.startsWith("4") ? "Client" : "Server"}
                      </span>
                    </div>

                    {/* Title */}
                    <div>
                      <h3 className="text-base font-bold tracking-tight text-black group-hover:text-primary transition-colors">
                        {error.title}
                      </h3>
                      <p className="text-xs text-neutral-500 mt-0.5 font-medium">
                        {error.description}
                      </p>
                    </div>
                  </div>

                  {/* Footer Action */}
                  <div className="pt-3 border-t border-divider-soft flex items-center justify-between text-xs">
                    <span className="text-neutral-500 font-mono text-[10px]">
                      whoiscekki.cz status
                    </span>
                    <span className="font-semibold text-primary group-hover:text-primary-focus flex items-center">
                      Preview Page <ChevronRight className="w-3.5 h-3.5 ml-0.5 transition-transform group-hover:translate-x-0.5" />
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="bg-white border border-hairline rounded-apple-lg p-12 text-center space-y-3">
            <AlertCircle className="w-10 h-10 text-neutral-300 mx-auto" />
            <h3 className="text-lg font-bold text-black">No Status Codes Found</h3>
            <p className="text-xs text-neutral-500 max-w-sm mx-auto leading-relaxed">
              No HTTP status matches your search query &quot;{searchQuery}&quot;. Please check the code or spelling.
            </p>
            <button
              onClick={() => { setSearchQuery(""); setActiveTab("all"); }}
              className="bg-black hover:bg-neutral-800 text-white rounded-apple-pill py-1.5 px-4 text-xs font-semibold transition-all cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        )}

      </div>
    </div>
  );
}

export default function ErrorPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-parchment text-black flex flex-col items-center justify-center p-4">
          <p className="text-xs font-bold uppercase tracking-widest animate-pulse">Loading Status Library...</p>
        </div>
      }
    >
      <ErrorPageContent />
    </Suspense>
  );
}
