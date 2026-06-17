"use client";

import React, { useState, useTransition } from "react";
import Link from "next/link";
import { registerUser } from "@/lib/actions/auth";
import { signIn } from "next-auth/react";
import ComingSoonModal from "@/components/ComingSoonModal";

export default function RegisterPage() {
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [isCheckboxDisabled, setIsCheckboxDisabled] = useState(true);
  const [isPending, startTransition] = useTransition();
  const [isComingSoonOpen, setIsComingSoonOpen] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    // Clean up username of any leading/trailing spaces or @ characters
    const cleanUsername = username.trim().replace(/^@/, "");

    if (!cleanUsername || !email || !password || !confirmPassword) {
      setError("Please fill in all fields.");
      return;
    }

    if (!privacyAccepted) {
      setError("You must accept the Privacy Policy and Terms of Service to register.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }

    startTransition(async () => {
      try {
        const res = await registerUser({
          username: cleanUsername,
          email,
          password,
          privacyPolicyAccepted: privacyAccepted,
        });
        if (res.error) {
          setError(res.error);
        } else if (res.success) {
          setSuccess(res.success);
          setUsername("");
          setEmail("");
          setPassword("");
          setConfirmPassword("");
          setPrivacyAccepted(false);
        }
      } catch (err) {
        setError("An unexpected error occurred. Please try again.");
      }
    });
  };

  const handleOAuthSignIn = (provider: "google" | "github") => {
    setError(null);
    setSuccess(null);
    if (provider === "google") {
      setIsComingSoonOpen(true);
      return;
    }
    signIn(provider, { callbackUrl: "/account/manage" });
  };

  return (
    <div className="flex flex-col text-black bg-white">
      <h2 className="text-xl font-semibold mb-6 text-black text-center tracking-tight">
        Create your account
      </h2>

      {error && (
        <div className="mb-6 p-4 border border-neutral-200 text-xs font-semibold text-black rounded-apple-sm">
          {error}
        </div>
      )}

      {success && (
        <div className="mb-6 p-4 border border-neutral-200 text-xs font-semibold text-black rounded-apple-sm">
          {success}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-black mb-1.5">
            Username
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
                // Strip @ prefix if typed or pasted, and clean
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

        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-black mb-1.5">
            Email Address
          </label>
          <input
            type="email"
            name="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={isPending}
            className="w-full bg-white border border-neutral-200 rounded-apple-sm px-4 py-2.5 text-xs text-black focus:outline-none focus:border-black disabled:opacity-50"
            placeholder="name@domain.com"
            required
          />
        </div>

        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-black mb-1.5">
            Password
          </label>
          <input
            type="password"
            name="password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={isPending}
            className="w-full bg-white border border-neutral-200 rounded-apple-sm px-4 py-2.5 text-xs text-black focus:outline-none focus:border-black disabled:opacity-50"
            placeholder="••••••••"
            required
          />
        </div>

        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-black mb-1.5">
            Confirm Password
          </label>
          <input
            type="password"
            name="confirmPassword"
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            disabled={isPending}
            className="w-full bg-white border border-neutral-200 rounded-apple-sm px-4 py-2.5 text-xs text-black focus:outline-none focus:border-black disabled:opacity-50"
            placeholder="••••••••"
            required
          />
        </div>

        <div className="space-y-2">
          <label className="flex items-start gap-2.5 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={privacyAccepted}
              disabled={isCheckboxDisabled}
              onChange={(e) => setPrivacyAccepted(e.target.checked)}
              className="mt-0.5 w-4 h-4 rounded border-neutral-200 accent-black text-black cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            />
            <span className="text-[11px] text-neutral-600 leading-normal">
              I agree to the{" "}
              <Link
                href="/privacy"
                target="_blank"
                onClick={() => setIsCheckboxDisabled(false)}
                className="underline text-black font-semibold hover:text-neutral-600"
              >
                Privacy Policy
              </Link>{" "}
              and{" "}
              <Link
                href="/terms"
                target="_blank"
                onClick={() => setIsCheckboxDisabled(false)}
                className="underline text-black font-semibold hover:text-neutral-600"
              >
                Terms of Service
              </Link>
              .
            </span>
          </label>
          {isCheckboxDisabled && (
            <span className="text-[10px] text-neutral-400 block font-normal">
              Please click the Privacy Policy or Terms links to read them and enable the checkbox.
            </span>
          )}
        </div>

        <button
          type="submit"
          disabled={isPending}
          className="w-full bg-black text-white hover:bg-white hover:text-black border border-black transition-colors rounded-apple-pill py-2.5 px-6 text-xs font-semibold cursor-pointer disabled:opacity-50 mt-4 inline-flex items-center justify-center"
        >
          {isPending ? "Creating account..." : "Register"}
        </button>

        <div className="relative my-5 flex items-center justify-center">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-neutral-200"></div>
          </div>
          <span className="relative px-3 bg-white text-[10px] font-bold uppercase tracking-wider text-neutral-400 select-none">
            or continue with
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => handleOAuthSignIn("google")}
            className="flex items-center justify-center gap-2 bg-white text-black hover:bg-neutral-50 border border-neutral-200 hover:border-black transition-colors rounded-apple-pill py-2.5 px-4 text-xs font-semibold cursor-pointer disabled:opacity-50"
            disabled={isPending}
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none">
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" fill="#FBBC05"/>
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" fill="#EA4335"/>
            </svg>
            <span>Google</span>
          </button>
          <button
            type="button"
            onClick={() => handleOAuthSignIn("github")}
            className="flex items-center justify-center gap-2 bg-white text-black hover:bg-neutral-50 border border-neutral-200 hover:border-black transition-colors rounded-apple-pill py-2.5 px-4 text-xs font-semibold cursor-pointer disabled:opacity-50"
            disabled={isPending}
          >
            <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
              <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12"/>
            </svg>
            <span>GitHub</span>
          </button>
        </div>
      </form>

      <div className="mt-8 text-center text-xs font-bold uppercase tracking-wider text-black">
        Already have an account?{" "}
        <Link
          href="/auth/login"
          className="text-black hover:underline"
        >
          Sign In
        </Link>
      </div>
      <ComingSoonModal
        isOpen={isComingSoonOpen}
        onClose={() => setIsComingSoonOpen(false)}
        featureName="Google Sign-In"
        message="Google Sign-In is coming soon. This feature is currently under development."
      />
    </div>
  );
}
