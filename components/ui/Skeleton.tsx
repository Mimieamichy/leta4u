"use client";

import React from "react";

export function SkeletonBox({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse rounded-xl bg-[#474329]/10 ${className}`}
    />
  );
}

export function JournalCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="flex flex-col overflow-hidden rounded-2xl border border-[#474329]/10 bg-white shadow-sm"
    >
      <div className="h-36 sm:h-40 w-full bg-[#E6D9CC]/80 p-4 flex flex-col justify-between animate-pulse">
        <div className="flex items-center justify-between">
          <div className="h-6 w-20 rounded-full bg-[#474329]/12" />
        </div>
        <div className="h-7 w-2/3 rounded-lg bg-[#474329]/15" />
      </div>
      <div className="p-4 sm:p-5 space-y-4">
        <div className="space-y-2">
          <SkeletonBox className="h-4 w-full" />
          <SkeletonBox className="h-4 w-4/5" />
        </div>
        <div className="flex items-center justify-between pt-3 border-t border-[#474329]/8">
          <SkeletonBox className="h-3.5 w-28" />
          <SkeletonBox className="h-3.5 w-24" />
        </div>
      </div>
    </div>
  );
}

export function JournalGridSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div
      role="status"
      aria-label="Loading journals"
      className="grid grid-cols-1 md:grid-cols-2 gap-5"
    >
      {Array.from({ length: count }).map((_, i) => (
        <JournalCardSkeleton key={i} />
      ))}
    </div>
  );
}

export function PhotosSkeleton() {
  return (
    <div role="status" aria-label="Loading photos" className="space-y-8">
      <div className="rounded-2xl border border-[#474329]/10 bg-white p-4 flex flex-wrap gap-3">
        <SkeletonBox className="h-11 w-44 rounded-xl" />
        <SkeletonBox className="h-11 w-40 rounded-xl" />
        <SkeletonBox className="h-11 w-40 rounded-xl" />
      </div>

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <SkeletonBox className="h-7 w-48" />
          <SkeletonBox className="h-5 w-16 rounded-full" />
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <SkeletonBox key={i} className="aspect-square w-full rounded-2xl" />
          ))}
        </div>
      </div>
    </div>
  );
}

export function VoiceNotesSkeleton() {
  return (
    <div role="status" aria-label="Loading voice notes" className="space-y-8">
      <div className="rounded-3xl border border-[#474329]/10 bg-white p-6 flex flex-col sm:flex-row items-center gap-6">
        <SkeletonBox className="h-48 w-44 rounded-2xl shrink-0" />
        <div className="flex-1 w-full space-y-3">
          <SkeletonBox className="h-6 w-48" />
          <SkeletonBox className="h-4 w-64" />
          <SkeletonBox className="h-10 w-full rounded-full" />
        </div>
      </div>

      <div className="space-y-3">
        <SkeletonBox className="h-7 w-44" />
        {Array.from({ length: 3 }).map((_, i) => (
          <div
            key={i}
            className="rounded-2xl border border-[#474329]/10 bg-white p-4 flex items-center justify-between gap-4"
          >
            <div className="flex items-center gap-3 flex-1">
              <SkeletonBox className="h-10 w-10 rounded-full shrink-0" />
              <div className="space-y-2 flex-1">
                <SkeletonBox className="h-4 w-48" />
                <SkeletonBox className="h-3 w-32" />
              </div>
            </div>
            <SkeletonBox className="h-4 w-12" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function JournalTimelineSkeleton() {
  return (
    <div role="status" aria-label="Loading journal" className="space-y-6">
      <SkeletonBox className="h-44 w-full rounded-3xl" />
      <div className="flex flex-wrap gap-3">
        <SkeletonBox className="h-11 flex-1 min-w-[200px] rounded-xl" />
        <SkeletonBox className="h-11 w-40 rounded-xl" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="rounded-2xl border border-[#474329]/10 bg-white p-5 space-y-3"
          >
            <div className="flex items-center justify-between">
              <SkeletonBox className="h-5 w-20 rounded-full" />
              <SkeletonBox className="h-4 w-24" />
            </div>
            <SkeletonBox className="h-6 w-3/4" />
            <SkeletonBox className="h-4 w-full" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function DayPageSkeleton() {
  return (
    <div role="status" aria-label="Loading day memories" className="space-y-6">
      <div className="space-y-2">
        <SkeletonBox className="h-4 w-36" />
        <SkeletonBox className="h-9 w-64" />
        <SkeletonBox className="h-4 w-48" />
      </div>
      <div className="space-y-5">
        {Array.from({ length: 2 }).map((_, i) => (
          <div
            key={i}
            className="rounded-3xl border border-[#474329]/10 bg-white p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <SkeletonBox className="h-6 w-48" />
              <SkeletonBox className="h-4 w-24" />
            </div>
            <SkeletonBox className="h-4 w-full" />
            <SkeletonBox className="h-4 w-5/6" />
            <SkeletonBox className="h-4 w-2/3" />
          </div>
        ))}
      </div>
    </div>
  );
}
