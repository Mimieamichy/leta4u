"use client";

import React, { useEffect, useState } from "react";
import { Check, Feather, X } from "lucide-react";

interface NoteEditorProps {
  initialTitle?: string;
  initialBody?: string;
  dayLabel: string;
  dateTimeLabel?: string;
  submitLabel?: string;
  onSave: (values: { title: string; body: string }) => void;
  onCancel: () => void;
}

export function NoteEditor({
  initialTitle = "",
  initialBody = "",
  dayLabel,
  dateTimeLabel,
  submitLabel = "Save Note",
  onSave,
  onCancel,
}: NoteEditorProps) {
  const [title, setTitle] = useState(initialTitle);
  const [body, setBody] = useState(initialBody);
  const [saving, setSaving] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [error, setError] = useState("");

  const isDirty = title !== initialTitle || body !== initialBody;

  useEffect(() => {
    if (!isDirty || saving) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isDirty, saving]);

  const handleRequestCancel = () => {
    if (isDirty && !confirmDiscard) {
      setConfirmDiscard(true);
      return;
    }
    onCancel();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    if (!title.trim() && !body.trim()) {
      setError("Write a title or a few lines before saving.");
      return;
    }
    setSaving(true);
    onSave({ title, body });
  };

  const nowLabel =
    dateTimeLabel ??
    new Intl.DateTimeFormat("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }).format(new Date());

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-[#474329]/15 bg-[#FFFDF9] p-6 sm:p-8 shadow-sm transition-all"
    >
      {/* Editorial Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#474329]/10">
        <div className="flex items-center gap-2 text-xs text-[#6E694C]">
          <Feather className="h-3.5 w-3.5 text-[#FC75B4]" aria-hidden="true" />
          <span className="uppercase tracking-wider font-medium text-[#FC75B4]">
            {dayLabel}
          </span>
          <span>·</span>
          <span>{nowLabel}</span>
          {isDirty ? (
            <span className="ml-1 rounded-full bg-[#FC75B4]/25 border border-[#FC75B4]/50 px-2.5 py-0.5 text-[11px] font-semibold text-[#474329]">
              Unsaved changes
            </span>
          ) : null}
        </div>

        <button
          type="button"
          onClick={handleRequestCancel}
          aria-label="Close note editor"
          className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[#6E694C] hover:bg-[#474329]/8 hover:text-[#474329] transition-colors"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Title Field */}
      <div className="mt-5 max-w-2xl">
        <label htmlFor="note-editor-title" className="sr-only">
          Note title
        </label>
        <input
          id="note-editor-title"
          type="text"
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            if (error) setError("");
            if (confirmDiscard) setConfirmDiscard(false);
          }}
          placeholder="Give this moment a title..."
          className="w-full bg-transparent font-serif text-2xl sm:text-3xl text-[#474329] placeholder:text-[#8C8668] focus:outline-none border-b border-transparent focus:border-[#474329]/20 pb-2 transition-colors"
        />
      </div>

      {/* Large Writing Area */}
      <div className="mt-4 max-w-2xl">
        <label htmlFor="note-editor-body" className="sr-only">
          Note body
        </label>
        <textarea
          id="note-editor-body"
          rows={9}
          value={body}
          onChange={(e) => {
            setBody(e.target.value);
            if (error) setError("");
            if (confirmDiscard) setConfirmDiscard(false);
          }}
          placeholder="Write freely — thoughts, small details, quiet conversations..."
          className="w-full resize-y bg-transparent font-serif text-lg sm:text-[19px] leading-[1.75] text-[#2A3A4B] placeholder:text-[#8C8668] focus:outline-none"
        />
      </div>

      {error ? (
        <p role="alert" className="mt-2 text-xs font-medium text-red-700">
          {error}
        </p>
      ) : null}

      {/* Unsaved-changes discard confirmation */}
      {confirmDiscard ? (
        <div
          role="alertdialog"
          aria-label="Discard unsaved note?"
          className="mt-4 rounded-xl border border-amber-300/70 bg-amber-50/70 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <p className="text-xs sm:text-sm text-[#474329]">
            You have unsaved writing. Discard your changes?
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setConfirmDiscard(false)}
              className="min-h-[40px] rounded-full border border-[#474329]/20 bg-white px-4 text-xs font-medium text-[#474329] hover:bg-[#E6D9CC]"
            >
              Keep Writing
            </button>
            <button
              type="button"
              onClick={onCancel}
              className="min-h-[40px] rounded-full bg-red-700 px-4 text-xs font-medium text-white hover:bg-red-800"
            >
              Discard
            </button>
          </div>
        </div>
      ) : null}

      {/* Actions */}
      <div className="mt-6 pt-4 border-t border-[#474329]/10 flex flex-wrap items-center justify-end gap-3">
        <button
          type="button"
          onClick={handleRequestCancel}
          className="min-h-[44px] rounded-full border border-[#474329]/20 px-5 text-sm font-medium text-[#474329] hover:bg-[#E6D9CC] transition-colors"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#FC75B4] px-6 text-sm font-semibold text-[#2E2B1A] hover:bg-[#f55fa5] disabled:opacity-50 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#474329]"
        >
          <Check className="h-4 w-4" aria-hidden="true" />
          <span>{saving ? "Saving..." : submitLabel}</span>
        </button>
      </div>
    </form>
  );
}
