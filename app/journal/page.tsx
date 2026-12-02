"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Plus, Trash2, X } from "lucide-react";
import { AppShell } from "@/components/shell/AppShell";
import { JournalCard } from "@/components/journal/JournalCard";
import { JournalGridSkeleton } from "@/components/ui/Skeleton";
import { useDemo } from "@/components/DemoProvider";
import { Journal } from "@/lib/types";

export default function MyJournalsPage() {
  const {
    currentUser,
    isLoading,
    getOwnedJournals,
    getJournalMemoryCount,
    getJournalDays,
    deleteJournal,
  } = useDemo();
  const [journalToDelete, setJournalToDelete] = useState<Journal | null>(null);

  const ownedJournals = getOwnedJournals();

  useEffect(() => {
    if (!journalToDelete) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setJournalToDelete(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [journalToDelete]);

  const handleConfirmDelete = () => {
    if (!journalToDelete) return;
    deleteJournal(journalToDelete.id);
    setJournalToDelete(null);
  };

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
      {isLoading ? (
        <JournalGridSkeleton />
      ) : ownedJournals.length === 0 ? (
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
              onDelete={setJournalToDelete}
            />
          ))}
        </div>
      )}

      {journalToDelete ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-journal-title"
          onClick={() => setJournalToDelete(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2E2B1A]/70 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-3xl border border-[#474329]/15 bg-[#F0E5DB] text-[#474329] p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-red-600/15 text-red-700">
                  <Trash2 className="h-5 w-5" aria-hidden="true" />
                </span>
                <h2
                  id="delete-journal-title"
                  className="font-serif text-2xl text-[#474329]"
                >
                  Delete journal?
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setJournalToDelete(null)}
                aria-label="Close delete confirmation"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[#6E694C] hover:bg-[#474329]/8 hover:text-[#474329]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <p className="mt-3 text-sm text-[#595438] leading-relaxed">
              Are you sure you want to delete{" "}
              <span className="font-semibold text-[#474329]">
                {journalToDelete.title}
              </span>
              ? All days, notes, photos, and voice notes inside will be
              permanently removed.
            </p>

            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setJournalToDelete(null)}
                className="min-h-[44px] rounded-full border border-[#474329]/20 bg-white px-5 text-sm font-medium text-[#474329] hover:bg-[#E6D9CC] transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="min-h-[44px] rounded-full bg-red-700 px-5 text-sm font-semibold text-white hover:bg-red-800 transition-colors"
              >
                Delete Journal
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </AppShell>
  );
}
