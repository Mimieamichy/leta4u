"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import {
  Check,
  ImagePlus,
  Loader2,
  Mic,
  Plus,
  RotateCcw,
  Square,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import {
  MAX_IMAGES_PER_ENTRY,
  processImageForUpload,
} from "@/lib/image-processing";
import {
  MAX_AUDIO_FILE_BYTES,
  MAX_RECORDING_SECONDS,
  useVoiceRecorder,
} from "@/hooks/useVoiceRecorder";

export type InlineBlock =
  | { id: string; kind: "text"; text: string }
  | {
      id: string;
      kind: "photo";
      attachmentId: string;
      url: string;
      mime: string;
      caption: string;
    }
  | {
      id: string;
      kind: "voice";
      attachmentId: string;
      url: string;
      mime: string;
      durationSec?: number;
    };

interface InlineDayPageEditorProps {
  dayLabel: string;
  initialEntryId?: string;
  initialTitle?: string;
  initialBlocks?: InlineBlock[];
  onSave: (payload: {
    entryId: string;
    title: string;
    body: string;
    photos: Array<{ id: string; url: string; mime: string; caption?: string }>;
    voice?: { id: string; url: string; mime: string; durationSec?: number };
    voices: Array<{
      id: string;
      url: string;
      mime: string;
      durationSec?: number;
    }>;
  }) => Promise<boolean | void> | boolean | void;
  onCancel: () => void;
}

const SUPPORTED_AUDIO_EXTS = [
  ".m4a",
  ".mp4",
  ".aac",
  ".mp3",
  ".webm",
  ".ogg",
  ".wav",
];
const SUPPORTED_AUDIO_MIMES = new Set([
  "audio/mp4",
  "audio/x-m4a",
  "audio/m4a",
  "audio/aac",
  "audio/mpeg",
  "audio/mp3",
  "audio/webm",
  "audio/ogg",
  "audio/wav",
  "audio/x-wav",
]);

function makeId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function formatTimer(totalSec: number): string {
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") resolve(reader.result);
      else reject(new Error("Could not read audio data."));
    };
    reader.onerror = () => reject(new Error("Could not read audio data."));
    reader.readAsDataURL(blob);
  });
}

