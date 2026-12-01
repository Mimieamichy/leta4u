"use client";

import React from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import { AppShell } from "@/components/shell/AppShell";
import { JournalCard } from "@/components/journal/JournalCard";
import { useDemo } from "@/components/DemoProvider";

export default function MyJournalsPage() {
  const {
    currentUser,
    getOwnedJournals,
    getJournalMemoryCount,
    getJournalDays,
  } = useDemo();

  const ownedJournals = getOwnedJournals();

  return (
    <AppShell
      title="My Journals"
      subtitle={`Your personal and shared memory books as ${currentUser.displayName}. Private journals stay visible only to you.`}
      action={
        <Link
          href="/journal/new"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#FC75B4] px-5 text-sm font-semibold text-[#2E2B1A] shadow-sm hover:bg-[#f55fa5] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#474329]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>New Journal</span>
        </Link>
      }
    >
      {ownedJournals.length === 0 ? (
        <div className="rounded-2xl border border-[#474329]/15 bg-white p-8 text-center">
          <p className="font-serif text-2xl text-[#474329]">
            No journals here yet
          </p>
          <p className="mt-2 text-sm text-[#6E694C]">
            Create a private or shared journal to begin preserving your days.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {ownedJournals.map((journal) => (
            <JournalCard
              key={journal.id}
              journal={journal}
              memoryCount={getJournalMemoryCount(journal.id)}
              dayCount={getJournalDays(journal.id).length}
              role="owner"
            />
          ))}
        </div>
      )}
    </AppShell>
  );
}
