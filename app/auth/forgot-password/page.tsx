"use client";

import React, { useState, useTransition } from "react";
import Link from "next/link";
import { forgotPassword } from "@/lib/actions/auth";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!email) {
      setError("Email address is required.");
      return;
    }

    startTransition(async () => {
      try {
        const res = await forgotPassword({ email });
        if (res.error) {
          setError(res.error);
        } else if (res.success) {
          setSuccess(res.success);
          setEmail("");
        }
      } catch (err) {
        console.error(err);
        setError("An unexpected error occurred. Please try again.");
      }
    });
  };

  return (
    <div className="flex flex-col text-black bg-white">
      <h2 className="text-xl font-semibold mb-2 text-black text-center tracking-tight">
        Reset Password
      </h2>
      <p className="text-xs text-neutral-500 mb-6 text-center leading-relaxed">
        Enter your email address and we will send you a secure link to reset your password.
      </p>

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
            Email Address
          </label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={isPending}
            className="w-full bg-white border border-neutral-200 rounded-apple-sm px-4 py-2.5 text-xs text-black focus:outline-none focus:border-black disabled:opacity-50"
            placeholder="name@domain.com"
            required
          />
        </div>

        <button
          type="submit"
          disabled={isPending}
          className="w-full bg-black text-white hover:bg-white hover:text-black border border-black transition-colors rounded-apple-pill py-2.5 px-6 text-xs font-semibold cursor-pointer disabled:opacity-50 mt-4 inline-flex items-center justify-center"
        >
          {isPending ? "Sending reset link..." : "Send Reset Link"}
        </button>
      </form>

      <div className="mt-8 text-center text-xs font-bold uppercase tracking-wider text-black">
        Remember your password?{" "}
        <Link
          href="/auth/login"
          className="text-black hover:underline"
        >
          Sign In
        </Link>
      </div>
    </div>
  );
}
