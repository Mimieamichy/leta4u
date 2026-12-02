"use client";

import React from "react";
import { Users } from "lucide-react";
import { AppShell } from "@/components/shell/AppShell";
import { JournalCard } from "@/components/journal/JournalCard";
import { JournalGridSkeleton } from "@/components/ui/Skeleton";
import { useDemo } from "@/components/DemoProvider";

export default function SharedWithMePage() {
  const {
    currentUser,
    isLoading,
    getSharedWithMeJournals,
    getJournalMemoryCount,
    getJournalDays,
    getUserById,
    getUserRole,
  } = useDemo();

  const sharedJournals = getSharedWithMeJournals();

  return (
    <AppShell
      title="Shared With Me"
      subtitle={`Journals another member has intentionally shared with ${currentUser.displayName}. Private journals are never included here.`}
    >
      {isLoading ? (
        <JournalGridSkeleton />
      ) : sharedJournals.length === 0 ? (
        <div className="rounded-2xl border border-[#474329]/10 bg-white p-8 text-center">
          <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#474329]/8 text-[#474329]">
            <Users className="h-5 w-5" aria-hidden="true" />
          </span>
          <p className="mt-4 font-serif text-2xl text-[#474329]">
            Nothing shared with you yet
          </p>
          <p className="mt-2 text-sm text-[#6E694C] max-w-md mx-auto">
            When your best friend invites you to a specific journal, it will
            appear here with your permission level.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {sharedJournals.map((journal) => {
            const owner = getUserById(journal.ownerId);
            const role = getUserRole(journal.id);
            return (
              <JournalCard
                key={journal.id}
                journal={journal}
                memoryCount={getJournalMemoryCount(journal.id)}
                dayCount={getJournalDays(journal.id).length}
                ownerName={owner.displayName}
                role={role}
              />
            );
          })}
        </div>
      )}
    </AppShell>
  );
}
