"use client";

import React from "react";
import Link from "next/link";
import { Lock, Users } from "lucide-react";
import { Journal, JournalRole } from "@/lib/types";

interface JournalCardProps {
  journal: Journal;
  memoryCount: number;
  dayCount: number;
  ownerName?: string;
  role?: JournalRole | null;
}

export function JournalCard({
  journal,
  memoryCount,
  dayCount,
  ownerName,
  role,
}: JournalCardProps) {
  const isPrivate = journal.privacy === "private";
  const formattedDate = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(journal.updatedAt));

  return (
    <Link
      href={`/journal/${journal.id}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-[#474329]/12 bg-white shadow-sm hover:shadow-md hover:border-[#FC75B4] transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#474329]"
    >
      <div
        className="relative h-36 sm:h-40 w-full p-4 flex flex-col justify-between"
        style={{ background: journal.coverGradient }}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FC75B4] px-3 py-1 text-xs font-semibold text-[#2E2B1A] shadow-sm">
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

          {role && role !== "owner" ? (
            <span className="rounded-full bg-[#FC75B4]/25 border border-[#FC75B4] px-2.5 py-0.5 text-[11px] font-semibold text-[#F0E5DB] capitalize">
              {role}
            </span>
          ) : null}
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
            {dayCount} {dayCount === 1 ? "day" : "days"} · {memoryCount}{" "}
            {memoryCount === 1 ? "memory" : "memories"}
          </span>
          <span>
            {ownerName ? `By ${ownerName} · ` : ""}
            Updated {formattedDate}
          </span>
        </div>
      </div>
    </Link>
  );
}
