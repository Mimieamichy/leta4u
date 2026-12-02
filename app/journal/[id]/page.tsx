"use client";

import React, { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Disc3,
  Eye,
  FileText,
  Images,
  Lock,
  Pencil,
  Plus,
  Search,
  Share2,
  Users,
  X,
} from "lucide-react";
import { AppShell } from "@/components/shell/AppShell";
import { JournalTimelineSkeleton } from "@/components/ui/Skeleton";
import { useDemo } from "@/components/DemoProvider";

function JournalTimelineContent() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const journalId = params?.id ?? "";
  const {
    state,
    isLoading,
    getUserRole,
    canContribute,
    getJournalDays,
    getJournalMembers,
    getUserById,
    createDay,
    updateJournal,
  } = useDemo();

  const [query, setQuery] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [editJournalOpen, setEditJournalOpen] = useState(false);
  const [editTitle, setEditTitle] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [savingJournal, setSavingJournal] = useState(false);

  const journal = state.journals.find((j) => j.id === journalId);
  const role = getUserRole(journalId);
  const days = useMemo(
    () => getJournalDays(journalId),
    [getJournalDays, journalId]
  );

  const filteredDays = useMemo(() => {
    const q = query.trim().toLowerCase();
    return days.filter((day) => {
      if (dateFilter && day.date !== dateFilter) return false;
      if (!q) return true;
      if (
        day.title.toLowerCase().includes(q) ||
        day.summary.toLowerCase().includes(q) ||
        `day ${String(day.dayNumber).padStart(2, "0")}`.includes(q)
      ) {
        return true;
      }
      const dayEntries = state.entries.filter((e) => e.dayId === day.id);
      return dayEntries.some(
        (e) =>
          e.title.toLowerCase().includes(q) || e.body.toLowerCase().includes(q)
      );
    });
  }, [days, dateFilter, query, state.entries]);

  if (isLoading) {
    return (
      <AppShell title="Loading journal...">
        <JournalTimelineSkeleton />
      </AppShell>
    );
  }

  if (!journal || !role) {
    return (
      <AppShell
        title="Journal Unavailable"
        subtitle="You do not have permission to view this journal in the current demo profile."
      >
        <div className="rounded-2xl border border-[#474329]/10 bg-white p-8 text-center max-w-lg">
          <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#474329]/8 text-[#474329]">
            <Lock className="h-5 w-5" aria-hidden="true" />
          </span>
          <p className="mt-4 font-serif text-2xl text-[#474329]">
            Private or not found
          </p>
          <p className="mt-2 text-sm text-[#6E694C]">
            Private journals are accessible only to their owner, and sharing one
            journal never grants access to another.
          </p>
          <Link
            href="/journal"
            className="mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#474329] px-5 text-sm font-medium text-[#F0E5DB] hover:bg-[#383520]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to My Journals</span>
          </Link>
        </div>
      </AppShell>
    );
  }

  const owner = getUserById(journal.ownerId);
  const members = getJournalMembers(journal.id);
  const writable = canContribute(journal.id);
  const nextDayNumber =
    days.reduce((max, d) => Math.max(max, d.dayNumber), 0) + 1;

  const handleCreateNewDay = async () => {
    const created = await createDay({
      journalId: journal.id,
      date: new Date().toISOString().slice(0, 10),
      title: `Day ${String(nextDayNumber).padStart(2, "0")}`,
      summary: "",
    });
    if (created) {
      router.push(`/journal/${journal.id}/day/${created.id}`);
    }
  };

  const openEditJournal = () => {
    setEditTitle(journal.title);
    setEditDescription(journal.description);
    setEditJournalOpen(true);
  };

  const handleSaveJournal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTitle.trim() || savingJournal) return;
    setSavingJournal(true);
    const ok = await updateJournal(journal.id, {
      title: editTitle,
      description: editDescription,
    });
    setSavingJournal(false);
    if (ok) {
      setEditJournalOpen(false);
    }
  };

  return (
    <AppShell
      title={journal.title}
      subtitle={`${journal.description} · Owned by ${owner.displayName}`}
      action={
        <div className="flex flex-wrap items-center gap-2">
          {role === "owner" ? (
            <button
              type="button"
              onClick={openEditJournal}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#474329]/20 bg-white px-4 text-sm font-medium text-[#474329] hover:bg-[#E6D9CC] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#474329]"
            >
              <Pencil className="h-4 w-4" aria-hidden="true" />
              <span>Edit</span>
            </button>
          ) : null}

          <Link
            href={`/journal/${journal.id}/share`}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#FC75B4] bg-[#FC75B4]/20 px-4 text-sm font-semibold text-[#474329] hover:bg-[#FC75B4]/35 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#474329]"
          >
            <Share2 className="h-4 w-4" aria-hidden="true" />
            <span>Share Journal</span>
            {members.length > 1 ? (
              <span className="rounded-full bg-[#FC75B4] px-2 py-0.5 text-xs font-semibold text-[#2E2B1A]">
                {members.length}
              </span>
            ) : null}
          </Link>

          {writable ? (
            <button
              type="button"
              onClick={handleCreateNewDay}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#FC75B4] px-5 text-sm font-semibold text-[#2E2B1A] hover:bg-[#f55fa5] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#474329]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>New Day</span>
            </button>
          ) : null}
        </div>
      }
    >
      {/* Top meta bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <Link
          href={role === "owner" ? "/journal" : "/shared"}
          className="inline-flex min-h-[44px] items-center gap-2 text-sm text-[#595438] hover:text-[#474329]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to {role === "owner" ? "My Journals" : "Shared With Me"}</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full bg-[#FC75B4] px-3.5 text-xs font-semibold text-[#2E2B1A]">
            {journal.privacy === "private" ? (
              <>
                <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Private</span>
              </>
            ) : (
              <>
                <Users className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Shared ({members.length})</span>
              </>
            )}
          </span>

          {role !== "owner" ? (
            <span className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full bg-[#FC75B4]/25 border border-[#FC75B4] px-3 text-xs font-semibold text-[#474329] capitalize">
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{role === "viewer" ? "Viewer · Read-only" : role}</span>
            </span>
          ) : null}
        </div>
      </div>

      {/* Search & Date Filter */}
      <div className="mb-6 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6E694C]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search days or memories..."
            aria-label="Search days or memories"
            className="w-full min-h-[44px] rounded-xl border border-[#474329]/15 bg-white pl-10 pr-4 text-base text-[#474329] placeholder:text-[#8C8668] focus:border-[#474329] focus:outline-none"
          />
        </div>

        <div className="relative flex items-center gap-2">
          <div className="relative flex-1 sm:flex-initial">
            <Calendar
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6E694C]"
              aria-hidden="true"
            />
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              aria-label="Filter by date"
              className="w-full min-h-[44px] rounded-xl border border-[#474329]/15 bg-white pl-10 pr-3 text-base text-[#474329] focus:border-[#474329] focus:outline-none"
            />
          </div>
          {dateFilter || query ? (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setDateFilter("");
              }}
              className="min-h-[44px] rounded-xl border border-[#474329]/15 bg-white px-3.5 text-xs font-medium text-[#595438] hover:bg-[#E6D9CC]"
            >
              Clear
            </button>
          ) : null}
        </div>
      </div>

      {/* Chronological Day Timeline */}
      {filteredDays.length === 0 ? (
        <div className="rounded-2xl border border-[#474329]/10 bg-white p-8 text-center">
          <p className="font-serif text-2xl text-[#474329]">
            No matching days found
          </p>
          <p className="mt-2 text-sm text-[#6E694C]">
            {days.length === 0
              ? "Create Day 01 to begin documenting memories in this journal."
              : "Try clearing your search or date filter."}
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {filteredDays.map((day) => {
            const dayEntries = state.entries.filter((e) => e.dayId === day.id);
            const noteCount = dayEntries.filter((e) => e.type === "note").length;
            const photoCount = dayEntries.reduce(
              (sum, e) =>
                sum + e.attachments.filter((a) => a.kind === "photo").length,
              0
            );
            const voiceCount = dayEntries.reduce(
              (sum, e) =>
                sum + e.attachments.filter((a) => a.kind === "voice").length,
              0
            );
            const contributorNames = Array.from(
              new Set(
                dayEntries.map((e) => getUserById(e.authorId).displayName)
              )
            );
            const previewPhotos = dayEntries
              .flatMap((e) => e.attachments)
              .filter((a) => a.kind === "photo")
              .slice(0, 2);

            return (
              <article
                key={day.id}
                className="rounded-2xl border border-[#474329]/10 bg-white p-5 sm:p-6 shadow-sm hover:border-[#474329]/25 transition-colors"
              >
                <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-2 border-b border-[#474329]/10 pb-3.5">
                  <div>
                    <span className="text-xs font-medium uppercase tracking-wider text-[#6E694C]">
                      {day.date}
                    </span>
                    <h2 className="mt-0.5 font-serif text-2xl sm:text-3xl text-[#474329]">
                      Day {String(day.dayNumber).padStart(2, "0")}
                    </h2>
                  </div>

                  <Link
                    href={`/journal/${journal.id}/day/${day.id}`}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[#FC75B4] px-4 text-sm font-semibold text-[#2E2B1A] hover:bg-[#f55fa5] transition-colors self-start sm:self-auto"
                  >
                    <span>Open Day</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>

                {day.summary ? (
                  <p className="mt-3 text-sm leading-relaxed text-[#595438]">
                    {day.summary}
                  </p>
                ) : null}

                {previewPhotos.length > 0 ? (
                  <div className="mt-4 grid grid-cols-2 gap-3">
                    {previewPhotos.map((photo) => (
                      <Link
                        key={photo.id}
                        href={`/journal/${journal.id}/day/${day.id}`}
                        className="overflow-hidden rounded-xl border border-[#474329]/10 bg-[#474329]"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={photo.url}
                          alt={photo.caption ?? day.title}
                          className="aspect-[16/10] w-full object-cover hover:scale-[1.02] transition-transform duration-300"
                        />
                      </Link>
                    ))}
                  </div>
                ) : null}

                <div className="mt-4 pt-3 border-t border-[#474329]/8 flex flex-wrap items-center justify-between gap-3 text-xs text-[#6E694C]">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="inline-flex items-center gap-1">
                      <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                      {noteCount} {noteCount === 1 ? "note" : "notes"}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Images className="h-3.5 w-3.5" aria-hidden="true" />
                      {photoCount} {photoCount === 1 ? "photo" : "photos"}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Disc3 className="h-3.5 w-3.5" aria-hidden="true" />
                      {voiceCount} {voiceCount === 1 ? "voice" : "voices"}
                    </span>
                  </div>

                  {contributorNames.length > 0 ? (
                    <span>By {contributorNames.join(" & ")}</span>
                  ) : (
                    <span>Empty day — open to add memories</span>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {editJournalOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-journal-title"
          onClick={() => setEditJournalOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2E2B1A]/70 backdrop-blur-sm"
        >
          <form
            onSubmit={handleSaveJournal}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl border border-[#474329]/15 bg-[#F0E5DB] text-[#474329] p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between gap-3">
              <h2
                id="edit-journal-title"
                className="font-serif text-2xl text-[#474329]"
              >
                Edit Journal
              </h2>
              <button
                type="button"
                onClick={() => setEditJournalOpen(false)}
                aria-label="Close edit journal dialog"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[#6E694C] hover:bg-[#474329]/8 hover:text-[#474329]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div>
              <label
                htmlFor="edit-journal-name"
                className="block text-xs font-medium text-[#595438]"
              >
                Title
              </label>
              <input
                id="edit-journal-name"
                type="text"
                required
                maxLength={100}
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                className="mt-1.5 w-full min-h-[44px] rounded-xl border border-[#474329]/20 bg-white px-3.5 text-sm text-[#474329] focus:border-[#474329] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="edit-journal-desc"
                className="block text-xs font-medium text-[#595438]"
              >
                Description
              </label>
              <textarea
                id="edit-journal-desc"
                rows={3}
                maxLength={300}
                value={editDescription}
                onChange={(e) => setEditDescription(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[#474329]/20 bg-white p-3.5 text-sm text-[#474329] focus:border-[#474329] focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setEditJournalOpen(false)}
                className="min-h-[44px] rounded-full border border-[#474329]/20 bg-white px-5 text-sm font-medium text-[#474329] hover:bg-[#E6D9CC]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!editTitle.trim() || savingJournal}
                className="min-h-[44px] rounded-full bg-[#FC75B4] px-5 text-sm font-semibold text-[#2E2B1A] hover:bg-[#f55fa5] disabled:opacity-50"
              >
                {savingJournal ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </AppShell>
  );
}

export default function JournalDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-dvh bg-[#F0E5DB] p-8">
          <div className="mx-auto max-w-5xl h-40 rounded-2xl bg-[#E6D9CC] animate-pulse" />
        </div>
      }
    >
      <JournalTimelineContent />
    </Suspense>
  );
}
