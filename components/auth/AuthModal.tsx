"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Eye, EyeOff, X } from "lucide-react";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export type AuthMode = "login" | "signup";

const PASSWORD_REGEX = /^.{8,}$/;

interface AuthModalProps {
  open: boolean;
  initialMode: AuthMode;
  onClose: () => void;
}

export function AuthModal({ open, initialMode, onClose }: AuthModalProps) {
  const router = useRouter();
  const closeRef = useRef<HTMLButtonElement>(null);
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const supabaseReady = isSupabaseConfigured();

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const isSignUp = mode === "signup";

  const handleToggleMode = () => {
    setMode((prev) => (prev === "login" ? "signup" : "login"));
    setError("");
    setNotice("");
  };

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

    if (!supabaseReady) {
      setLoading(true);
      onClose();
      router.push("/journal");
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
            next: "/journal",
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
          onClose();
          router.refresh();
          router.push("/journal");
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
          onClose();
          router.refresh();
          router.push("/journal");
        }
      }
    } catch {
      setError("Authentication failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2E2B1A]/65 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="liquid-glass w-full max-w-md rounded-3xl bg-[#474329]/55 backdrop-blur-2xl border border-white/25 p-6 sm:p-8 text-[#F0E5DB] shadow-[0_24px_80px_rgba(0,0,0,0.5)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="font-serif italic text-2xl text-[#F0E5DB]">leta4u</p>
            <h2
              id="auth-modal-title"
              className="mt-1 font-serif text-3xl text-[#F0E5DB]"
            >
              {isSignUp ? "Create your space" : "Welcome back"}
            </h2>
          </div>

          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close authentication modal"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-[#F0E5DB]/85 hover:bg-white/20 hover:text-[#F0E5DB] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F0E5DB]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* On / Off Switch between Sign In and Sign Up */}
        <div className="mt-5 flex items-center justify-between gap-3 rounded-2xl bg-white/10 border border-white/15 px-4 py-3">
          <span
            className={`text-xs sm:text-sm font-medium transition-opacity ${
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
            onClick={handleToggleMode}
            className={`relative inline-flex h-8 w-16 shrink-0 items-center rounded-full border border-white/25 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F0E5DB] ${
              isSignUp ? "bg-[#FC75B4]/65" : "bg-[#2E2B1A]/60"
            }`}
          >
            <span
              className={`inline-block h-6 w-6 transform rounded-full bg-[#F0E5DB] shadow-md transition-transform duration-200 ${
                isSignUp ? "translate-x-9" : "translate-x-1"
              }`}
            />
          </button>

          <span
            className={`text-xs sm:text-sm font-medium transition-opacity ${
              isSignUp ? "text-[#F0E5DB]" : "text-[#F0E5DB]/60"
            }`}
          >
            Sign Up
          </span>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {isSignUp ? (
            <div>
              <label
                htmlFor="auth-name"
                className="block text-xs font-medium text-[#F0E5DB]/80"
              >
                Your name
              </label>
              <input
                id="auth-name"
                type="text"
                autoComplete="name"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Maya"
                className="mt-1.5 w-full min-h-[46px] rounded-xl border border-white/20 bg-white/10 px-4 text-base text-[#F0E5DB] placeholder:text-[#F0E5DB]/45 focus:border-[#F0E5DB]/60 focus:bg-white/15 focus:outline-none"
              />
            </div>
          ) : null}

          <div>
            <label
              htmlFor="auth-email"
              className="block text-xs font-medium text-[#F0E5DB]/80"
            >
              Email address
            </label>
            <input
              id="auth-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="mt-1.5 w-full min-h-[46px] rounded-xl border border-white/20 bg-white/10 px-4 text-base text-[#F0E5DB] placeholder:text-[#F0E5DB]/45 focus:border-[#F0E5DB]/60 focus:bg-white/15 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="auth-password"
              className="block text-xs font-medium text-[#F0E5DB]/80"
            >
              Password
            </label>
            <div className="relative mt-1.5">
              <input
                id="auth-password"
                type={showPassword ? "text" : "password"}
                autoComplete={isSignUp ? "new-password" : "current-password"}
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full min-h-[46px] rounded-xl border border-white/20 bg-white/10 pl-4 pr-12 text-base text-[#F0E5DB] placeholder:text-[#F0E5DB]/45 focus:border-[#F0E5DB]/60 focus:bg-white/15 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
                className="absolute right-1 top-1/2 -translate-y-1/2 inline-flex h-10 w-10 items-center justify-center rounded-lg text-[#F0E5DB]/75 hover:text-[#F0E5DB] hover:bg-white/10 transition-colors focus-visible:outline-2 focus-visible:outline-[#F0E5DB]"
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
      </div>
    </div>
  );
}
