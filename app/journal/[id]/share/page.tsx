"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Check,
  Copy,
  Link2,
  Lock,
  Trash2,
  Users,
} from "lucide-react";
import { AppShell } from "@/components/shell/AppShell";
import { useDemo } from "@/components/DemoProvider";
import { useAuth } from "@/components/AuthProvider";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  generateInviteToken,
  getInviteExpiryIso,
  sha256Hex,
} from "@/lib/invite-token";
import { JournalRole } from "@/lib/types";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function JournalShareContent() {
  const params = useParams<{ id: string }>();
  const journalId = params?.id ?? "";
  const { user: authUser, isSupabaseAuth } = useAuth();
  const {
    state,
    getUserRole,
    getJournalMembers,
    getJournalInvitations,
    inviteToJournal,
    acceptDemoInvitation,
    cancelInvitation,
    removeMember,
  } = useDemo();

  const [email, setEmail] = useState("");
  const inviteRole: Exclude<JournalRole, "owner"> = "viewer";
  const [generatedLink, setGeneratedLink] = useState("");
  const [generating, setGenerating] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const journal = state.journals.find((j) => j.id === journalId);
  const role = getUserRole(journalId);

  if (!journal || !role) {
    return (
      <AppShell
        title="Sharing Unavailable"
        subtitle="You do not have access to this journal."
      >
        <div className="rounded-2xl border border-[#474329]/10 bg-white p-8 text-center max-w-lg">
          <Lock className="mx-auto h-6 w-6 text-[#474329]" aria-hidden="true" />
          <p className="mt-3 font-serif text-2xl text-[#474329]">
            Private or not found
          </p>
          <Link
            href="/journal"
            className="mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#FC75B4] px-5 text-sm font-semibold text-[#2E2B1A]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to My Journals</span>
          </Link>
        </div>
      </AppShell>
    );
  }

  const members = getJournalMembers(journal.id);
  const pendingInvitations = getJournalInvitations(journal.id);
  const isOwner = role === "owner";

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 2500);
    } catch {
      // Clipboard API unavailable
    }
  };

  const handleGenerateLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (generating) return;

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes("@")) {
      setFeedback({
        type: "error",
        text: "Please enter your friend's email address.",
      });
      return;
    }

    setGenerating(true);
    setFeedback(null);
    const rawToken = generateInviteToken();
    const link = `${window.location.origin}/invite/${rawToken}`;

    if (isSupabaseAuth && authUser) {
      if (!UUID_REGEX.test(journal.id)) {
        setFeedback({
          type: "error",
          text: "This is a local preview journal. Create a new journal while signed in to share it via Supabase.",
        });
        setGenerating(false);
        return;
      }
      try {
        const tokenHash = await sha256Hex(rawToken);
        const expiresAt = getInviteExpiryIso(7);
        const supabase = createSupabaseBrowserClient();
        const { error: dbError } = await supabase
          .from("journal_invitations")
          .insert({
            journal_id: journal.id,
            email: cleanEmail,
            invited_by: authUser.id,
            role: inviteRole,
            token_hash: tokenHash,
            expires_at: expiresAt,
          });

        if (dbError) {
          setFeedback({ type: "error", text: dbError.message });
          setGenerating(false);
          return;
        }
      } catch (err) {
        setFeedback({
          type: "error",
          text:
            err instanceof Error
              ? err.message
              : "Could not create share link.",
        });
        setGenerating(false);
        return;
      }
    } else {
      const res = inviteToJournal(journal.id, cleanEmail, inviteRole, rawToken);
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: res.error ?? "Could not create invite.",
        });
        setGenerating(false);
        return;
      }
    }

    setEmail("");
    setGeneratedLink(link);
    setGenerating(false);
    setFeedback({
      type: "success",
      text: "Share link generated! Send it to your friend — they can Sign Up or Sign In to view this journal.",
    });
  };

  return (
    <AppShell
      title={`Share "${journal.title}"`}
      subtitle="Generate a private link for this journal. If your friend doesn't have an account, they'll sign up first; if they do, they'll sign in and view."
    >
      <div className="mb-6">
        <Link
          href={`/journal/${journal.id}`}
          className="inline-flex min-h-[44px] items-center gap-2 text-sm text-[#595438] hover:text-[#474329]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to {journal.title}</span>
        </Link>
      </div>

      <div className="max-w-2xl space-y-6">
        {/* Generate Share Link Form (Owner Only) */}
        {isOwner ? (
          <form
            onSubmit={handleGenerateLink}
            className="rounded-2xl border border-[#474329]/10 bg-white p-6 space-y-5"
          >
            <div className="flex items-center gap-3">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#FC75B4]/25 text-[#474329]">
                <Link2 className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-serif text-2xl text-[#474329]">
                  Generate a share link
                </h2>
                <p className="text-xs text-[#6E694C]">
                  Only the person with this email can accept and view this
                  journal.
                </p>
              </div>
            </div>

            <div>
              <label
                htmlFor="invite-email"
                className="block text-sm font-medium text-[#474329]"
              >
                Friend&apos;s email address
              </label>
              <input
                id="invite-email"
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (feedback) setFeedback(null);
                }}
                placeholder="friend@example.com"
                className="mt-1.5 w-full min-h-[44px] rounded-xl border border-[#474329]/15 bg-[#F0E5DB] px-4 text-base text-[#474329] placeholder:text-[#8C8668] focus:border-[#474329] focus:outline-none"
              />
            </div>

            {feedback ? (
              <p
                role={feedback.type === "error" ? "alert" : "status"}
                className={`text-xs font-medium ${
                  feedback.type === "error" ? "text-red-700" : "text-[#474329]"
                }`}
              >
                {feedback.text}
              </p>
            ) : null}

            {generatedLink ? (
              <div className="rounded-xl border border-[#FC75B4] bg-[#F0E5DB] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <code className="text-xs text-[#474329] break-all flex-1">
                  {generatedLink}
                </code>
                <button
                  type="button"
                  onClick={() => void copyText("generated", generatedLink)}
                  className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 rounded-full bg-[#FC75B4] px-4 text-xs font-semibold text-[#2E2B1A] hover:bg-[#f55fa5]"
                >
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {copiedKey === "generated" ? "Copied!" : "Copy Link"}
                  </span>
                </button>
              </div>
            ) : null}

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={generating}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#FC75B4] px-6 text-sm font-semibold text-[#2E2B1A] hover:bg-[#f55fa5] disabled:opacity-50 transition-colors"
              >
                <Link2 className="h-4 w-4" aria-hidden="true" />
                <span>
                  {generating ? "Generating..." : "Generate Share Link"}
                </span>
              </button>
            </div>
          </form>
        ) : (
          <div className="rounded-2xl border border-[#474329]/10 bg-white p-5 text-sm text-[#595438]">
            Only the journal owner can generate share links or manage viewers.
          </div>
        )}

        {/* Pending Invitations */}
        {isOwner && pendingInvitations.length > 0 ? (
          <section className="rounded-2xl border border-[#474329]/10 bg-white p-6">
            <h2 className="font-serif text-2xl text-[#474329]">
              Pending Invitations
            </h2>
            <div className="mt-4 space-y-3">
              {pendingInvitations.map((inv) => {
                const inviteUrl = `${
                  typeof window !== "undefined" ? window.location.origin : ""
                }/invite/${inv.token ?? inv.id}`;
                return (
                  <div
                    key={inv.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-[#474329]/10 bg-[#F0E5DB] p-4"
                  >
                    <div>
                      <p className="text-sm font-medium text-[#474329]">
                        {inv.email}
                      </p>
                      <p className="text-xs text-[#6E694C] capitalize">
                        Role: {inv.role} · Pending
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => acceptDemoInvitation(inv.id)}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#FC75B4] px-3.5 text-xs font-semibold text-[#2E2B1A] hover:bg-[#f55fa5]"
                      >
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Simulate Accept</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void copyText(inv.id, inviteUrl)}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[#FC75B4] bg-[#FC75B4]/20 px-3 text-xs font-semibold text-[#474329] hover:bg-[#FC75B4]/35"
                      >
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>
                          {copiedKey === inv.id ? "Copied" : "Copy Link"}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => cancelInvitation(inv.id)}
                        aria-label={`Cancel invitation for ${inv.email}`}
                        className="inline-flex min-h-[40px] items-center justify-center rounded-full border border-red-200 bg-white px-3 text-xs font-medium text-red-700 hover:bg-red-50"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        ) : null}

        {/* Current Members */}
        <section className="rounded-2xl border border-[#474329]/10 bg-white p-6">
          <div className="flex items-center gap-2.5">
            <Users className="h-5 w-5 text-[#474329]" aria-hidden="true" />
            <h2 className="font-serif text-2xl text-[#474329]">
              Members ({members.length})
            </h2>
          </div>

          <div className="mt-4 space-y-3">
            {members.map((member) => (
              <div
                key={member.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-[#474329]/10 bg-[#F0E5DB] p-4"
              >
                <div>
                  <p className="text-sm font-medium text-[#474329]">
                    {member.displayName}
                  </p>
                  <p className="text-xs text-[#6E694C]">{member.email}</p>
                </div>

                {member.role === "owner" ? (
                  <span className="inline-flex min-h-[36px] items-center rounded-full bg-[#FC75B4] px-3.5 text-xs font-semibold text-[#2E2B1A] self-start sm:self-auto">
                    Owner
                  </span>
                ) : isOwner ? (
                  <div className="flex items-center gap-2">
                    <span className="inline-flex min-h-[36px] items-center rounded-full bg-[#FC75B4] px-3.5 text-xs font-semibold text-[#2E2B1A]">
                      Viewer
                    </span>
                    <button
                      type="button"
                      onClick={() => removeMember(member.id)}
                      aria-label={`Remove ${member.displayName} from journal`}
                      className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-red-200 bg-white text-red-700 hover:bg-red-50 transition-colors"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                ) : (
                  <span className="inline-flex min-h-[36px] items-center rounded-full bg-[#FC75B4] px-3.5 text-xs font-semibold text-[#2E2B1A] capitalize self-start sm:self-auto">
                    Viewer
                  </span>
                )}
              </div>
            ))}
          </div>
        </section>
      </div>
    </AppShell>
  );
}

export default function JournalSharePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-dvh bg-[#F0E5DB] p-8">
          <div className="mx-auto max-w-5xl h-40 rounded-2xl bg-[#E6D9CC] animate-pulse" />
        </div>
      }
    >
      <JournalShareContent />
    </Suspense>
  );
}
