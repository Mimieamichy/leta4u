"use client";

import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import gsap from "gsap";
import { Flip } from "gsap/Flip";
import { ArrowRight, Lock, Share2, Users, X } from "lucide-react";
import { Journal, JournalDay } from "@/lib/types";

gsap.registerPlugin(Flip);

export interface FlipJournalItem {
  journal: Journal;
  memoryCount: number;
  days: JournalDay[];
}

interface FlipJournalGalleryProps {
  items: FlipJournalItem[];
}

export function FlipJournalGallery({ items }: FlipJournalGalleryProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const flipStateRef = useRef<Flip.FlipState | null>(null);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setPrefersReducedMotion(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  const handleSelect = useCallback(
    (nextId: string | null) => {
      if (!prefersReducedMotion && containerRef.current) {
        const targets = containerRef.current.querySelectorAll("[data-flip-id]");
        flipStateRef.current = Flip.getState(targets);
      } else {
        flipStateRef.current = null;
      }
      setSelectedId(nextId);
    },
    [prefersReducedMotion]
  );

  useEffect(() => {
    if (!selectedId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        handleSelect(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedId, handleSelect]);

  useLayoutEffect(() => {
    if (!flipStateRef.current || prefersReducedMotion) return;
    const state = flipStateRef.current;
    flipStateRef.current = null;

    Flip.from(state, {
      duration: 0.55,
      ease: "power3.inOut",
      absolute: true,
      scale: true,
      nested: true,
      onEnter: (elements) =>
        gsap.fromTo(
          elements,
          { opacity: 0 },
          { opacity: 1, duration: 0.35, ease: "power2.out" }
        ),
      onLeave: (elements) =>
        gsap.to(elements, { opacity: 0, duration: 0.25, ease: "power2.in" }),
    });
  }, [selectedId, prefersReducedMotion]);

  const selectedItem = items.find((i) => i.journal.id === selectedId) ?? null;

  return (
    <div ref={containerRef} className="relative">
      {/* Gallery Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {items.map(({ journal, memoryCount, days }) => {
          const isSelected = journal.id === selectedId;
          const isPrivate = journal.privacy === "private";
          const formattedDate = new Intl.DateTimeFormat("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
          }).format(new Date(journal.updatedAt));

          return (
            <div key={journal.id} className="min-h-[260px]">
              {!isSelected ? (
                <button
                  type="button"
                  data-flip-id={`journal-card-${journal.id}`}
                  onClick={() => handleSelect(journal.id)}
                  className="group w-full h-full text-left flex flex-col overflow-hidden rounded-2xl border border-[#474329]/10 bg-white shadow-sm hover:shadow-md hover:border-[#474329]/25 transition-shadow focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#474329]"
                >
                  <div
                    className="relative h-36 sm:h-40 w-full p-4 flex flex-col justify-between"
                    style={{ background: journal.coverGradient }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#2E2B1A]/55 backdrop-blur-sm px-3 py-1 text-xs font-medium text-[#F0E5DB]">
                        {isPrivate ? (
                          <>
                            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Private</span>
                          </>
                        ) : (
                          <>
                            <Users className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Shared</span>
                          </>
                        )}
                      </span>
                    </div>

                    <h2 className="font-serif text-2xl sm:text-[26px] leading-tight text-[#F0E5DB] drop-shadow-sm group-hover:translate-x-0.5 transition-transform">
                      {journal.title}
                    </h2>
                  </div>

                  <div className="flex-1 p-4 sm:p-5 flex flex-col justify-between gap-4">
                    <p className="text-sm leading-relaxed text-[#595438] line-clamp-2">
                      {journal.description}
                    </p>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#474329]/8 text-xs text-[#6E694C]">
                      <span>
                        {days.length} {days.length === 1 ? "day" : "days"} ·{" "}
                        {memoryCount}{" "}
                        {memoryCount === 1 ? "memory" : "memories"}
                      </span>
                      <span>Updated {formattedDate}</span>
                    </div>
                  </div>
                </button>
              ) : (
                <div
                  aria-hidden="true"
                  className="h-full w-full rounded-2xl border border-dashed border-[#474329]/15 bg-[#E6D9CC]/50"
                />
              )}
            </div>
          );
        })}
      </div>

      {/* Expanded Flip Modal */}
      {selectedItem ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={selectedItem.journal.title}
          onClick={() => handleSelect(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#2E2B1A]/70 backdrop-blur-sm"
        >
          <div
            data-flip-id={`journal-card-${selectedItem.journal.id}`}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl overflow-hidden rounded-3xl border border-[#474329]/15 bg-[#F0E5DB] shadow-2xl"
          >
            <div
              className="relative h-48 sm:h-56 w-full p-6 flex flex-col justify-between"
              style={{ background: selectedItem.journal.coverGradient }}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#2E2B1A]/60 backdrop-blur-sm px-3.5 py-1 text-xs font-medium text-[#F0E5DB]">
                  {selectedItem.journal.privacy === "private" ? (
                    <>
                      <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Private</span>
                    </>
                  ) : (
                    <>
                      <Users className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Shared</span>
                    </>
                  )}
                </span>

                <button
                  type="button"
                  onClick={() => handleSelect(null)}
                  aria-label="Close journal preview"
                  className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#2E2B1A]/50 text-[#F0E5DB] hover:bg-[#2E2B1A]/75 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F0E5DB]"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>

              <h2 className="font-serif text-3xl sm:text-4xl leading-tight text-[#F0E5DB] drop-shadow-sm">
                {selectedItem.journal.title}
              </h2>
            </div>

            <div className="p-6 sm:p-7 space-y-5">
              <p className="text-sm sm:text-base leading-relaxed text-[#595438]">
                {selectedItem.journal.description}
              </p>

              {/* Recent Days Preview */}
              <div className="rounded-2xl bg-white border border-[#474329]/10 p-4">
                <p className="text-xs font-medium uppercase tracking-wider text-[#6E694C]">
                  Recent Days ({selectedItem.days.length})
                </p>
                {selectedItem.days.length === 0 ? (
                  <p className="mt-2 text-xs text-[#6E694C]">
                    No days yet — open this journal to create Day 01.
                  </p>
                ) : (
                  <ul className="mt-2.5 space-y-2">
                    {selectedItem.days.slice(0, 3).map((day) => (
                      <li key={day.id}>
                        <Link
                          href={`/journal/${selectedItem.journal.id}/day/${day.id}`}
                          className="flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm text-[#474329] hover:bg-[#E6D9CC] transition-colors"
                        >
                          <span className="truncate font-serif text-lg">
                            Day {String(day.dayNumber).padStart(2, "0")} —{" "}
                            {day.title}
                          </span>
                          <span className="shrink-0 text-xs text-[#6E694C]">
                            {day.date}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Modal Actions */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <Link
                  href={`/journal/${selectedItem.journal.id}/share`}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#474329]/20 bg-white px-4 text-sm font-medium text-[#474329] hover:bg-[#E6D9CC] transition-colors"
                >
                  <Share2 className="h-4 w-4" aria-hidden="true" />
                  <span>Share Journal</span>
                </Link>

                <Link
                  href={`/journal/${selectedItem.journal.id}`}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#474329] px-6 text-sm font-medium text-[#F0E5DB] hover:bg-[#383520] transition-colors"
                >
                  <span>Open Journal</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
