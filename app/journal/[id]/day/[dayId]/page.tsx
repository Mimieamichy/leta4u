"use client";

import React, { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Disc3,
  Eye,
  FileText,
  Images,
  Lock,
  Pencil,
  Trash2,
  X,
} from "lucide-react";
import { AppShell } from "@/components/shell/AppShell";
import { DayPageSkeleton } from "@/components/ui/Skeleton";
import { useDemo } from "@/components/DemoProvider";
import {
  LightboxPhotoItem,
  PhotoLightbox,
} from "@/components/photos/PhotoLightbox";
import {
  InlineBlock,
  InlineDayPageEditor,
} from "@/components/journal/InlineDayPageEditor";
import {
  ClassicIpodPlayer,
  IpodTrack,
} from "@/components/voice/ClassicIpodPlayer";
import { Attachment, JournalEntry } from "@/lib/types";

const TOKEN_SPLIT_REGEX = /(\[\[(?:photo|voice):[^\]]+\]\])/g;
const TOKEN_MATCH_REGEX = /^\[\[(photo|voice):([^\]]+)\]\]$/;

function entryToInlineBlocks(entry: JournalEntry): InlineBlock[] {
  const blocks: InlineBlock[] = [];
  const usedIds = new Set<string>();
  const parts = entry.body ? entry.body.split(TOKEN_SPLIT_REGEX) : [];

  parts.forEach((part, idx) => {
    const match = TOKEN_MATCH_REGEX.exec(part);
    if (match) {
      const [, kind, attId] = match;
      const att = entry.attachments.find((a) => a.id === attId);
      if (!att) return;
      usedIds.add(att.id);
      if (kind === "photo") {
        blocks.push({
          id: `edit-blk-${att.id}`,
          kind: "photo",
          attachmentId: att.id,
          url: att.url,
          mime: att.mime,
          caption: att.caption ?? "",
        });
      } else {
        blocks.push({
          id: `edit-blk-${att.id}`,
          kind: "voice",
          attachmentId: att.id,
          url: att.url,
          mime: att.mime,
          durationSec: att.durationSec,
        });
      }
    } else if (part.trim()) {
      blocks.push({
        id: `edit-txt-${idx}`,
        kind: "text",
        text: part.trim(),
      });
    }
  });

  for (const att of entry.attachments) {
    if (usedIds.has(att.id)) continue;
    if (att.kind === "photo") {
      blocks.push({
        id: `edit-blk-${att.id}`,
        kind: "photo",
        attachmentId: att.id,
        url: att.url,
        mime: att.mime,
        caption: att.caption ?? "",
      });
    } else {
      blocks.push({
        id: `edit-blk-${att.id}`,
        kind: "voice",
        attachmentId: att.id,
        url: att.url,
        mime: att.mime,
        durationSec: att.durationSec,
      });
    }
  }

  if (blocks.length === 0 || blocks[blocks.length - 1].kind !== "text") {
    blocks.push({ id: `edit-txt-end`, kind: "text", text: "" });
  }
  return blocks;
}

