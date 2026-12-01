"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ChevronLeft, ChevronRight, Expand } from "lucide-react";
import { LightboxPhotoItem } from "@/components/photos/PhotoLightbox";

interface InfiniteCardSliderProps {
  items: LightboxPhotoItem[];
  onOpenLightbox: (index: number) => void;
}

function getCircularOffset(index: number, active: number, length: number): number {
  let diff = index - active;
  if (length > 2) {
    if (diff > length / 2) diff -= length;
    if (diff < -length / 2) diff += length;
  }
  return diff;
}

export function InfiniteCardSlider({
  items,
  onOpenLightbox,
}: InfiniteCardSliderProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const dragStartX = useRef<number | null>(null);

  const safeActive =
    items.length === 0 ? 0 : ((activeIndex % items.length) + items.length) % items.length;

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setPrefersReducedMotion(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  const goPrev = useCallback(() => {
    if (items.length <= 1) return;
    setActiveIndex((prev) => (prev - 1 + items.length) % items.length);
  }, [items.length]);

  const goNext = useCallback(() => {
    if (items.length <= 1) return;
    setActiveIndex((prev) => (prev + 1) % items.length);
  }, [items.length]);

  useEffect(() => {
    if (items.length === 0) return;
    const duration = prefersReducedMotion ? 0 : 0.65;

    items.forEach((_, idx) => {
      const el = cardRefs.current[idx];
      if (!el) return;

      const offset = getCircularOffset(idx, safeActive, items.length);
      const absOffset = Math.abs(offset);
      const isVisible = absOffset <= 2;

      const xPercent = offset * 62;
      const scale = offset === 0 ? 1 : absOffset === 1 ? 0.84 : 0.7;
      const rotation = offset * 3.5;
      const opacity = !isVisible ? 0 : offset === 0 ? 1 : absOffset === 1 ? 0.72 : 0.36;
      const zIndex = 20 - absOffset * 5;

      gsap.to(el, {
        xPercent,
        scale,
        rotation,
        opacity,
        zIndex,
        duration,
        ease: "power3.out",
        overwrite: "auto",
      });
    });
  }, [items, safeActive, prefersReducedMotion]);

  if (items.length === 0) return null;

  const activeItem = items[safeActive];

  const handlePointerDown = (e: React.PointerEvent) => {
    dragStartX.current = e.clientX;
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (dragStartX.current === null) return;
    const delta = e.clientX - dragStartX.current;
    dragStartX.current = null;
    if (Math.abs(delta) > 45) {
      if (delta > 0) goPrev();
      else goNext();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      goPrev();
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      goNext();
    }
  };

  return (
    <section
      aria-label="Photograph card slider"
      tabIndex={0}
      onKeyDown={handleKeyDown}
      className="relative rounded-3xl bg-[#2E2B1A] text-[#F0E5DB] px-4 py-8 sm:px-8 sm:py-10 overflow-hidden select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#474329]"
    >
      {/* Subtle radial glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(49,80,114,0.32),transparent_70%)]"
      />

      {/* Layered Card Stage */}
      <div
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerCancel={() => {
          dragStartX.current = null;
        }}
        className="relative z-10 mx-auto h-[320px] sm:h-[420px] max-w-4xl flex items-center justify-center touch-pan-y cursor-grab active:cursor-grabbing"
      >
        {items.map((item, idx) => {
          const offset = getCircularOffset(idx, safeActive, items.length);
          const isCenter = offset === 0;
          return (
            <div
              key={item.id}
              ref={(el) => {
                cardRefs.current[idx] = el;
              }}
              onClick={() => {
                if (isCenter) onOpenLightbox(idx);
                else setActiveIndex(idx);
              }}
              className="absolute w-[74%] sm:w-[58%] md:w-[52%] aspect-[4/3] rounded-2xl overflow-hidden shadow-2xl border border-white/15 bg-[#474329] cursor-pointer"
              style={{ willChange: "transform, opacity" }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={item.url}
                alt={item.caption || item.title}
                draggable={false}
                className="h-full w-full object-cover"
              />
              {isCenter ? (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenLightbox(idx);
                  }}
                  aria-label={`Open ${item.caption || item.title} in lightbox`}
                  className="liquid-glass absolute top-3 right-3 inline-flex h-10 w-10 items-center justify-center rounded-full text-[#F0E5DB] hover:bg-white/20 transition-colors"
                >
                  <Expand className="h-4 w-4" aria-hidden="true" />
                </button>
              ) : null}
            </div>
          );
        })}
      </div>

      {/* Caption & Controls */}
      <div className="relative z-10 mt-6 flex flex-col items-center text-center gap-4">
        <div className="max-w-xl">
          <p className="font-serif text-2xl sm:text-3xl text-[#F0E5DB]">
            {activeItem.caption || activeItem.title}
          </p>
          <p className="mt-1 text-xs sm:text-sm text-[#F0E5DB]/70">
            {activeItem.journalTitle} · Day{" "}
            {String(activeItem.dayNumber).padStart(2, "0")} · {activeItem.date}{" "}
            · By {activeItem.authorName}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={goPrev}
            disabled={items.length <= 1}
            aria-label="Previous photograph"
            className="liquid-glass inline-flex h-11 w-11 items-center justify-center rounded-full text-[#F0E5DB] hover:bg-white/15 disabled:opacity-40 transition-colors"
          >
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          </button>

          <span className="min-w-[64px] text-xs font-medium text-[#F0E5DB]/80">
            {safeActive + 1} / {items.length}
          </span>

          <button
            type="button"
            onClick={goNext}
            disabled={items.length <= 1}
            aria-label="Next photograph"
            className="liquid-glass inline-flex h-11 w-11 items-center justify-center rounded-full text-[#F0E5DB] hover:bg-white/15 disabled:opacity-40 transition-colors"
          >
            <ChevronRight className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
}
