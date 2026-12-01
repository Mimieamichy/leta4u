"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { AppShell } from "@/components/shell/AppShell";
import { useDemo } from "@/components/DemoProvider";

const COVER_PRESETS = [
  {
    id: "olive-rose",
    label: "Olive & Rose",
    gradient: "linear-gradient(145deg, #2E2B1A 0%, #474329 58%, #FC75B4 100%)",
  },
  {
    id: "deep-moss",
    label: "Deep Moss",
    gradient: "linear-gradient(145deg, #2E2B1A 0%, #474329 65%, #6E694C 100%)",
  },
  {
    id: "warm-blush",
    label: "Warm Blush",
    gradient: "linear-gradient(145deg, #474329 0%, #8E566A 55%, #FC75B4 100%)",
  },
  {
    id: "cream-linen",
    label: "Soft Linen",
    gradient: "linear-gradient(145deg, #474329 0%, #7A7354 55%, #F0E5DB 100%)",
  },
];

export default function NewJournalPage() {
  const router = useRouter();
  const { createJournal } = useDemo();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [coverGradient, setCoverGradient] = useState(
    COVER_PRESETS[0].gradient
  );
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError("Please give your journal a name.");
      return;
    }
    setSubmitting(true);
    const created = createJournal({
      title,
      description:
        description.trim() || "A private space kept strictly for myself.",
      coverGradient,
      privacy: "private",
    });
    router.push(`/journal/${created.id}`);
  };

  return (
    <AppShell
      title="New Journal"
      subtitle="Every journal has its own privacy setting and member list. Sharing one journal never grants access to another."
    >
      <div className="mb-6">
        <Link
          href="/journal"
          className="inline-flex min-h-[44px] items-center gap-2 text-sm text-[#595438] hover:text-[#474329]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to My Journals</span>
        </Link>
      </div>

      <form
        onSubmit={handleSubmit}
        className="max-w-2xl space-y-6 rounded-2xl border border-[#474329]/10 bg-white p-6 sm:p-8"
      >
        <div>
          <label
            htmlFor="journal-title"
            className="block text-sm font-medium text-[#474329]"
          >
            Journal title
          </label>
          <input
            id="journal-title"
            type="text"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (error) setError("");
            }}
            placeholder="e.g., Autumn Train Rides, Quiet Thoughts"
            className="mt-2 w-full min-h-[44px] rounded-xl border border-[#474329]/15 bg-[#F0E5DB] px-4 py-2.5 text-base text-[#474329] placeholder:text-[#8C8668] focus:border-[#474329] focus:outline-none"
          />
          {error ? (
            <p role="alert" className="mt-2 text-xs text-red-700">
              {error}
            </p>
          ) : null}
        </div>

        <div>
          <label
            htmlFor="journal-description"
            className="block text-sm font-medium text-[#474329]"
          >
            Short description
          </label>
          <textarea
            id="journal-description"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="What kind of memories belong here?"
            className="mt-2 w-full rounded-xl border border-[#474329]/15 bg-[#F0E5DB] px-4 py-3 text-base text-[#474329] placeholder:text-[#8C8668] focus:border-[#474329] focus:outline-none"
          />
        </div>

        <div>
          <span className="block text-sm font-medium text-[#474329]">
            Cover atmosphere
          </span>
          <div className="mt-2 grid grid-cols-2 sm:grid-cols-4 gap-3">
            {COVER_PRESETS.map((preset) => {
              const selected = coverGradient === preset.gradient;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setCoverGradient(preset.gradient)}
                  aria-pressed={selected}
                  className={`group rounded-xl p-1.5 border text-left transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#474329] ${
                    selected
                      ? "border-[#474329] ring-2 ring-[#474329]/20"
                      : "border-[#474329]/10 hover:border-[#474329]/30"
                  }`}
                >
                  <div
                    className="h-14 w-full rounded-lg"
                    style={{ background: preset.gradient }}
                  />
                  <span className="mt-1.5 block px-1 text-xs font-medium text-[#474329]">
                    {preset.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="pt-2 flex flex-wrap items-center justify-end gap-3">
          <Link
            href="/journal"
            className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-[#474329]/20 px-5 text-sm font-medium text-[#474329] hover:bg-[#E6D9CC]"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-[#FC75B4] px-6 text-sm font-semibold text-[#2E2B1A] hover:bg-[#f55fa5] disabled:opacity-50 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#474329]"
          >
            Create Journal
          </button>
        </div>
      </form>
    </AppShell>
  );
}