function DayDetailContent() {
  const params = useParams<{ id: string; dayId: string }>();
  const journalId = params?.id ?? "";
  const dayId = params?.dayId ?? "";

  const {
    state,
    currentUser,
    isLoading,
    getUserRole,
    canContribute,
    canManageEntry,
    getJournalDays,
    getUserById,
    createUnifiedEntry,
    updateUnifiedEntry,
    deleteEntry,
  } = useDemo();

  const [composerOpen, setComposerOpen] = useState(false);
  const [editingEntryId, setEditingEntryId] = useState<string | null>(null);
  const [confirmDeleteEntryId, setConfirmDeleteEntryId] = useState<
    string | null
  >(null);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [ipodTrackId, setIpodTrackId] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState("");

  const journal = state.journals.find((j) => j.id === journalId);
  const role = getUserRole(journalId);
  const days = getJournalDays(journalId);
  const dayIndex = days.findIndex((d) => d.id === dayId);
  const day = dayIndex >= 0 ? days[dayIndex] : undefined;

  const dayEntries = useMemo(
    () =>
      state.entries
        .filter((e) => e.dayId === dayId)
        .sort(
          (a, b) =>
            new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
        ),
    [state.entries, dayId]
  );

  const dayPhotos: LightboxPhotoItem[] = useMemo(() => {
    if (!journal || !day) return [];
    const items: LightboxPhotoItem[] = [];
    for (const entry of dayEntries) {
      const author = getUserById(entry.authorId);
      for (const att of entry.attachments) {
        if (att.kind !== "photo") continue;
        items.push({
          id: att.id,
          url: att.url,
          caption: att.caption,
          title: entry.title,
          journalTitle: journal.title,
          dayNumber: day.dayNumber,
          date: day.date,
          authorName: author.displayName,
        });
      }
    }
    return items;
  }, [dayEntries, journal, day, getUserById]);

  const dayVoices: IpodTrack[] = useMemo(() => {
    if (!journal || !day) return [];
    const items: IpodTrack[] = [];
    for (const entry of dayEntries) {
      const author = getUserById(entry.authorId);
      for (const att of entry.attachments) {
        if (att.kind !== "voice") continue;
        items.push({
          id: att.id,
          title: entry.title || "Voice Note",
          authorName: author.displayName,
          journalTitle: journal.title,
          dayNumber: day.dayNumber,
          date: day.date,
          url: att.url,
          durationSec: att.durationSec,
        });
      }
    }
    return items;
  }, [dayEntries, journal, day, getUserById]);

  if (isLoading) {
    return (
      <AppShell title="Loading day...">
        <DayPageSkeleton />
      </AppShell>
    );
  }

  if (!journal || !role || !day) {
    return (
      <AppShell
        title="Day Unavailable"
        subtitle="This day is either private or does not exist in your accessible journals."
      >
        <div className="rounded-2xl border border-[#474329]/10 bg-white p-8 text-center max-w-lg">
          <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#474329]/8 text-[#474329]">
            <Lock className="h-5 w-5" aria-hidden="true" />
          </span>
          <p className="mt-4 font-serif text-2xl text-[#474329]">
            Access restricted
          </p>
          <p className="mt-2 text-sm text-[#6E694C]">
            You can only open days belonging to journals you own or were
            invited to.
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

  const writable = canContribute(journal.id);
  const olderDay = dayIndex > 0 ? days[dayIndex - 1] : null;
  const newerDay = dayIndex < days.length - 1 ? days[dayIndex + 1] : null;
  const dayLabel = `Day ${String(day.dayNumber).padStart(2, "0")}`;
  const showEditor = writable && (dayEntries.length === 0 || composerOpen);

  const announce = (msg: string) => {
    setStatusMessage(msg);
    window.setTimeout(() => setStatusMessage(""), 3500);
  };

  const renderPhotoFigure = (photo: Attachment, fallbackTitle: string) => {
    const lbIdx = dayPhotos.findIndex((p) => p.id === photo.id);
    return (
      <figure
        key={photo.id}
        className="my-4 overflow-hidden rounded-2xl border border-[#474329]/10 bg-white max-w-xl"
      >
        <button
          type="button"
          onClick={() => setLightboxIndex(lbIdx >= 0 ? lbIdx : 0)}
          aria-label={`View ${
            photo.caption ?? (fallbackTitle || "photograph")
          } in lightbox`}
          className="block w-full aspect-[4/3] overflow-hidden bg-[#474329]"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={photo.url}
            alt={photo.caption ?? (fallbackTitle || "Journal photograph")}
            className="h-full w-full object-cover hover:scale-[1.02] transition-transform duration-300"
          />
        </button>
        {photo.caption ? (
          <figcaption className="px-3.5 py-2.5 text-xs text-[#6E694C]">
            {photo.caption}
          </figcaption>
        ) : null}
      </figure>
    );
  };

  const renderVoiceBar = (voice: Attachment, fallbackTitle: string) => (
    <div
      key={voice.id}
      className="my-4 rounded-2xl bg-[#F0E5DB] border border-[#474329]/10 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 max-w-xl"
    >
      {voice.url ? (
        <audio
          controls
          preload="metadata"
          src={voice.url}
          className="w-full sm:flex-1"
          aria-label={`Play ${fallbackTitle || "voice note"}`}
        />
      ) : (
        <p className="text-xs text-[#6E694C]">Audio preview unavailable</p>
      )}
      <button
        type="button"
        onClick={() => setIpodTrackId(voice.id)}
        className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 rounded-full bg-[#FC75B4] px-4 text-xs font-semibold text-[#2E2B1A] hover:bg-[#f55fa5] transition-colors"
      >
        <Disc3 className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Open in iPod</span>
      </button>
    </div>
  );

  return (
    <AppShell
      title={dayLabel}
      subtitle={`${journal.title} · ${day.date}`}
      action={
        !writable ? (
          <span className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#FC75B4]/25 border border-[#FC75B4] px-4 text-xs font-semibold text-[#474329]">
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Viewer · Read-only</span>
          </span>
        ) : undefined
      }
    >
      {/* Day navigation */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link
          href={`/journal/${journal.id}`}
          className="inline-flex min-h-[44px] items-center gap-2 text-sm text-[#595438] hover:text-[#474329]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to {journal.title}</span>
        </Link>

        <div className="flex items-center gap-2">
          {olderDay ? (
            <Link
              href={`/journal/${journal.id}/day/${olderDay.id}`}
              className="inline-flex min-h-[44px] items-center gap-1 rounded-full border border-[#FC75B4] bg-[#FC75B4]/20 px-3.5 text-xs font-semibold text-[#474329] hover:bg-[#FC75B4]/35"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              <span>Day {String(olderDay.dayNumber).padStart(2, "0")}</span>
            </Link>
          ) : null}
          {newerDay ? (
            <Link
              href={`/journal/${journal.id}/day/${newerDay.id}`}
              className="inline-flex min-h-[44px] items-center gap-1 rounded-full border border-[#FC75B4] bg-[#FC75B4]/20 px-3.5 text-xs font-semibold text-[#474329] hover:bg-[#FC75B4]/35"
            >
              <span>Day {String(newerDay.dayNumber).padStart(2, "0")}</span>
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          ) : null}
        </div>
      </div>

      {/* Screen-reader & subtle visual status announcement */}
      {statusMessage ? (
        <p
          role="status"
          aria-live="polite"
          className="mb-5 rounded-xl bg-[#FC75B4]/20 border border-[#FC75B4] px-4 py-2.5 text-xs font-semibold text-[#474329]"
        >
          {statusMessage}
        </p>
      ) : null}

      {/* Inline Block Writing Page Editor (auto-opens on empty day) */}
      {showEditor ? (
        <div className="mb-8">
          <InlineDayPageEditor
            dayLabel={dayLabel}
            onSave={async (payload) => {
              const created = await createUnifiedEntry({
                entryId: payload.entryId,
                journalId: journal.id,
                dayId: day.id,
                title: payload.title,
                body: payload.body,
                photos: payload.photos,
                voice: payload.voice,
                voices: payload.voices,
              });
              if (created) {
                setComposerOpen(false);
                announce("Page saved to this day.");
                return true;
              }
              return false;
            }}
            onCancel={() => setComposerOpen(false)}
          />
        </div>
      ) : null}

      {/* Unified Memories Feed inside this day */}
      {dayEntries.length === 0 && !showEditor ? (
        <div className="rounded-2xl border border-[#474329]/10 bg-[#FFFDF9] p-8 text-center">
          <p className="font-serif text-2xl text-[#474329]">
            This day is ready for memories
          </p>
          <p className="mt-2 text-sm text-[#6E694C] max-w-md mx-auto">
            {writable
              ? "Tap the floating + button to open your writing page and insert photos or voice notes right at your cursor."
              : "You have Viewer access, so you can read and listen to memories added by collaborators."}
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {dayEntries.map((entry) => {
            const author = getUserById(entry.authorId);
            const isAuthor = entry.authorId === currentUser.id;
            const canDelete = canManageEntry(entry);

            const createdLabel = new Intl.DateTimeFormat("en-US", {
              month: "short",
              day: "numeric",
              hour: "numeric",
              minute: "2-digit",
            }).format(new Date(entry.createdAt));

            if (editingEntryId === entry.id) {
              return (
                <InlineDayPageEditor
                  key={entry.id}
                  dayLabel={dayLabel}
                  initialEntryId={entry.id}
                  initialTitle={entry.title}
                  initialBlocks={entryToInlineBlocks(entry)}
                  onSave={async (payload) => {
                    if (
                      await updateUnifiedEntry(entry.id, {
                        title: payload.title,
                        body: payload.body,
                        photos: payload.photos,
                        voice: payload.voice,
                        voices: payload.voices,
                      })
                    ) {
                      setEditingEntryId(null);
                      announce("Memory updated.");
                      return true;
                    }
                    return false;
                  }}
                  onCancel={() => setEditingEntryId(null)}
                />
              );
            }

            const Icon =
              entry.type === "note"
                ? FileText
                : entry.type === "photo"
                  ? Images
                  : Disc3;

            const renderedAttachmentIds = new Set<string>();
            const segments = entry.body
              ? entry.body.split(TOKEN_SPLIT_REGEX)
              : [];

            const inlineNodes = segments.map((segment, sIdx) => {
              const match = TOKEN_MATCH_REGEX.exec(segment);
              if (match) {
                const [, kind, attId] = match;
                const att = entry.attachments.find((a) => a.id === attId);
                if (!att) return null;
                renderedAttachmentIds.add(att.id);
                if (kind === "photo") {
                  return renderPhotoFigure(att, entry.title);
                }
                return renderVoiceBar(att, entry.title);
              }
              if (!segment.trim()) return null;
              return (
                <p
                  key={`txt-${sIdx}`}
                  className="mt-3 font-serif text-lg sm:text-[19px] leading-[1.75] text-[#474329] whitespace-pre-line max-w-2xl"
                >
                  {segment.trim()}
                </p>
              );
            });

            const remainingPhotos = entry.attachments.filter(
              (a) => a.kind === "photo" && !renderedAttachmentIds.has(a.id)
            );
            const remainingVoices = entry.attachments.filter(
              (a) => a.kind === "voice" && !renderedAttachmentIds.has(a.id)
            );

            return (
              <article
                key={entry.id}
                className="rounded-2xl border border-[#474329]/10 bg-[#FFFDF9] p-5 sm:p-8 shadow-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#474329]/8 text-xs text-[#6E694C]">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FC75B4]/25 px-3 py-1 font-semibold text-[#474329]">
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>By {author.displayName}</span>
                    <span>·</span>
                    <time dateTime={entry.createdAt}>{createdLabel}</time>
                  </span>

                  {writable && (isAuthor || canDelete) ? (
                    <div className="flex items-center gap-1.5">
                      {isAuthor ? (
                        <button
                          type="button"
                          onClick={() => setEditingEntryId(entry.id)}
                          className="inline-flex min-h-[38px] items-center gap-1 rounded-full bg-[#FC75B4]/20 border border-[#FC75B4] px-3 text-xs font-semibold text-[#474329] hover:bg-[#FC75B4]/35"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Edit</span>
                        </button>
                      ) : null}
                      {canDelete ? (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteEntryId(entry.id)}
                          className="inline-flex min-h-[38px] items-center gap-1 rounded-full px-3 text-xs font-medium text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Delete</span>
                        </button>
                      ) : null}
                    </div>
                  ) : null}
                </div>

                {entry.title ? (
                  <h2 className="mt-4 font-serif text-2xl sm:text-3xl text-[#474329]">
                    {entry.title}
                  </h2>
                ) : null}

                {inlineNodes}

                {remainingPhotos.length > 0 ? (
                  <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {remainingPhotos.map((photo) =>
                      renderPhotoFigure(photo, entry.title)
                    )}
                  </div>
                ) : null}

                {remainingVoices.map((voice) =>
                  renderVoiceBar(voice, entry.title)
                )}

                {confirmDeleteEntryId === entry.id ? (
                  <div
                    role="alertdialog"
                    aria-label="Confirm delete memory"
                    className="mt-5 rounded-xl border border-red-200 bg-red-50/70 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <p className="text-xs sm:text-sm text-[#474329]">
                      Delete this memory? This action cannot be undone.
                    </p>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteEntryId(null)}
                        className="min-h-[40px] rounded-full border border-[#474329]/20 bg-white px-4 text-xs font-medium text-[#474329]"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (deleteEntry(entry.id)) {
                            setConfirmDeleteEntryId(null);
                            announce("Memory deleted.");
                          }
                        }}
                        className="min-h-[40px] rounded-full bg-red-700 px-4 text-xs font-medium text-white"
                      >
                        Confirm Delete
                      </button>
                    </div>
                  </div>
                ) : null}
              </article>
            );
          })}
        </div>
      )}

      <PhotoLightbox
        items={dayPhotos}
        activeIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onChangeIndex={setLightboxIndex}
      />

      {ipodTrackId && dayVoices.length > 0 ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Classic iPod voice note player"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#2E2B1A]/75 backdrop-blur-sm p-4"
          onClick={() => setIpodTrackId(null)}
        >
          <div
            className="relative w-full max-w-sm"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setIpodTrackId(null)}
              aria-label="Close iPod player"
              className="mb-3 ml-auto flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-[#F0E5DB] hover:bg-white/25 transition-colors"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
            <ClassicIpodPlayer
              tracks={dayVoices}
              activeTrackId={ipodTrackId}
              onSelectTrack={setIpodTrackId}
            />
          </div>
        </div>
      ) : null}
    </AppShell>
  );
}

export default function DayDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-dvh bg-[#F0E5DB] p-8">
          <div className="mx-auto max-w-5xl h-40 rounded-2xl bg-[#E6D9CC] animate-pulse" />
        </div>
      }
    >
      <DayDetailContent />
    </Suspense>
  );
}
