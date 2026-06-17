"use client";

import React, { useState, useTransition } from "react";
import { completeOAuthRegistration } from "@/lib/actions/auth";
import { signIn } from "next-auth/react";
import { User } from "lucide-react";

export default function SetupUsernamePage() {
  const [username, setUsername] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanUsername = username.trim().replace(/^@/, "");

    if (!cleanUsername) {
      setError("Please enter a username.");
      return;
    }

    if (cleanUsername.length < 3) {
      setError("Username must be at least 3 characters.");
      return;
    }

    if (!/^[a-zA-Z0-9_\.]+$/.test(cleanUsername)) {
      setError("Username can only contain letters, numbers, underscores, and periods.");
      return;
    }

    startTransition(async () => {
      try {
        const res = await completeOAuthRegistration(cleanUsername);
        if (res.error) {
          setError(res.error);
        } else if (res.success && res.email && res.bypassToken) {
          // Log in user automatically via NextAuth credentials provider bypass
          const loginRes = await signIn("credentials", {
            email: res.email,
            password: res.bypassToken,
            loginType: "oauth-bypass",
            callbackUrl: "/account/manage",
            redirect: true,
          }) as any;
          if (loginRes?.error) {
            setError("Failed to sign in automatically. Please navigate to login screen.");
          }
        }
      } catch (err) {
        setError("An unexpected error occurred during username setup.");
      }
    });
  };

  return (
    <div className="flex flex-col text-black bg-white select-none">
      <h2 className="text-xl font-semibold mb-2 text-black text-center tracking-tight">
        Complete registration
      </h2>
      <p className="text-xs text-neutral-500 text-center mb-6 max-w-xs mx-auto leading-relaxed">
        Choose a unique username to personalize your profile and chat workspace handle.
      </p>

      {error && (
        <div className="mb-6 p-4 border border-red-200 bg-red-50 text-xs font-semibold text-red-950 rounded-apple-sm">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-black mb-1.5">
            Choose Username
          </label>
          <div className="relative flex items-center">
            <span className="absolute left-3.5 text-neutral-400 font-mono text-xs select-none">
              @
            </span>
            <input
              type="text"
              name="username"
              autoComplete="username"
              value={username}
              onChange={(e) => {
                const val = e.target.value.replace(/^@/, "").trim();
                setUsername(val);
              }}
              disabled={isPending}
              className="w-full bg-white border border-neutral-200 rounded-apple-sm pl-8 pr-4 py-2.5 text-xs text-black focus:outline-none focus:border-black disabled:opacity-50"
              placeholder="username"
              required
            />
          </div>
          <span className="text-[10px] text-neutral-500 mt-1 block">
            Letters, numbers, underscores, periods. 3-32 characters.
          </span>
        </div>

        <button
          type="submit"
          disabled={isPending}
          className="w-full bg-black text-white hover:bg-white hover:text-black border border-black transition-colors rounded-apple-pill py-2.5 px-6 text-xs font-semibold cursor-pointer disabled:opacity-50 mt-4 inline-flex items-center justify-center gap-1.5"
        >
          <User className="w-4 h-4" />
          <span>{isPending ? "Creating Account..." : "Continue to Platform"}</span>
        </button>
      </form>
    </div>
  );
}
