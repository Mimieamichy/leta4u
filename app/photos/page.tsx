"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Images } from "lucide-react";
import { AppShell } from "@/components/shell/AppShell";
import { PhotosSkeleton } from "@/components/ui/Skeleton";
import { useDemo } from "@/components/DemoProvider";
import { InfiniteCardSlider } from "@/components/photos/InfiniteCardSlider";
import {
  LightboxPhotoItem,
  PhotoLightbox,
} from "@/components/photos/PhotoLightbox";

export default function PhotosPage() {
  const { currentUser, isLoading, getAuthorizedPhotos, getAccessibleJournals } = useDemo();
  const allPhotos = useMemo(() => getAuthorizedPhotos(), [getAuthorizedPhotos]);
  const accessibleJournals = useMemo(
    () => getAccessibleJournals(),
    [getAccessibleJournals]
  );

  const [journalFilter, setJournalFilter] = useState("all");
  const [authorFilter, setAuthorFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState("");
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const authors = useMemo(() => {
    const map = new Map<string, string>();
    allPhotos.forEach((p) => map.set(p.author.id, p.author.displayName));
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [allPhotos]);

  const filteredPhotos = useMemo(() => {
    return allPhotos.filter((item) => {
      if (journalFilter !== "all" && item.journal.id !== journalFilter)
        return false;
      if (authorFilter !== "all" && item.author.id !== authorFilter)
        return false;
      if (dateFilter && item.dayDate !== dateFilter) return false;
      return true;
    });
  }, [allPhotos, journalFilter, authorFilter, dateFilter]);

  const lightboxItems: LightboxPhotoItem[] = useMemo(
    () =>
      filteredPhotos.map((item) => ({
        id: item.attachment.id,
        url: item.attachment.url,
        caption: item.attachment.caption,
        title: item.entry.title,
        journalTitle: item.journal.title,
        dayNumber: item.dayNumber,
        date: item.dayDate,
        authorName: item.author.displayName,
      })),
    [filteredPhotos]
  );

  const groupedByJournal = useMemo(() => {
    const groups = new Map<
      string,
      {
        journal: (typeof filteredPhotos)[number]["journal"];
        items: Array<{
          item: (typeof filteredPhotos)[number];
          lightboxIdx: number;
        }>;
      }
    >();

    filteredPhotos.forEach((item, idx) => {
      const existing = groups.get(item.journal.id);
      if (existing) {
        existing.items.push({ item, lightboxIdx: idx });
      } else {
        groups.set(item.journal.id, {
          journal: item.journal,
          items: [{ item, lightboxIdx: idx }],
        });
      }
    });

    return Array.from(groups.values());
  }, [filteredPhotos]);

  const hasActiveFilters =
    journalFilter !== "all" || authorFilter !== "all" || dateFilter !== "";

  return (
    <AppShell
      title="Photographs"
      subtitle={`Memories ${currentUser.displayName} is authorised to view. Swipe, drag, or use arrow keys to browse.`}
    >
      {isLoading ? (
        <PhotosSkeleton />
      ) : allPhotos.length === 0 ? (
        <div className="rounded-2xl border border-[#474329]/10 bg-white p-8 text-center">
          <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#474329]/8 text-[#474329]">
            <Images className="h-5 w-5" aria-hidden="true" />
          </span>
          <p className="mt-4 font-serif text-2xl text-[#474329]">
            No photographs yet
          </p>
          <p className="mt-2 text-sm text-[#6E694C]">
            Photographs added to your journals or shared journals will appear
            here.
          </p>
        </div>
      ) : (
        <div className="space-y-8">
          {/* Filters */}
          <div className="flex flex-wrap items-end gap-3 rounded-2xl border border-[#474329]/10 bg-white p-4">
            <div className="min-w-[160px] flex-1">
              <label
                htmlFor="filter-journal"
                className="block text-xs font-medium text-[#6E694C]"
              >
                Journal
              </label>
              <select
                id="filter-journal"
                value={journalFilter}
                onChange={(e) => {
                  setJournalFilter(e.target.value);
                  setLightboxIndex(null);
                }}
                className="mt-1 w-full min-h-[44px] rounded-xl border border-[#474329]/15 bg-[#F0E5DB] px-3 text-base sm:text-sm text-[#474329] focus:border-[#474329] focus:outline-none"
              >
                <option value="all">All accessible journals</option>
                {accessibleJournals.map((j) => (
                  <option key={j.id} value={j.id}>
                    {j.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="min-w-[140px] flex-1">
              <label
                htmlFor="filter-author"
                className="block text-xs font-medium text-[#6E694C]"
              >
                Contributor
              </label>
              <select
                id="filter-author"
                value={authorFilter}
                onChange={(e) => {
                  setAuthorFilter(e.target.value);
                  setLightboxIndex(null);
                }}
                className="mt-1 w-full min-h-[44px] rounded-xl border border-[#474329]/15 bg-[#F0E5DB] px-3 text-base sm:text-sm text-[#474329] focus:border-[#474329] focus:outline-none"
              >
                <option value="all">Everyone</option>
                {authors.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="min-w-[150px] flex-1">
              <label
                htmlFor="filter-date"
                className="block text-xs font-medium text-[#6E694C]"
              >
                Date
              </label>
              <input
                id="filter-date"
                type="date"
                value={dateFilter}
                onChange={(e) => {
                  setDateFilter(e.target.value);
                  setLightboxIndex(null);
                }}
                className="mt-1 w-full min-h-[44px] rounded-xl border border-[#474329]/15 bg-[#F0E5DB] px-3 text-base sm:text-sm text-[#474329] focus:border-[#474329] focus:outline-none"
              />
            </div>

            {hasActiveFilters ? (
              <button
                type="button"
                onClick={() => {
                  setJournalFilter("all");
                  setAuthorFilter("all");
                  setDateFilter("");
                }}
                className="min-h-[44px] rounded-xl border border-[#474329]/15 bg-[#F0E5DB] px-4 text-xs font-medium text-[#474329] hover:bg-[#E6D9CC]"
              >
                Clear
              </button>
            ) : null}
          </div>

          {filteredPhotos.length === 0 ? (
            <div className="rounded-2xl border border-[#474329]/10 bg-white p-8 text-center">
              <p className="font-serif text-2xl text-[#474329]">
                No photographs match these filters
              </p>
              <p className="mt-2 text-sm text-[#6E694C]">
                Try clearing one of the filters above.
              </p>
            </div>
          ) : (
            <>
              {/* Infinite GSAP Card Slider */}
              <InfiniteCardSlider
                items={lightboxItems}
                onOpenLightbox={(idx) => setLightboxIndex(idx)}
              />

              {/* Grouped by Journal */}
              <div className="space-y-8">
                {groupedByJournal.map(({ journal, items }) => (
                  <section key={journal.id} className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#474329]/12">
                      <div className="flex items-center gap-2.5">
                        <h2 className="font-serif text-2xl sm:text-3xl text-[#474329]">
                          {journal.title}
                        </h2>
                        <span className="rounded-full bg-[#FC75B4] px-2.5 py-0.5 text-[11px] font-semibold text-[#2E2B1A] capitalize">
                          {journal.privacy}
                        </span>
                      </div>
                      <span className="text-xs text-[#6E694C]">
                        {items.length} {items.length === 1 ? "frame" : "frames"}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                      {items.map(({ item, lightboxIdx }) => (
                        <div
                          key={item.attachment.id}
                          className="group overflow-hidden rounded-2xl border border-[#474329]/10 bg-white shadow-sm hover:shadow-md transition-shadow"
                        >
                          <button
                            type="button"
                            onClick={() => setLightboxIndex(lightboxIdx)}
                            className="block w-full aspect-[4/3] overflow-hidden bg-[#474329] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#474329]"
                            aria-label={`Open ${
                              item.attachment.caption ?? item.entry.title
                            } in lightbox`}
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={item.attachment.url}
                              alt={item.attachment.caption ?? item.entry.title}
                              className="h-full w-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                            />
                          </button>
                          <div className="p-4 flex items-start justify-between gap-2">
                            <div>
                              <p className="font-serif text-xl text-[#474329] leading-snug">
                                {item.attachment.caption ??
                                  (item.entry.title || "Photograph")}
                              </p>
                              <p className="mt-1 text-xs text-[#6E694C]">
                                Day {String(item.dayNumber).padStart(2, "0")} ·{" "}
                                {item.author.displayName}
                              </p>
                            </div>
                            <Link
                              href={`/journal/${item.journal.id}/day/${item.entry.dayId}`}
                              className="shrink-0 rounded-full bg-[#FC75B4] px-3 py-1.5 text-[11px] font-semibold text-[#2E2B1A] hover:bg-[#f55fa5] transition-colors"
                            >
                              Open Day
                            </Link>
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                ))}
              </div>
            </>
          )}
        </div>
      )}

      <PhotoLightbox
        items={lightboxItems}
        activeIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onChangeIndex={setLightboxIndex}
      />
    </AppShell>
  );
}
