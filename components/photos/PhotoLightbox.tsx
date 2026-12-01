"use client";

import React, { useEffect, useRef } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";

export interface LightboxPhotoItem {
  id: string;
  url: string;
  caption?: string;
  title: string;
  journalTitle: string;
  dayNumber: number;
  date: string;
  authorName: string;
}

interface PhotoLightboxProps {
  items: LightboxPhotoItem[];
  activeIndex: number | null;
  onClose: () => void;
  onChangeIndex: (index: number) => void;
}

export function PhotoLightbox({
  items,
  activeIndex,
  onClose,
  onChangeIndex,
}: PhotoLightboxProps) {
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (activeIndex === null) return;
    closeButtonRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      } else if (e.key === "ArrowLeft" && items.length > 1) {
        onChangeIndex((activeIndex - 1 + items.length) % items.length);
      } else if (e.key === "ArrowRight" && items.length > 1) {
        onChangeIndex((activeIndex + 1) % items.length);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activeIndex, items.length, onClose, onChangeIndex]);

  if (activeIndex === null || !items[activeIndex]) return null;
  const current = items[activeIndex];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={current.caption || current.title}
      className="fixed inset-0 z-50 flex flex-col justify-between bg-[#2E2B1A]/92 backdrop-blur-md text-[#F0E5DB] p-4 sm:p-6"
      onClick={onClose}
    >
      {/* Top bar */}
      <div
        className="flex items-center justify-between gap-4"
        onClick={(e) => e.stopPropagation()}
      >
        <p className="text-xs sm:text-sm text-[#F0E5DB]/75">
          {current.journalTitle} · Day{" "}
          {String(current.dayNumber).padStart(2, "0")} · {current.date}
        </p>

        <button
          ref={closeButtonRef}
          type="button"
          onClick={onClose}
          aria-label="Close photograph lightbox"
          className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-[#F0E5DB] hover:bg-white/20 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F0E5DB]"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      {/* Main image */}
      <div
        className="relative flex-1 flex items-center justify-center my-4 min-h-0"
        onClick={(e) => e.stopPropagation()}
      >
        {items.length > 1 ? (
          <button
            type="button"
            onClick={() =>
              onChangeIndex((activeIndex - 1 + items.length) % items.length)
            }
            aria-label="Previous photograph"
            className="hidden sm:inline-flex h-12 w-12 items-center justify-center rounded-full bg-white/10 text-[#F0E5DB] hover:bg-white/20 transition-colors mr-4 shrink-0"
          >
            <ChevronLeft className="h-6 w-6" aria-hidden="true" />
          </button>
        ) : null}

        <div className="relative max-h-[72dvh] max-w-4xl w-full flex items-center justify-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={current.url}
            alt={current.caption || current.title}
            className="max-h-[72dvh] max-w-full w-auto h-auto object-contain rounded-xl shadow-2xl"
          />
        </div>

        {items.length > 1 ? (
          <button
            type="button"
            onClick={() => onChangeIndex((activeIndex + 1) % items.length)}
            aria-label="Next photograph"
            className="hidden sm:inline-flex h-12 w-12 items-center justify-center rounded-full bg-white/10 text-[#F0E5DB] hover:bg-white/20 transition-colors ml-4 shrink-0"
          >
            <ChevronRight className="h-6 w-6" aria-hidden="true" />
          </button>
        ) : null}
      </div>

      {/* Caption & mobile nav */}
      <div
        className="mx-auto max-w-2xl w-full text-center space-y-3"
        onClick={(e) => e.stopPropagation()}
      >
        <div>
          <p className="font-serif text-2xl sm:text-3xl text-[#F0E5DB]">
            {current.caption || current.title}
          </p>
          <p className="mt-1 text-xs text-[#F0E5DB]/70">
            By {current.authorName} · {activeIndex + 1} of {items.length}
          </p>
        </div>

        {items.length > 1 ? (
          <div className="flex sm:hidden items-center justify-center gap-4">
            <button
              type="button"
              onClick={() =>
                onChangeIndex((activeIndex - 1 + items.length) % items.length)
              }
              aria-label="Previous photograph"
              className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-[#F0E5DB]"
            >
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onChangeIndex((activeIndex + 1) % items.length)}
              aria-label="Next photograph"
              className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-[#F0E5DB]"
            >
              <ChevronRight className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
