"use client";

import React from "react";
import Link from "next/link";
import { RotateCcw } from "lucide-react";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="min-h-dvh bg-[#F0E5DB] text-[#474329] flex flex-col items-center justify-center p-6 text-center">
      <p className="font-serif italic text-3xl text-[#474329]">leta4u</p>
      <h1 className="mt-4 font-serif text-4xl text-[#474329]">
        Something went quietly wrong
      </h1>
      <p className="mt-2 max-w-md text-sm text-[#6E694C] leading-relaxed">
        Your local demo data is safe. You can try loading this page again or
        return to your journals.
      </p>
      <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={reset}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#474329] px-5 text-sm font-medium text-[#F0E5DB] hover:bg-[#383520]"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          <span>Try Again</span>
        </button>
        <Link
          href="/journal"
          className="inline-flex min-h-[44px] items-center rounded-full border border-[#474329]/20 bg-white px-5 text-sm font-medium text-[#474329] hover:bg-[#E6D9CC]"
        >
          Go to My Journals
        </Link>
      </div>
    </div>
  );
}