export function InlineDayPageEditor({
  dayLabel,
  initialEntryId,
  initialTitle = "",
  initialBlocks,
  onSave,
  onCancel,
}: InlineDayPageEditorProps) {
  const photoInputId = useId();
  const audioInputId = useId();
  const [entryId] = useState(() => initialEntryId || makeId("entry"));
  const [title, setTitle] = useState(initialTitle);
  const [blocks, setBlocks] = useState<InlineBlock[]>(
    () =>
      initialBlocks && initialBlocks.length > 0
        ? initialBlocks
        : [{ id: makeId("blk"), kind: "text", text: "" }]
  );

  const cursorRef = useRef<{ blockId: string; offset: number }>({
    blockId: blocks[0]?.id ?? "",
    offset: 0,
  });

  const [fabOpen, setFabOpen] = useState(false);
  const [voiceModalOpen, setVoiceModalOpen] = useState(false);
  const [previewPhotoBlockId, setPreviewPhotoBlockId] = useState<string | null>(
    null
  );
  const [voiceTab, setVoiceTab] = useState<"record" | "upload">("record");
  const [processingPhoto, setProcessingPhoto] = useState(false);
  const [mediaError, setMediaError] = useState("");
  const [saving, setSaving] = useState(false);

  const recorder = useVoiceRecorder();
  const photoCount = blocks.filter((b) => b.kind === "photo").length;

  useEffect(() => {
    const hasContent =
      title.trim().length > 0 ||
      blocks.some((b) => b.kind !== "text" || b.text.trim().length > 0);
    if (!hasContent || saving) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [title, blocks, saving]);

  useEffect(() => {
    if (!previewPhotoBlockId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPreviewPhotoBlockId(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [previewPhotoBlockId]);

  const insertBlocksAtCursor = (inserted: InlineBlock[]) => {
    setBlocks((prev) => {
      const targetIndex = prev.findIndex(
        (b) => b.id === cursorRef.current.blockId && b.kind === "text"
      );
      const idx = targetIndex >= 0 ? targetIndex : prev.length - 1;
      const target = prev[idx];

      if (!target || target.kind !== "text") {
        return [
          ...prev,
          ...inserted,
          { id: makeId("blk"), kind: "text", text: "" },
        ];
      }

      const offset = Math.max(
        0,
        Math.min(cursorRef.current.offset, target.text.length)
      );
      const beforeText = target.text.slice(0, offset);
      const afterText = target.text.slice(offset);

      const nextBlockId = makeId("blk");
      cursorRef.current = { blockId: nextBlockId, offset: 0 };

      const replacement: InlineBlock[] = [
        { ...target, text: beforeText },
        ...inserted,
        { id: nextBlockId, kind: "text", text: afterText },
      ];

      return [...prev.slice(0, idx), ...replacement, ...prev.slice(idx + 1)];
    });
  };

  const handlePhotoPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    setFabOpen(false);
    if (files.length === 0) return;

    const remaining = MAX_IMAGES_PER_ENTRY - photoCount;
    if (remaining <= 0) {
      setMediaError(`Maximum ${MAX_IMAGES_PER_ENTRY} photos per page.`);
      return;
    }

    setMediaError("");
    setProcessingPhoto(true);
    try {
      const newPhotoBlocks: InlineBlock[] = [];
      for (const file of files.slice(0, remaining)) {
        const processed = await processImageForUpload(file);
        newPhotoBlocks.push({
          id: makeId("blk"),
          kind: "photo",
          attachmentId: makeId("att"),
          url: processed.dataUrl,
          mime: processed.mime,
          caption: "",
        });
      }
      if (newPhotoBlocks.length > 0) {
        insertBlocksAtCursor(newPhotoBlocks);
      }
    } catch (err) {
      setMediaError(
        err instanceof Error ? err.message : "Could not process selected photo."
      );
    } finally {
      setProcessingPhoto(false);
    }
  };

  const handleInsertRecordedVoice = async () => {
    if (!recorder.recorded) return;
    try {
      const url = await blobToDataUrl(recorder.recorded.blob);
      insertBlocksAtCursor([
        {
          id: makeId("blk"),
          kind: "voice",
          attachmentId: makeId("att"),
          url,
          mime: recorder.recorded.mime,
          durationSec: recorder.recorded.durationSec,
        },
      ]);
      recorder.discard();
      setVoiceModalOpen(false);
    } catch {
      setMediaError("Could not read recorded audio.");
    }
  };

  const handleAudioFileUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    const lower = file.name.toLowerCase();
    const validExt = SUPPORTED_AUDIO_EXTS.some((ext) => lower.endsWith(ext));
    const validMime = SUPPORTED_AUDIO_MIMES.has(file.type.toLowerCase());
    if (!validExt && !validMime) {
      setMediaError("Unsupported audio format.");
      return;
    }
    if (file.size === 0 || file.size > MAX_AUDIO_FILE_BYTES) {
      setMediaError("Audio file must be under 25 MB.");
      return;
    }

    setMediaError("");
    try {
      const dataUrl = await blobToDataUrl(file);
      const durationSec = await new Promise<number | undefined>((resolve) => {
        const audio = new Audio();
        audio.preload = "metadata";
        audio.onloadedmetadata = () =>
          resolve(
            Number.isFinite(audio.duration)
              ? Math.max(1, Math.round(audio.duration))
              : undefined
          );
        audio.onerror = () => resolve(undefined);
        audio.src = dataUrl;
      });
      insertBlocksAtCursor([
        {
          id: makeId("blk"),
          kind: "voice",
          attachmentId: makeId("att"),
          url: dataUrl,
          mime: file.type || "audio/mp4",
          durationSec,
        },
      ]);
      setVoiceModalOpen(false);
    } catch {
      setMediaError("Could not read audio file.");
    }
  };

  const removeBlock = (blockId: string) => {
    setBlocks((prev) => {
      const filtered = prev.filter((b) => b.id !== blockId);
      if (filtered.length === 0) {
        return [{ id: makeId("blk"), kind: "text", text: "" }];
      }
      // Merge adjacent text blocks cleanly when a media block between them is removed
      const merged: InlineBlock[] = [];
      for (const blk of filtered) {
        const last = merged[merged.length - 1];
        if (blk.kind === "text" && last && last.kind === "text") {
          merged[merged.length - 1] = {
            ...last,
            text: [last.text, blk.text].filter(Boolean).join("\n"),
          };
        } else {
          merged.push(blk);
        }
      }
      return merged;
    });
  };

  const hasContent =
    title.trim().length > 0 ||
    blocks.some((b) => b.kind !== "text" || b.text.trim().length > 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving || !hasContent || processingPhoto) return;
    setMediaError("");
    setSaving(true);

    const bodyParts: string[] = [];
    const photos: Array<{
      id: string;
      url: string;
      mime: string;
      caption?: string;
    }> = [];
    const voices: Array<{
      id: string;
      url: string;
      mime: string;
      durationSec?: number;
    }> = [];

    for (const block of blocks) {
      if (block.kind === "text") {
        if (block.text.trim()) bodyParts.push(block.text);
      } else if (block.kind === "photo") {
        bodyParts.push(`[[photo:${block.attachmentId}]]`);
        photos.push({
          id: block.attachmentId,
          url: block.url,
          mime: block.mime,
          caption: block.caption.trim() || undefined,
        });
      } else if (block.kind === "voice") {
        bodyParts.push(`[[voice:${block.attachmentId}]]`);
        voices.push({
          id: block.attachmentId,
          url: block.url,
          mime: block.mime,
          durationSec: block.durationSec,
        });
      }
    }

    try {
      const result = await onSave({
        entryId,
        title: title.trim(),
        body: bodyParts.join("\n\n"),
        photos,
        voice: voices[0],
        voices,
      });
      if (result === false) {
        setMediaError("Could not save changes. Please try again.");
        setSaving(false);
      }
    } catch {
      setMediaError("Could not save changes. Please try again.");
      setSaving(false);
    }
  };

  const previewBlock = blocks.find(
    (b): b is Extract<InlineBlock, { kind: "photo" }> =>
      b.id === previewPhotoBlockId && b.kind === "photo"
  );

  return (
    <div className="relative">
      <form
        onSubmit={handleSubmit}
        className="rounded-3xl border border-[#474329]/15 bg-[#FFFDF9] p-6 sm:p-9 shadow-md space-y-5"
      >
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#474329]/10">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#474329]">
            {dayLabel} · Writing Page
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                recorder.discard();
                onCancel();
              }}
              className="min-h-[38px] rounded-full border border-[#474329]/20 bg-white px-4 text-xs font-medium text-[#474329] hover:bg-[#E6D9CC]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!hasContent || saving || processingPhoto}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[#FC75B4] px-4 text-xs font-semibold text-[#2E2B1A] hover:bg-[#f55fa5] disabled:opacity-50"
            >
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{saving ? "Saving..." : "Save"}</span>
            </button>
          </div>
        </div>

        {/* Optional Title */}
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Title (optional)..."
          aria-label="Entry title"
          className="w-full bg-transparent font-serif text-2xl sm:text-3xl text-[#474329] placeholder:text-[#8C8668] focus:outline-none"
        />

        {processingPhoto ? (
          <div className="inline-flex items-center gap-2 text-xs text-[#474329]">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>Processing photograph...</span>
          </div>
        ) : null}

        {mediaError ? (
          <p role="alert" className="text-xs text-red-700">
            {mediaError}
          </p>
        ) : null}

        {/* Continuous Inline Blocks (Text + Tiny Photo Icons + Voice in cursor order) */}
        <div className="space-y-4">
          {blocks.map((block, index) => {
            if (block.kind === "text") {
              return (
                <textarea
                  key={block.id}
                  rows={index === 0 && blocks.length === 1 ? 8 : 3}
                  value={block.text}
                  onFocus={(e) => {
                    cursorRef.current = {
                      blockId: block.id,
                      offset: e.currentTarget.selectionStart ?? block.text.length,
                    };
                  }}
                  onClick={(e) => {
                    cursorRef.current = {
                      blockId: block.id,
                      offset: e.currentTarget.selectionStart ?? block.text.length,
                    };
                  }}
                  onKeyUp={(e) => {
                    cursorRef.current = {
                      blockId: block.id,
                      offset: e.currentTarget.selectionStart ?? block.text.length,
                    };
                  }}
                  onChange={(e) => {
                    const val = e.target.value;
                    cursorRef.current = {
                      blockId: block.id,
                      offset: e.currentTarget.selectionStart ?? val.length,
                    };
                    setBlocks((prev) =>
                      prev.map((b) =>
                        b.id === block.id && b.kind === "text"
                          ? { ...b, text: val }
                          : b
                      )
                    );
                  }}
                  placeholder={
                    index === 0
                      ? "Start writing... tap + anytime to insert an image or voice note right at your cursor."
                      : "Continue writing..."
                  }
                  className="w-full resize-y bg-transparent font-serif text-lg sm:text-[19px] leading-[1.75] text-[#474329] placeholder:text-[#8C8668] focus:outline-none"
                />
              );
            }

            if (block.kind === "photo") {
              return (
                <div
                  key={block.id}
                  className="inline-flex items-center gap-2 rounded-full border border-[#FC75B4] bg-[#FC75B4]/15 pl-1.5 pr-2 py-1 mr-2 max-w-full"
                >
                  <button
                    type="button"
                    onClick={() => setPreviewPhotoBlockId(block.id)}
                    aria-label={`View full image${
                      block.caption ? `: ${block.caption}` : ""
                    }`}
                    className="inline-flex items-center gap-2 text-left rounded-full focus-visible:outline-2 focus-visible:outline-[#474329]"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={block.url}
                      alt={block.caption || "Inline photograph"}
                      className="h-9 w-9 rounded-full object-cover border border-[#474329]/15 shrink-0"
                    />
                    <span className="text-xs font-medium text-[#474329] truncate max-w-[160px]">
                      {block.caption || "Photo · tap to view"}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => removeBlock(block.id)}
                    aria-label="Remove inline photograph"
                    className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[#6E694C] hover:bg-red-50 hover:text-red-700 shrink-0"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              );
            }

            return (
              <div
                key={block.id}
                className="flex items-center gap-3 rounded-2xl border border-[#474329]/12 bg-[#F0E5DB] p-3.5 max-w-xl"
              >
                <audio
                  controls
                  preload="metadata"
                  src={block.url}
                  className="flex-1"
                />
                <button
                  type="button"
                  onClick={() => removeBlock(block.id)}
                  aria-label="Remove inline voice note"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[#6E694C] hover:bg-red-50 hover:text-red-700"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            );
          })}
        </div>
      </form>

      {/* Hidden file input for inline image insertion */}
      <input
        id={photoInputId}
        type="file"
        multiple
        accept="image/jpeg,image/png,image/webp,image/gif,image/avif,image/heic,image/heif,.heic,.heif"
        onChange={(e) => void handlePhotoPick(e)}
        className="sr-only"
      />

      {/* Floating + Menu (Choose Image or Voice Note at Cursor) */}
      <div className="fixed bottom-24 md:bottom-8 right-5 sm:right-8 z-40 flex flex-col items-end gap-2.5">
        {fabOpen ? (
          <div className="flex flex-col items-end gap-2">
            <label
              htmlFor={photoInputId}
              className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full bg-[#FC75B4] px-4 text-sm font-semibold text-[#2E2B1A] shadow-lg hover:bg-[#f55fa5] transition-colors"
            >
              <ImagePlus className="h-4 w-4" aria-hidden="true" />
              <span>Insert Image</span>
            </label>
            <button
              type="button"
              onClick={() => {
                setFabOpen(false);
                setVoiceModalOpen(true);
              }}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#FC75B4] px-4 text-sm font-semibold text-[#2E2B1A] shadow-lg hover:bg-[#f55fa5] transition-colors"
            >
              <Mic className="h-4 w-4" aria-hidden="true" />
              <span>Insert Voice Note</span>
            </button>
          </div>
        ) : null}

        <button
          type="button"
          onClick={() => setFabOpen((prev) => !prev)}
          aria-expanded={fabOpen}
          aria-label="Insert image or voice note at cursor"
          className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-[#FC75B4] text-[#2E2B1A] shadow-xl hover:bg-[#f55fa5] active:scale-95 transition-all"
        >
          {fabOpen ? (
            <X className="h-6 w-6" aria-hidden="true" />
          ) : (
            <Plus className="h-6 w-6" aria-hidden="true" />
          )}
        </button>
      </div>

      {/* Full Image Preview Modal for tiny inline photo icons */}
      {previewBlock ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Full photograph preview"
          onClick={() => setPreviewPhotoBlockId(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2E2B1A]/85 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl rounded-3xl border border-white/15 bg-[#F0E5DB] p-4 sm:p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#474329]">
                Photo Preview
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    removeBlock(previewBlock.id);
                    setPreviewPhotoBlockId(null);
                  }}
                  aria-label="Remove this photo"
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-red-200 bg-white px-3 text-xs font-medium text-red-700 hover:bg-red-50"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Remove</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewPhotoBlockId(null)}
                  aria-label="Close photo preview"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#FC75B4] text-[#2E2B1A] hover:bg-[#f55fa5]"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={previewBlock.url}
              alt={previewBlock.caption || "Full photograph"}
              className="max-h-[65dvh] w-full object-contain rounded-2xl bg-[#2E2B1A]/5"
            />
            <input
              type="text"
              value={previewBlock.caption}
              onChange={(e) => {
                const val = e.target.value;
                setBlocks((prev) =>
                  prev.map((b) =>
                    b.id === previewBlock.id && b.kind === "photo"
                      ? { ...b, caption: val }
                      : b
                  )
                );
              }}
              placeholder="Add a caption (optional)..."
              className="w-full min-h-[44px] rounded-xl border border-[#474329]/15 bg-white px-4 text-base sm:text-sm text-[#474329] placeholder:text-[#8C8668] focus:outline-none"
            />
          </div>
        </div>
      ) : null}

      {/* Inline Voice Note Picker Modal */}
      {voiceModalOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Insert voice note at cursor"
          onClick={() => {
            recorder.discard();
            setVoiceModalOpen(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2E2B1A]/70 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl border border-[#474329]/15 bg-[#F0E5DB] p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-2xl text-[#474329]">
                Insert Voice Note
              </h3>
              <button
                type="button"
                onClick={() => {
                  recorder.discard();
                  setVoiceModalOpen(false);
                }}
                aria-label="Close voice note modal"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[#6E694C] hover:bg-[#474329]/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 rounded-xl bg-[#E6D9CC] p-1">
              <button
                type="button"
                onClick={() => setVoiceTab("record")}
                className={`min-h-[40px] rounded-lg text-xs font-semibold ${
                  voiceTab === "record"
                    ? "bg-[#FC75B4] text-[#2E2B1A]"
                    : "text-[#474329]"
                }`}
              >
                Record
              </button>
              <button
                type="button"
                onClick={() => setVoiceTab("upload")}
                className={`min-h-[40px] rounded-lg text-xs font-semibold ${
                  voiceTab === "upload"
                    ? "bg-[#FC75B4] text-[#2E2B1A]"
                    : "text-[#474329]"
                }`}
              >
                Upload Audio
              </button>
            </div>

            {voiceTab === "record" ? (
              <div className="rounded-2xl bg-white p-5 text-center space-y-3">
                {recorder.status === "idle" ? (
                  <button
                    type="button"
                    onClick={() => void recorder.startRecording()}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#FC75B4] px-6 text-sm font-semibold text-[#2E2B1A]"
                  >
                    <Mic className="h-4 w-4" />
                    <span>Start Recording</span>
                  </button>
                ) : null}

                {recorder.status === "requesting_permission" ? (
                  <p className="text-xs text-[#595438]">
                    Requesting microphone access...
                  </p>
                ) : null}

                {recorder.status === "recording" ? (
                  <div className="space-y-3">
                    <p className="font-mono text-2xl text-[#474329]">
                      {formatTimer(recorder.elapsedSec)} /{" "}
                      {formatTimer(MAX_RECORDING_SECONDS)}
                    </p>
                    <button
                      type="button"
                      onClick={recorder.stopRecording}
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-red-700 px-5 text-xs font-semibold text-white"
                    >
                      <Square className="h-3.5 w-3.5 fill-current" />
                      <span>Stop</span>
                    </button>
                  </div>
                ) : null}

                {recorder.status === "preview" && recorder.recorded ? (
                  <div className="space-y-3">
                    <audio
                      controls
                      preload="metadata"
                      src={recorder.recorded.objectUrl}
                      className="w-full"
                    />
                    <div className="flex justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => void recorder.startRecording()}
                        className="inline-flex min-h-[40px] items-center gap-1 rounded-full border border-[#474329]/20 px-3 text-xs font-medium text-[#474329]"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Re-record
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleInsertRecordedVoice()}
                        className="inline-flex min-h-[40px] items-center gap-1 rounded-full bg-[#FC75B4] px-4 text-xs font-semibold text-[#2E2B1A]"
                      >
                        <Check className="h-3.5 w-3.5" />
                        Insert at Cursor
                      </button>
                    </div>
                  </div>
                ) : null}

                {recorder.status === "error" ? (
                  <p className="text-xs text-red-700">{recorder.error}</p>
                ) : null}
              </div>
            ) : (
              <div className="rounded-2xl bg-white p-5 text-center">
                <label
                  htmlFor={audioInputId}
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full bg-[#FC75B4] px-5 text-xs font-semibold text-[#2E2B1A]"
                >
                  <Upload className="h-4 w-4" />
                  <span>Choose Audio File</span>
                  <input
                    id={audioInputId}
                    type="file"
                    accept="audio/mp4,audio/x-m4a,audio/aac,audio/mpeg,audio/webm,audio/ogg,audio/wav,.m4a,.mp3,.aac,.ogg,.wav,.webm"
                    onChange={(e) => void handleAudioFileUpload(e)}
                    className="sr-only"
                  />
                </label>
              </div>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
