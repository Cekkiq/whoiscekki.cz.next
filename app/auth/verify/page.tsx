"use client";

import React, { useEffect, useState, useTransition, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  verifyEmailToken,
  checkPasswordResetToken,
  resetPasswordWithToken,
} from "@/lib/actions/auth";

function VerifyPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const token = searchParams.get("token");
  const type = searchParams.get("type");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isResetFormValid, setIsResetFormValid] = useState(false);

  // Password reset form state
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    if (!token || !type) {
      setError("Missing token or verification type.");
      setLoading(false);
      return;
    }

    if (type === "EMAIL_VERIFICATION") {
      // Auto-verify email tokens
      const verifyEmail = async () => {
        try {
          const res = await verifyEmailToken(token);
          if (res.error) {
            setError(res.error);
          } else {
            router.push("/auth/login?success=EmailVerified");
          }
        } catch (err) {
          console.error(err);
          setError("An unexpected error occurred during verification.");
        } finally {
          setLoading(false);
        }
      };
      verifyEmail();
    } else if (type === "PASSWORD_RESET") {
      // Validate password reset token
      const checkToken = async () => {
        try {
          const res = await checkPasswordResetToken(token);
          if (res.isValid) {
            setIsResetFormValid(true);
          } else {
            setError("Invalid or expired password reset link.");
          }
        } catch (err) {
          console.error(err);
          setError("Failed to validate reset token.");
        } finally {
          setLoading(false);
        }
      };
      checkToken();
    } else {
      setError("Invalid verification type.");
      setLoading(false);
    }
  }, [token, type, router]);

  const handlePasswordResetSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!password || !confirmPassword) {
      setError("Please fill in all fields.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    startTransition(async () => {
      try {
        const res = await resetPasswordWithToken({
          token: token!,
          password,
        });

        if (res.error) {
          setError(res.error);
        } else if (res.success) {
          router.push("/auth/login?success=PasswordResetSuccess");
        }
      } catch (err) {
        console.error(err);
        setError("An unexpected error occurred. Please try again.");
      }
    });
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-6 bg-white text-black">
        <p className="text-xs font-bold uppercase tracking-widest animate-pulse">Verifying token...</p>
      </div>
    );
  }

  // Render Password Reset Form if token is valid
  if (type === "PASSWORD_RESET" && isResetFormValid) {
    return (
      <div className="flex flex-col text-black bg-white">
        <h2 className="text-xl font-semibold mb-2 text-black text-center tracking-tight">
          Choose a new password
        </h2>
        <p className="text-xs text-neutral-500 mb-6 text-center leading-relaxed">
          Please enter and confirm your new secure password below.
        </p>

        {error && (
          <div className="mb-6 p-4 border border-neutral-200 text-xs font-semibold text-black rounded-apple-sm">
            {error}
          </div>
        )}

        <form onSubmit={handlePasswordResetSubmit} className="space-y-4">
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-black mb-1.5">
              New Password
            </label>
            <input
              type="password"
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
              Confirm New Password
            </label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              disabled={isPending}
              className="w-full bg-white border border-neutral-200 rounded-apple-sm px-4 py-2.5 text-xs text-black focus:outline-none focus:border-black disabled:opacity-50"
              placeholder="••••••••"
              required
            />
          </div>

          <button
            type="submit"
            disabled={isPending}
            className="w-full bg-black text-white hover:bg-white hover:text-black border border-black transition-colors rounded-apple-pill py-2.5 px-6 text-xs font-semibold cursor-pointer disabled:opacity-50 mt-4 inline-flex items-center justify-center"
          >
            {isPending ? "Updating password..." : "Reset Password"}
          </button>
        </form>
      </div>
    );
  }

  // Error view (or generic fallback)
  return (
    <div className="flex flex-col text-center text-black bg-white">
      <h2 className="text-xl font-semibold mb-4 text-black uppercase tracking-wider">Verification Failed</h2>
      <div className="mb-8 p-4 border border-neutral-200 text-xs font-semibold text-black rounded-apple-sm">
        {error || "An unknown verification error occurred."}
      </div>
      <Link
        href="/auth/login"
        className="w-full bg-black text-white hover:bg-white hover:text-black border border-black transition-colors rounded-apple-pill py-2.5 px-6 text-xs font-semibold cursor-pointer text-center block"
      >
        Back to Login
      </Link>
    </div>
  );
}

export default function VerifyPage() {
  return (
    <Suspense
      fallback={
        <div className="flex flex-col items-center justify-center py-6 bg-white text-black">
          <p className="text-xs font-bold uppercase tracking-widest animate-pulse">Loading verification...</p>
        </div>
      }
    >
      <VerifyPageContent />
    </Suspense>
  );
}
