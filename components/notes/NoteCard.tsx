"use client";

import React, { useState } from "react";
import { FileText, Pencil, Trash2 } from "lucide-react";
import { DemoUser, JournalEntry } from "@/lib/types";
import { NoteEditor } from "@/components/notes/NoteEditor";

interface NoteCardProps {
  entry: JournalEntry;
  author: DemoUser;
  dayLabel: string;
  canEdit: boolean;
  canDelete: boolean;
  onUpdate: (entryId: string, values: { title: string; body: string }) => void;
  onDelete: (entryId: string) => void;
}

export function NoteCard({
  entry,
  author,
  dayLabel,
  canEdit,
  canDelete,
  onUpdate,
  onDelete,
}: NoteCardProps) {
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const createdLabel = new Intl.DateTimeFormat("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(entry.createdAt));

  const wasEdited = entry.updatedAt !== entry.createdAt;

  if (editing) {
    return (
      <NoteEditor
        initialTitle={entry.title}
        initialBody={entry.body}
        dayLabel={dayLabel}
        dateTimeLabel={createdLabel}
        submitLabel="Save Changes"
        onSave={(values) => {
          onUpdate(entry.id, values);
          setEditing(false);
        }}
        onCancel={() => setEditing(false)}
      />
    );
  }

  return (
    <article className="rounded-2xl border border-[#474329]/10 bg-[#FFFDF9] p-6 sm:p-8 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#474329]/8">
        <div className="flex flex-wrap items-center gap-2 text-xs text-[#6E694C]">
          <span className="inline-flex items-center gap-1.5 uppercase tracking-wider font-medium text-[#FC75B4]">
            <FileText className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Written Note</span>
          </span>
          <span>·</span>
          <span>By {author.displayName}</span>
          <span>·</span>
          <time dateTime={entry.createdAt}>{createdLabel}</time>
          {wasEdited ? (
            <span className="italic text-[#8C8668]">(edited)</span>
          ) : null}
        </div>

        {canEdit || canDelete ? (
          <div className="flex items-center gap-1.5">
            {canEdit ? (
              <button
                type="button"
                onClick={() => setEditing(true)}
                aria-label={`Edit "${entry.title}"`}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#FC75B4]/20 border border-[#FC75B4]/60 px-3 text-xs font-semibold text-[#474329] hover:bg-[#FC75B4]/35 transition-colors"
              >
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Edit</span>
              </button>
            ) : null}
            {canDelete ? (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                aria-label={`Delete "${entry.title}"`}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-3 text-xs font-medium text-red-700 hover:bg-red-50 transition-colors"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Delete</span>
              </button>
            ) : null}
          </div>
        ) : null}
      </div>

      <div className="mt-5 max-w-2xl">
        <h2 className="font-serif text-2xl sm:text-3xl leading-snug text-[#474329]">
          {entry.title}
        </h2>
        {entry.body ? (
          <div className="mt-4 font-serif text-lg sm:text-[19px] leading-[1.78] text-[#2A3A4B] whitespace-pre-line">
            {entry.body}
          </div>
        ) : null}
      </div>

      {confirmDelete ? (
        <div
          role="alertdialog"
          aria-label="Confirm delete written note"
          className="mt-6 rounded-xl border border-red-200 bg-red-50/70 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <p className="text-xs sm:text-sm text-[#474329]">
            Delete this written memory? This action cannot be undone.
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setConfirmDelete(false)}
              className="min-h-[40px] rounded-full border border-[#474329]/20 bg-white px-4 text-xs font-medium text-[#474329] hover:bg-[#E6D9CC]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => onDelete(entry.id)}
              className="min-h-[40px] rounded-full bg-red-700 px-4 text-xs font-medium text-white hover:bg-red-800"
            >
              Confirm Delete
            </button>
          </div>
        </div>
      ) : null}
    </article>
  );
}
