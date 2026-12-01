"use client";

import React, { useId, useState } from "react";
import {
  AlertCircle,
  Check,
  ImagePlus,
  Loader2,
  RotateCcw,
  Trash2,
  X,
} from "lucide-react";
import {
  MAX_IMAGES_PER_ENTRY,
  processImageForUpload,
} from "@/lib/image-processing";

interface DraftPhotoItem {
  id: string;
  file: File;
  caption: string;
  status: "processing" | "ready" | "error";
  progress: number;
  dataUrl?: string;
  mime?: string;
  error?: string;
}

interface PhotoUploaderProps {
  dayLabel: string;
  onSave: (payload: {
    entryId: string;
    title: string;
    body: string;
    attachments: Array<{
      id: string;
      url: string;
      mime: string;
      caption?: string;
    }>;
  }) => void;
  onCancel: () => void;
}

function makeClientId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function PhotoUploader({
  dayLabel,
  onSave,
  onCancel,
}: PhotoUploaderProps) {
  const inputId = useId();
  const [entryId] = useState(() => makeClientId("entry"));
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [items, setItems] = useState<DraftPhotoItem[]>([]);
  const [limitError, setLimitError] = useState("");
  const [saving, setSaving] = useState(false);

  const processItem = async (id: string, file: File) => {
    setItems((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, status: "processing", progress: 35, error: undefined }
          : item
      )
    );

    try {
      const processed = await processImageForUpload(file);
      setItems((prev) =>
        prev.map((item) =>
          item.id === id
            ? {
                ...item,
                status: "ready",
                progress: 100,
                dataUrl: processed.dataUrl,
                mime: processed.mime,
                error: undefined,
              }
            : item
        )
      );
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Could not process image.";
      setItems((prev) =>
        prev.map((item) =>
          item.id === id
            ? { ...item, status: "error", progress: 0, error: message }
            : item
        )
      );
    }
  };

  const handleFilesSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (fileList.length === 0) return;

    const remainingSlots = MAX_IMAGES_PER_ENTRY - items.length;
    if (remainingSlots <= 0) {
      setLimitError(
        `You can attach up to ${MAX_IMAGES_PER_ENTRY} photographs per entry.`
      );
      return;
    }

    const accepted = fileList.slice(0, remainingSlots);
    if (fileList.length > remainingSlots) {
      setLimitError(
        `Only ${remainingSlots} more ${
          remainingSlots === 1 ? "image" : "images"
        } could be added (limit ${MAX_IMAGES_PER_ENTRY} per entry).`
      );
    } else {
      setLimitError("");
    }

    const newDrafts: DraftPhotoItem[] = accepted.map((file) => ({
      id: makeClientId("att"),
      file,
      caption: "",
      status: "processing",
      progress: 15,
    }));

    setItems((prev) => [...prev, ...newDrafts]);
    newDrafts.forEach((draft) => {
      void processItem(draft.id, draft.file);
    });
  };

  const readyItems = items.filter(
    (item) => item.status === "ready" && item.dataUrl && item.mime
  );
  const processingCount = items.filter(
    (item) => item.status === "processing"
  ).length;
  const errorCount = items.filter((item) => item.status === "error").length;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (saving || processingCount > 0 || readyItems.length === 0) return;
    setSaving(true);
    onSave({
      entryId,
      title: title.trim(),
      body: body.trim(),
      attachments: readyItems.map((item) => ({
        id: item.id,
        url: item.dataUrl!,
        mime: item.mime!,
        caption: item.caption.trim() || undefined,
      })),
    });
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-[#474329]/15 bg-[#FFFDF9] p-6 sm:p-8 shadow-sm space-y-5"
    >
      <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#474329]/10">
        <div>
          <span className="text-xs uppercase tracking-wider font-medium text-[#FC75B4]">
            {dayLabel} · Add Photographs
          </span>
          <p className="mt-0.5 text-xs text-[#6E694C]">
            Up to {MAX_IMAGES_PER_ENTRY} photos (JPEG, PNG, WebP, HEIC · max 25
            MB each). Resized to 2000px &amp; stripped of location metadata.
          </p>
        </div>

        <button
          type="button"
          onClick={onCancel}
          aria-label="Close photo uploader"
          className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[#6E694C] hover:bg-[#474329]/8"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <div>
        <label
          htmlFor="photo-entry-title"
          className="block text-xs font-medium text-[#595438]"
        >
          Moment title (optional)
        </label>
        <input
          id="photo-entry-title"
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g., Golden hour from the bridge"
          className="mt-1.5 w-full min-h-[44px] rounded-xl border border-[#474329]/15 bg-white px-4 text-base text-[#474329] placeholder:text-[#8C8668] focus:border-[#474329] focus:outline-none"
        />
      </div>

      <div>
        <label
          htmlFor="photo-entry-note"
          className="block text-xs font-medium text-[#595438]"
        >
          Short note (optional)
        </label>
        <input
          id="photo-entry-note"
          type="text"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="A few words to go with these frames"
          className="mt-1.5 w-full min-h-[44px] rounded-xl border border-[#474329]/15 bg-white px-4 text-base text-[#474329] placeholder:text-[#8C8668] focus:border-[#474329] focus:outline-none"
        />
      </div>

      <div>
        <label
          htmlFor={inputId}
          className="flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[#474329]/20 bg-[#F0E5DB] px-6 py-8 text-center cursor-pointer hover:border-[#474329]/45 transition-colors"
        >
          <ImagePlus className="h-6 w-6 text-[#474329]" aria-hidden="true" />
          <span className="text-sm font-medium text-[#474329]">
            Choose photographs
          </span>
          <span className="text-xs text-[#6E694C]">
            {items.length}/{MAX_IMAGES_PER_ENTRY} selected
          </span>
          <input
            id={inputId}
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif"
            onChange={handleFilesSelected}
            className="sr-only"
          />
        </label>

        {limitError ? (
          <p role="alert" className="mt-2 text-xs text-red-700">
            {limitError}
          </p>
        ) : null}
      </div>

      {items.length > 0 ? (
        <div className="space-y-3">
          {items.map((item) => (
            <div
              key={item.id}
              className="rounded-xl border border-[#474329]/10 bg-white p-3.5 flex flex-col sm:flex-row sm:items-center gap-3.5"
            >
              <div className="h-20 w-24 shrink-0 overflow-hidden rounded-lg bg-[#E6D9CC] flex items-center justify-center">
                {item.dataUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={item.dataUrl}
                    alt={item.caption || item.file.name}
                    className="h-full w-full object-cover"
                  />
                ) : item.status === "processing" ? (
                  <Loader2
                    className="h-5 w-5 animate-spin text-[#474329]"
                    aria-hidden="true"
                  />
                ) : (
                  <AlertCircle
                    className="h-5 w-5 text-red-700"
                    aria-hidden="true"
                  />
                )}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-xs font-medium text-[#474329]">
                    {item.file.name}
                  </p>
                  <span className="text-[11px] text-[#6E694C]">
                    {item.status === "processing"
                      ? `${item.progress}%`
                      : item.status === "ready"
                        ? "Processed"
                        : "Failed"}
                  </span>
                </div>

                {item.status === "processing" ? (
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#E6D9CC]">
                    <div
                      className="h-full bg-[#474329] transition-all duration-300"
                      style={{ width: `${item.progress}%` }}
                    />
                  </div>
                ) : null}

                {item.status === "error" ? (
                  <div className="mt-1.5 flex flex-wrap items-center gap-2">
                    <p role="alert" className="text-xs text-red-700">
                      {item.error}
                    </p>
                    <button
                      type="button"
                      onClick={() => void processItem(item.id, item.file)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#474329] underline"
                    >
                      <RotateCcw className="h-3 w-3" aria-hidden="true" />
                      Retry
                    </button>
                  </div>
                ) : (
                  <input
                    type="text"
                    value={item.caption}
                    onChange={(e) =>
                      setItems((prev) =>
                        prev.map((x) =>
                          x.id === item.id
                            ? { ...x, caption: e.target.value }
                            : x
                        )
                      )
                    }
                    placeholder="Add a caption..."
                    aria-label={`Caption for ${item.file.name}`}
                    className="mt-2 w-full min-h-[40px] rounded-lg border border-[#474329]/15 bg-[#F0E5DB] px-3 text-base sm:text-sm text-[#474329] placeholder:text-[#8C8668] focus:border-[#474329] focus:outline-none"
                  />
                )}
              </div>

              <button
                type="button"
                onClick={() =>
                  setItems((prev) => prev.filter((x) => x.id !== item.id))
                }
                aria-label={`Remove ${item.file.name}`}
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[#6E694C] hover:bg-red-50 hover:text-red-700 self-end sm:self-center"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      ) : null}

      {errorCount > 0 && readyItems.length > 0 ? (
        <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3.5 py-2.5">
          {errorCount} {errorCount === 1 ? "image" : "images"} failed to
          process. You can retry or remove failed files, or save the{" "}
          {readyItems.length} ready{" "}
          {readyItems.length === 1 ? "photo" : "photos"}.
        </p>
      ) : null}

      <div className="pt-2 border-t border-[#474329]/10 flex flex-wrap items-center justify-end gap-3">
        <button
          type="button"
          onClick={onCancel}
          className="min-h-[44px] rounded-full border border-[#474329]/20 px-5 text-sm font-medium text-[#474329] hover:bg-[#E6D9CC]"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={saving || processingCount > 0 || readyItems.length === 0}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#FC75B4] px-6 text-sm font-semibold text-[#2E2B1A] hover:bg-[#f55fa5] disabled:opacity-50 transition-colors"
        >
          <Check className="h-4 w-4" aria-hidden="true" />
          <span>
            {saving
              ? "Saving..."
              : processingCount > 0
                ? "Processing..."
                : `Save ${readyItems.length} ${
                    readyItems.length === 1 ? "Photo" : "Photos"
                  }`}
          </span>
        </button>
      </div>
    </form>
  );
}
