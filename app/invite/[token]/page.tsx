"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowRight, BookOpen, Lock } from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { useDemo } from "@/components/DemoProvider";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

function InviteAcceptContent() {
  const params = useParams<{ token: string }>();
  const router = useRouter();
  const token = params?.token ?? "";
  const { user, loading: authLoading, isSupabaseAuth } = useAuth();
  const { acceptDemoInvitationByToken, refreshData } = useDemo();

  const [accepting, setAccepting] = useState(false);
  const [error, setError] = useState("");

  const handleAccept = async () => {
    if (!token || accepting) return;
    setAccepting(true);
    setError("");

    if (isSupabaseAuth) {
      try {
        const supabase = createSupabaseBrowserClient();
        const { data: journalId, error: rpcError } = await supabase.rpc(
          "accept_journal_invitation",
          { raw_token: token }
        );
        if (rpcError || !journalId) {
          setError(
            rpcError?.message ??
              "This invitation link is invalid, expired, or issued for another email."
          );
          setAccepting(false);
          return;
        }
        await refreshData();
        router.push(`/journal/${journalId}`);
        return;
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Could not accept invitation."
        );
        setAccepting(false);
        return;
      }
    }

    const res = acceptDemoInvitationByToken(token);
    if (!res.ok || !res.journalId) {
      setError(res.error ?? "This invitation link is invalid or expired.");
      setAccepting(false);
      return;
    }
    router.push(`/journal/${res.journalId}`);
  };

  const nextParam = encodeURIComponent(`/invite/${token}`);

  return (
    <div className="min-h-dvh bg-[#2E2B1A] text-[#F0E5DB] flex items-center justify-center p-5">
      <div className="liquid-glass w-full max-w-md rounded-3xl border border-white/20 bg-[#474329]/75 backdrop-blur-2xl p-7 sm:p-9 shadow-2xl text-center">
        <p className="font-serif italic text-3xl text-[#F0E5DB]">leta4u</p>

        <span className="mx-auto mt-5 inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#FC75B4]/25 text-[#FC75B4]">
          <BookOpen className="h-6 w-6" aria-hidden="true" />
        </span>

        <h1 className="mt-4 font-serif text-3xl text-[#F0E5DB]">
          You&apos;re invited to view a journal
        </h1>
        <p className="mt-2 text-sm text-[#F0E5DB]/80 leading-relaxed">
          Accepting gives you <strong className="text-[#FC75B4]">Viewer</strong>{" "}
          access to this shared journal only.
        </p>

        {authLoading ? (
          <p className="mt-6 text-xs text-[#F0E5DB]/70">
            Checking your session...
          </p>
        ) : isSupabaseAuth && !user ? (
          <div className="mt-7 space-y-3">
            <p className="text-xs text-[#F0E5DB]/75">
              Sign up if you&apos;re new to leta4u, or sign in if you already
              have an account.
            </p>
            <Link
              href={`/login?mode=signup&next=${nextParam}`}
              className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-full bg-[#FC75B4] text-[#2E2B1A] text-sm font-semibold hover:bg-[#f55fa5] transition-colors"
            >
              <span>Sign Up to View Journal</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href={`/login?mode=login&next=${nextParam}`}
              className="w-full min-h-[46px] inline-flex items-center justify-center rounded-full border border-[#FC75B4] bg-[#FC75B4]/15 text-[#F0E5DB] text-sm font-semibold hover:bg-[#FC75B4]/30 transition-colors"
            >
              Sign In to View Journal
            </Link>
          </div>
        ) : (
          <div className="mt-7 space-y-4">
            {user?.email ? (
              <p className="text-xs text-[#F0E5DB]/75">
                Signed in as <strong>{user.email}</strong>
              </p>
            ) : null}

            <button
              type="button"
              onClick={() => void handleAccept()}
              disabled={accepting}
              className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-full bg-[#FC75B4] text-[#2E2B1A] text-sm font-semibold hover:bg-[#f55fa5] disabled:opacity-50 transition-colors"
            >
              <span>
                {accepting ? "Opening Journal..." : "Accept & Open Journal"}
              </span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}

        {error ? (
          <div className="mt-4 rounded-xl bg-red-950/60 border border-red-400/30 p-3 text-xs text-red-200 flex items-center gap-2 text-left">
            <Lock className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        ) : null}
      </div>
    </div>
  );
}

export default function InviteAcceptPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-dvh bg-[#2E2B1A] flex items-center justify-center p-5" />
      }
    >
      <InviteAcceptContent />
    </Suspense>
  );
}
