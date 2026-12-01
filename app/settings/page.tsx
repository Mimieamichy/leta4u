"use client";

import React, { useEffect, useState } from "react";
import { Eye, EyeOff, Lock, User } from "lucide-react";
import { AppShell } from "@/components/shell/AppShell";
import { useAuth } from "@/components/AuthProvider";
import { useDemo } from "@/components/DemoProvider";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

const PASSWORD_REGEX = /^.{8,}$/;

export default function SettingsPage() {
  const { user: authUser, isSupabaseAuth } = useAuth();
  const { currentUser, updateDisplayName } = useDemo();
  const canEditAccount = isSupabaseAuth && Boolean(authUser);

  // Name state
  const [displayName, setDisplayName] = useState(currentUser.displayName);
  const [nameDirty, setNameDirty] = useState(false);
  const [savingName, setSavingName] = useState(false);
  const [nameError, setNameError] = useState("");
  const [nameSuccess, setNameSuccess] = useState("");

  // Password state
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState("");
  const [passwordSuccess, setPasswordSuccess] = useState("");

  useEffect(() => {
    if (!nameDirty) {
      setDisplayName(currentUser.displayName);
    }
  }, [currentUser.displayName, nameDirty]);

  const handleNameSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setNameError("");
    setNameSuccess("");

    const trimmed = displayName.trim();
    if (!trimmed) {
      setNameError("Please enter your name.");
      return;
    }

    if (!canEditAccount) {
      setNameError("Sign in with an account to update your name.");
      return;
    }

    setSavingName(true);
    try {
      const result = await updateDisplayName(trimmed);
      if (!result.ok) {
        setNameError(result.error ?? "Could not update name.");
        return;
      }
      setDisplayName(trimmed);
      setNameDirty(false);
      setNameSuccess("Name updated.");
    } catch (err) {
      setNameError(
        err instanceof Error ? err.message : "Could not update name."
      );
    } finally {
      setSavingName(false);
    }
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError("");
    setPasswordSuccess("");

    if (!canEditAccount) {
      setPasswordError("Sign in with an account to update your password.");
      return;
    }

    if (!PASSWORD_REGEX.test(newPassword)) {
      setPasswordError("Password must be 8 or more characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError("Passwords do not match.");
      return;
    }

    setSavingPassword(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });
      if (error) {
        setPasswordError(error.message);
        return;
      }
      setNewPassword("");
      setConfirmPassword("");
      setPasswordSuccess("Password updated.");
    } catch (err) {
      setPasswordError(
        err instanceof Error ? err.message : "Could not update password."
      );
    } finally {
      setSavingPassword(false);
    }
  };

  const nameUnchanged = displayName.trim() === currentUser.displayName.trim();

  return (
    <AppShell
      title="Settings"
      subtitle="Update your name and password."
    >
      <div className="space-y-6 max-w-2xl">
        {!canEditAccount ? (
          <div className="rounded-2xl border border-[#474329]/15 bg-[#E6D9CC]/60 px-5 py-4 text-sm text-[#595438]">
            Sign in with an account to edit your name or password.
          </div>
        ) : null}

        {/* Edit Name */}
        <section className="rounded-2xl border border-[#474329]/10 bg-white p-6">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#474329]/8 text-[#474329]">
              <User className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-serif text-2xl text-[#474329]">Name</h2>
              <p className="text-xs text-[#6E694C]">
                Shown on your journals, entries, and shared spaces.
              </p>
            </div>
          </div>

          <form onSubmit={handleNameSubmit} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="settings-display-name"
                className="block text-xs font-medium text-[#595438]"
              >
                Display name
              </label>
              <input
                id="settings-display-name"
                type="text"
                value={displayName}
                onChange={(e) => {
                  setDisplayName(e.target.value);
                  setNameDirty(true);
                  setNameError("");
                  setNameSuccess("");
                }}
                disabled={!canEditAccount || savingName}
                placeholder="Your name"
                maxLength={80}
                className="mt-1.5 w-full min-h-[44px] rounded-xl border border-[#474329]/20 bg-[#F0E5DB]/50 px-3.5 text-sm text-[#474329] placeholder:text-[#6E694C]/60 focus:border-[#474329] focus:outline-none disabled:opacity-60"
              />
            </div>

            {nameError ? (
              <p role="alert" className="text-xs font-medium text-red-700">
                {nameError}
              </p>
            ) : null}

            {nameSuccess ? (
              <p role="status" className="text-xs font-medium text-[#474329]">
                {nameSuccess}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={!canEditAccount || savingName || nameUnchanged || !displayName.trim()}
              className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-[#474329] px-6 text-sm font-semibold text-[#F0E5DB] hover:bg-[#3a3621] transition-colors disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#474329]"
            >
              {savingName ? "Saving..." : "Save Name"}
            </button>
          </form>
        </section>

        {/* Edit Password */}
        <section className="rounded-2xl border border-[#474329]/10 bg-white p-6">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#474329]/8 text-[#474329]">
              <Lock className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-serif text-2xl text-[#474329]">Password</h2>
              <p className="text-xs text-[#6E694C]">
                Must be at least 8 characters.
              </p>
            </div>
          </div>

          <form onSubmit={handlePasswordSubmit} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="settings-new-password"
                className="block text-xs font-medium text-[#595438]"
              >
                New password
              </label>
              <div className="relative mt-1.5">
                <input
                  id="settings-new-password"
                  type={showNewPassword ? "text" : "password"}
                  value={newPassword}
                  onChange={(e) => {
                    setNewPassword(e.target.value);
                    setPasswordError("");
                    setPasswordSuccess("");
                  }}
                  disabled={!canEditAccount || savingPassword}
                  placeholder="At least 8 characters"
                  autoComplete="new-password"
                  className="w-full min-h-[44px] rounded-xl border border-[#474329]/20 bg-[#F0E5DB]/50 pl-3.5 pr-11 text-sm text-[#474329] placeholder:text-[#6E694C]/60 focus:border-[#474329] focus:outline-none disabled:opacity-60"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword((v) => !v)}
                  disabled={!canEditAccount}
                  aria-label={
                    showNewPassword ? "Hide new password" : "Show new password"
                  }
                  className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#595438] hover:text-[#474329] disabled:opacity-50"
                >
                  {showNewPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="settings-confirm-password"
                className="block text-xs font-medium text-[#595438]"
              >
                Confirm new password
              </label>
              <div className="relative mt-1.5">
                <input
                  id="settings-confirm-password"
                  type={showConfirmPassword ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    setPasswordError("");
                    setPasswordSuccess("");
                  }}
                  disabled={!canEditAccount || savingPassword}
                  placeholder="Repeat new password"
                  autoComplete="new-password"
                  className="w-full min-h-[44px] rounded-xl border border-[#474329]/20 bg-[#F0E5DB]/50 pl-3.5 pr-11 text-sm text-[#474329] placeholder:text-[#6E694C]/60 focus:border-[#474329] focus:outline-none disabled:opacity-60"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((v) => !v)}
                  disabled={!canEditAccount}
                  aria-label={
                    showConfirmPassword
                      ? "Hide confirm password"
                      : "Show confirm password"
                  }
                  className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#595438] hover:text-[#474329] disabled:opacity-50"
                >
                  {showConfirmPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            {passwordError ? (
              <p role="alert" className="text-xs font-medium text-red-700">
                {passwordError}
              </p>
            ) : null}

            {passwordSuccess ? (
              <p role="status" className="text-xs font-medium text-[#474329]">
                {passwordSuccess}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={
                !canEditAccount ||
                savingPassword ||
                !newPassword ||
                !confirmPassword
              }
              className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-[#FC75B4] px-6 text-sm font-semibold text-[#2E2B1A] hover:bg-[#f55fa5] transition-colors disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#474329]"
            >
              {savingPassword ? "Updating..." : "Update Password"}
            </button>
          </form>
        </section>
      </div>
    </AppShell>
  );
}
