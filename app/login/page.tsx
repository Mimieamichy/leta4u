"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, ArrowRight, Eye, EyeOff, Lock } from "lucide-react";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { sanitizeRelativeRedirect } from "@/lib/url-safety";

const PASSWORD_REGEX = /^.{8,}$/;

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const safeNext = sanitizeRelativeRedirect(
    searchParams.get("next"),
    "/journal"
  );
  const configured = isSupabaseConfigured();

  const [isSignUp, setIsSignUp] = useState(
    () => searchParams.get("mode") === "signup"
  );
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(
    searchParams.get("error") === "auth_callback_failed"
      ? "Authentication could not be completed. Please try again."
      : ""
  );
  const [notice, setNotice] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setNotice("");

    if (!email.trim() || !password.trim()) {
      setError("Please enter your email and password.");
      return;
    }

    if (!PASSWORD_REGEX.test(password)) {
      setError("Password must be 8 or more characters.");
      return;
    }

    if (isSignUp && !displayName.trim()) {
      setError("Please enter your name to create an account.");
      return;
    }

    if (!configured) {
      router.push(safeNext);
      return;
    }

    setLoading(true);
    try {
      if (isSignUp) {
        const res = await fetch("/api/auth/signup", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "same-origin",
          body: JSON.stringify({
            displayName: displayName.trim(),
            email: email.trim(),
            password,
            next: safeNext,
          }),
        });
        const data = (await res.json()) as {
          ok?: boolean;
          hasSession?: boolean;
          error?: string;
        };
        if (!res.ok) {
          setError(
            data.error ??
              "Unable to complete sign up. Please check your details and try again."
          );
        } else if (data.hasSession) {
          await createSupabaseBrowserClient().auth.getSession();
          router.refresh();
          router.push(safeNext);
        } else {
          setNotice("Check your email to confirm your new leta4u account.");
        }
      } else {
        const res = await fetch("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "same-origin",
          body: JSON.stringify({
            email: email.trim(),
            password,
          }),
        });
        const data = (await res.json()) as { ok?: boolean; error?: string };
        if (!res.ok) {
          setError(data.error ?? "Invalid email or password.");
        } else {
          await createSupabaseBrowserClient().auth.getSession();
          router.refresh();
          router.push(safeNext);
        }
      }
    } catch {
      setError("Authentication failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-dvh bg-[#2E2B1A] text-[#F0E5DB] flex flex-col items-center justify-center p-5">
      <div className="liquid-glass w-full max-w-md rounded-3xl border border-white/20 bg-[#474329]/60 backdrop-blur-2xl p-7 sm:p-9 shadow-2xl">
        <div className="flex items-center justify-between">
          <Link href="/" className="font-serif italic text-3xl text-[#F0E5DB]">
            leta4u
          </Link>
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/10">
            <Lock className="h-4 w-4" aria-hidden="true" />
          </span>
        </div>

        <h1 className="mt-5 font-serif text-3xl text-[#F0E5DB]">
          {isSignUp ? "Create your space" : "Sign in to your journals"}
        </h1>

        {/* On / Off Switch between Sign In and Sign Up */}
        <div className="mt-5 flex items-center justify-between gap-3 rounded-2xl bg-white/10 border border-white/15 px-4 py-3">
          <span
            className={`text-xs sm:text-sm font-medium ${
              !isSignUp ? "text-[#F0E5DB]" : "text-[#F0E5DB]/60"
            }`}
          >
            Sign In
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={isSignUp}
            aria-label="Switch between Sign In and Sign Up"
            onClick={() => {
              setIsSignUp((prev) => !prev);
              setError("");
              setNotice("");
            }}
            className={`relative inline-flex h-8 w-16 shrink-0 items-center rounded-full border border-white/25 transition-colors ${
              isSignUp ? "bg-[#F0E5DB]/30" : "bg-[#2E2B1A]/60"
            }`}
          >
            <span
              className={`inline-block h-6 w-6 transform rounded-full bg-[#F0E5DB] shadow-md transition-transform duration-200 ${
                isSignUp ? "translate-x-9" : "translate-x-1"
              }`}
            />
          </button>
          <span
            className={`text-xs sm:text-sm font-medium ${
              isSignUp ? "text-[#F0E5DB]" : "text-[#F0E5DB]/60"
            }`}
          >
            Sign Up
          </span>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {isSignUp ? (
            <div>
              <label
                htmlFor="login-name"
                className="block text-xs font-medium text-[#F0E5DB]/80"
              >
                Your name
              </label>
              <input
                id="login-name"
                type="text"
                autoComplete="name"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Maya"
                className="mt-1.5 w-full min-h-[46px] rounded-xl border border-white/20 bg-white/10 px-4 text-base text-[#F0E5DB] placeholder:text-[#F0E5DB]/45 focus:border-[#F0E5DB]/60 focus:outline-none"
              />
            </div>
          ) : null}

          <div>
            <label
              htmlFor="login-email"
              className="block text-xs font-medium text-[#F0E5DB]/80"
            >
              Email address
            </label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="mt-1.5 w-full min-h-[46px] rounded-xl border border-white/20 bg-white/10 px-4 text-base text-[#F0E5DB] placeholder:text-[#F0E5DB]/45 focus:border-[#F0E5DB]/60 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="login-password"
              className="block text-xs font-medium text-[#F0E5DB]/80"
            >
              Password
            </label>
            <div className="relative mt-1.5">
              <input
                id="login-password"
                type={showPassword ? "text" : "password"}
                autoComplete={isSignUp ? "new-password" : "current-password"}
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full min-h-[46px] rounded-xl border border-white/20 bg-white/10 pl-4 pr-12 text-base text-[#F0E5DB] placeholder:text-[#F0E5DB]/45 focus:border-[#F0E5DB]/60 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
                className="absolute right-1 top-1/2 -translate-y-1/2 inline-flex h-10 w-10 items-center justify-center rounded-lg text-[#F0E5DB]/75 hover:text-[#F0E5DB]"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
            {isSignUp ? (
              <p className="mt-1 text-[11px] text-[#F0E5DB]/65">
                Must be 8 or more characters.
              </p>
            ) : null}
          </div>

          {error ? (
            <p role="alert" className="text-xs text-red-200">
              {error}
            </p>
          ) : null}

          {notice ? (
            <p role="status" className="text-xs text-emerald-200">
              {notice}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={loading}
            className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-full bg-[#FC75B4] text-[#2E2B1A] text-sm font-semibold hover:bg-[#f55fa5] disabled:opacity-50 transition-colors"
          >
            <span>
              {loading
                ? "Opening..."
                : isSignUp
                  ? "Create Account"
                  : "Sign In"}
            </span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-white/10">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs text-[#F0E5DB]/70 hover:text-[#F0E5DB]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to landing page</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-dvh bg-[#2E2B1A] flex items-center justify-center p-5" />
      }
    >
      <LoginContent />
    </Suspense>
  );
}
