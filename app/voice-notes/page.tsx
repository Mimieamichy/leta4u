"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Disc3 } from "lucide-react";
import { AppShell } from "@/components/shell/AppShell";
import { VoiceNotesSkeleton } from "@/components/ui/Skeleton";
import { useDemo } from "@/components/DemoProvider";
import {
  ClassicIpodPlayer,
  IpodTrack,
} from "@/components/voice/ClassicIpodPlayer";

function formatDuration(sec?: number): string {
  if (!sec || !Number.isFinite(sec)) return "—";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

export default function VoiceNotesPage() {
  const { currentUser, isLoading, getAuthorizedVoiceNotes } = useDemo();
  const voiceNotes = useMemo(
    () => getAuthorizedVoiceNotes(),
    [getAuthorizedVoiceNotes]
  );

  const tracks: IpodTrack[] = useMemo(
    () =>
      voiceNotes.map((item) => ({
        id: item.attachment.id,
        title: item.entry.title,
        authorName: item.author.displayName,
        journalTitle: item.journal.title,
        dayNumber: item.dayNumber,
        date: item.dayDate,
        url: item.attachment.url,
        durationSec: item.attachment.durationSec,
      })),
    [voiceNotes]
  );

  const [selectedTrackId, setSelectedTrackId] = useState<string | null>(null);
  const effectiveSelectedId =
    selectedTrackId && tracks.some((t) => t.id === selectedTrackId)
      ? selectedTrackId
      : tracks[0]?.id ?? null;

  const groupedByJournal = useMemo(() => {
    const groups = new Map<
      string,
      {
        journal: (typeof voiceNotes)[number]["journal"];
        items: typeof voiceNotes;
      }
    >();
    for (const item of voiceNotes) {
      const existing = groups.get(item.journal.id);
      if (existing) {
        existing.items.push(item);
      } else {
        groups.set(item.journal.id, {
          journal: item.journal,
          items: [item],
        });
      }
    }
    return Array.from(groups.values());
  }, [voiceNotes]);

  return (
    <AppShell
      title="Voice Notes"
      subtitle={`Recordings ${currentUser.displayName} is authorised to hear. Select any recording to load it into the iPod player.`}
    >
      {isLoading ? (
        <VoiceNotesSkeleton />
      ) : voiceNotes.length === 0 ? (
        <div className="rounded-2xl border border-[#474329]/10 bg-white p-8 text-center">
          <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#474329]/8 text-[#474329]">
            <Disc3 className="h-5 w-5" aria-hidden="true" />
          </span>
          <p className="mt-4 font-serif text-2xl text-[#474329]">
            No voice notes yet
          </p>
          <p className="mt-2 text-sm text-[#6E694C]">
            Voice recordings from your journals will appear here.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Classic iPod Player */}
          <div className="lg:col-span-5 lg:sticky lg:top-8">
            <ClassicIpodPlayer
              tracks={tracks}
              activeTrackId={effectiveSelectedId}
              onSelectTrack={setSelectedTrackId}
            />
          </div>

          {/* Recordings Library Grouped by Journal */}
          <div className="lg:col-span-7 space-y-6">
            {groupedByJournal.map(({ journal, items }) => (
              <section key={journal.id} className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#474329]/12">
                  <div className="flex items-center gap-2.5">
                    <h2 className="font-serif text-2xl text-[#474329]">
                      {journal.title}
                    </h2>
                    <span className="rounded-full bg-[#FC75B4] px-2.5 py-0.5 text-[11px] font-semibold text-[#2E2B1A] capitalize">
                      {journal.privacy}
                    </span>
                  </div>
                  <span className="text-xs text-[#6E694C]">
                    {items.length}{" "}
                    {items.length === 1 ? "recording" : "recordings"}
                  </span>
                </div>

                {items.map((item) => {
                  const isSelected = item.attachment.id === effectiveSelectedId;
                  return (
                    <div
                      key={item.attachment.id}
                      className={`rounded-2xl border p-4 sm:p-5 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                        isSelected
                          ? "border-[#FC75B4] bg-[#FFFDF9] shadow-sm"
                          : "border-[#474329]/10 bg-white hover:border-[#FC75B4]/60"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedTrackId(item.attachment.id)}
                        className="flex-1 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#474329] rounded-lg"
                      >
                        <div className="flex items-center gap-2">
                          <span
                            className={`inline-flex h-7 w-7 items-center justify-center rounded-full text-xs ${
                              isSelected
                                ? "bg-[#FC75B4] text-[#2E2B1A]"
                                : "bg-[#E6D9CC] text-[#474329]"
                            }`}
                          >
                            <Disc3 className="h-3.5 w-3.5" aria-hidden="true" />
                          </span>
                          <h3 className="font-serif text-xl sm:text-2xl text-[#474329]">
                            {item.entry.title || "Voice Note"}
                          </h3>
                        </div>
                        <p className="mt-1.5 text-xs text-[#6E694C]">
                          Day {String(item.dayNumber).padStart(2, "0")} · By{" "}
                          {item.author.displayName} · {item.dayDate} ·{" "}
                          {formatDuration(item.attachment.durationSec)}
                        </p>
                      </button>

                      <Link
                        href={`/journal/${item.journal.id}/day/${item.entry.dayId}`}
                        className="inline-flex min-h-[40px] items-center justify-center rounded-full bg-[#FC75B4] px-3.5 text-xs font-semibold text-[#2E2B1A] hover:bg-[#f55fa5] transition-colors self-start sm:self-center"
                      >
                        Open Day
                      </Link>
                    </div>
                  );
                })}
              </section>
            ))}
          </div>
        </div>
      )}
    </AppShell>
  );
}
