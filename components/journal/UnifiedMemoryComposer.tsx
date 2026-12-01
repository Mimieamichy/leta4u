"use client";

import React, { useEffect, useId, useState } from "react";
import {
  AlertCircle,
  Check,
  Feather,
  ImagePlus,
  Loader2,
  Mic,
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

interface UnifiedMemoryComposerProps {
  dayLabel: string;
  onSave: (payload: {
    entryId: string;
    title: string;
    body: string;
    photos: Array<{ id: string; url: string; mime: string; caption?: string }>;
    voice?: { id: string; url: string; mime: string; durationSec?: number };
  }) => void;
  onCancel: () => void;
}

function makeClientId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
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

export function UnifiedMemoryComposer({
  dayLabel,
  onSave,
  onCancel,
}: UnifiedMemoryComposerProps) {
  const photoInputId = useId();
  const audioInputId = useId();
  const [entryId] = useState(() => makeClientId("entry"));
  const [voiceAttId] = useState(() => makeClientId("att"));

  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [photos, setPhotos] = useState<DraftPhotoItem[]>([]);
  const [photoLimitError, setPhotoLimitError] = useState("");

  const [audioMode, setAudioMode] = useState<"record" | "upload">("record");
  const [uploadedAudio, setUploadedAudio] = useState<{
    name: string;
    dataUrl: string;
    mime: string;
    durationSec?: number;
  } | null>(null);
  const [audioError, setAudioError] = useState("");
  const [saving, setSaving] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  const recorder = useVoiceRecorder();

  const isDirty =
    title.trim().length > 0 ||
    body.trim().length > 0 ||
    photos.length > 0 ||
    recorder.status === "preview" ||
    recorder.status === "recording" ||
    uploadedAudio !== null;

  useEffect(() => {
    if (!isDirty || saving) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [isDirty, saving]);

  const processPhoto = async (id: string, file: File) => {
    setPhotos((prev) =>
      prev.map((p) =>
        p.id === id ? { ...p, status: "processing", progress: 35, error: undefined } : p
      )
    );
    try {
      const processed = await processImageForUpload(file);
      setPhotos((prev) =>
        prev.map((p) =>
          p.id === id
            ? {
                ...p,
                status: "ready",
                progress: 100,
                dataUrl: processed.dataUrl,
                mime: processed.mime,
                error: undefined,
              }
            : p
        )
      );
    } catch (err) {
      setPhotos((prev) =>
        prev.map((p) =>
          p.id === id
            ? {
                ...p,
                status: "error",
                progress: 0,
                error: err instanceof Error ? err.message : "Failed to process.",
              }
            : p
        )
      );
    }
  };

  const handlePhotosSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (fileList.length === 0) return;

    const remaining = MAX_IMAGES_PER_ENTRY - photos.length;
    if (remaining <= 0) {
      setPhotoLimitError(`Limit ${MAX_IMAGES_PER_ENTRY} photos per memory.`);
      return;
    }
    const accepted = fileList.slice(0, remaining);
    setPhotoLimitError(
      fileList.length > remaining
        ? `Only ${remaining} more ${remaining === 1 ? "photo" : "photos"} added.`
        : ""
    );

    const drafts: DraftPhotoItem[] = accepted.map((file) => ({
      id: makeClientId("att"),
      file,
      caption: "",
      status: "processing",
      progress: 15,
    }));
    setPhotos((prev) => [...prev, ...drafts]);
    drafts.forEach((d) => void processPhoto(d.id, d.file));
  };

  const handleAudioSelected = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    const lower = file.name.toLowerCase();
    const validExt = SUPPORTED_AUDIO_EXTS.some((ext) => lower.endsWith(ext));
    const validMime = SUPPORTED_AUDIO_MIMES.has(file.type.toLowerCase());
    if (!validExt && !validMime) {
      setAudioError("Unsupported audio format. Use M4A, MP3, AAC, WebM, OGG, or WAV.");
      return;
    }
    if (file.size === 0 || file.size > MAX_AUDIO_FILE_BYTES) {
      setAudioError("Audio file must be between 1 byte and 25 MB.");
      return;
    }

    setAudioError("");
    try {
      const dataUrl = await blobToDataUrl(file);
      let durationSec: number | undefined;
      try {
        durationSec = await new Promise<number | undefined>((resolve) => {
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
      } catch {
        durationSec = undefined;
      }
      setUploadedAudio({
        name: file.name,
        dataUrl,
        mime: file.type || "audio/mp4",
        durationSec,
      });
    } catch {
      setAudioError("Could not read selected audio file.");
    }
  };

  const readyPhotos = photos.filter(
    (p) => p.status === "ready" && p.dataUrl && p.mime
  );
  const processingPhotos = photos.filter((p) => p.status === "processing").length;
  const hasVoiceReady =
    (audioMode === "record" &&
      recorder.status === "preview" &&
      recorder.recorded !== null) ||
    (audioMode === "upload" && uploadedAudio !== null);

  const canSave =
    !saving &&
    processingPhotos === 0 &&
    recorder.status !== "recording" &&
    (title.trim().length > 0 ||
      body.trim().length > 0 ||
      readyPhotos.length > 0 ||
      hasVoiceReady);

  const handleRequestCancel = () => {
    if (isDirty && !confirmDiscard) {
      setConfirmDiscard(true);
      return;
    }
    recorder.discard();
    onCancel();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSave) return;
    setSaving(true);

    try {
      let voicePayload:
        | { id: string; url: string; mime: string; durationSec?: number }
        | undefined;

      if (audioMode === "record" && recorder.recorded) {
        const url = await blobToDataUrl(recorder.recorded.blob);
        voicePayload = {
          id: voiceAttId,
          url,
          mime: recorder.recorded.mime,
          durationSec: recorder.recorded.durationSec,
        };
      } else if (audioMode === "upload" && uploadedAudio) {
        voicePayload = {
          id: voiceAttId,
          url: uploadedAudio.dataUrl,
          mime: uploadedAudio.mime,
          durationSec: uploadedAudio.durationSec,
        };
      }

      onSave({
        entryId,
        title: title.trim(),
        body,
        photos: readyPhotos.map((p) => ({
          id: p.id,
          url: p.dataUrl!,
          mime: p.mime!,
          caption: p.caption.trim() || undefined,
        })),
        voice: voicePayload,
      });
    } catch {
      setAudioError("Could not prepare audio for saving. Please retry.");
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-3xl border border-[#474329]/15 bg-[#FFFDF9] p-6 sm:p-8 shadow-md space-y-6"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2 pb-4 border-b border-[#474329]/10">
        <div className="flex items-center gap-2 text-xs">
          <Feather className="h-3.5 w-3.5 text-[#FC75B4]" aria-hidden="true" />
          <span className="uppercase tracking-wider font-semibold text-[#474329]">
            {dayLabel} · Add Memory
          </span>
          {isDirty ? (
            <span className="rounded-full bg-[#FC75B4]/25 border border-[#FC75B4]/50 px-2.5 py-0.5 text-[11px] font-semibold text-[#474329]">
              Unsaved
            </span>
          ) : null}
        </div>
        <button
          type="button"
          onClick={handleRequestCancel}
          aria-label="Close memory composer"
          className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[#6E694C] hover:bg-[#474329]/8 hover:text-[#474329]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Written Note Section */}
      <div className="space-y-3">
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Title (optional)..."
          aria-label="Memory title"
          className="w-full bg-transparent font-serif text-2xl sm:text-3xl text-[#474329] placeholder:text-[#8C8668] focus:outline-none border-b border-transparent focus:border-[#474329]/20 pb-1.5"
        />
        <textarea
          rows={5}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Write what happened, how it felt, or what you want to remember..."
          aria-label="Written memory"
          className="w-full resize-y bg-transparent font-serif text-lg sm:text-[19px] leading-[1.7] text-[#474329] placeholder:text-[#8C8668] focus:outline-none"
        />
      </div>

      {/* Photos Section */}
      <div className="rounded-2xl border border-[#474329]/10 bg-[#F0E5DB]/55 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#474329]">
            Photographs ({photos.length}/{MAX_IMAGES_PER_ENTRY})
          </span>
          <label
            htmlFor={photoInputId}
            className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-full bg-[#FC75B4] px-4 text-xs font-semibold text-[#2E2B1A] hover:bg-[#f55fa5] transition-colors"
          >
            <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Add Photos</span>
            <input
              id={photoInputId}
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif"
              onChange={handlePhotosSelected}
              className="sr-only"
            />
          </label>
        </div>

        {photoLimitError ? (
          <p role="alert" className="text-xs text-red-700">
            {photoLimitError}
          </p>
        ) : null}

        {photos.length > 0 ? (
          <div className="space-y-2.5">
            {photos.map((item) => (
              <div
                key={item.id}
                className="rounded-xl border border-[#474329]/10 bg-white p-3 flex items-center gap-3"
              >
                <div className="h-14 w-16 shrink-0 overflow-hidden rounded-lg bg-[#E6D9CC] flex items-center justify-center">
                  {item.dataUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.dataUrl}
                      alt={item.caption || item.file.name}
                      className="h-full w-full object-cover"
                    />
                  ) : item.status === "processing" ? (
                    <Loader2 className="h-4 w-4 animate-spin text-[#474329]" />
                  ) : (
                    <AlertCircle className="h-4 w-4 text-red-700" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  {item.status === "error" ? (
                    <div className="flex items-center gap-2 text-xs text-red-700">
                      <span className="truncate">{item.error}</span>
                      <button
                        type="button"
                        onClick={() => void processPhoto(item.id, item.file)}
                        className="underline font-medium shrink-0"
                      >
                        Retry
                      </button>
                    </div>
                  ) : (
                    <input
                      type="text"
                      value={item.caption}
                      onChange={(e) =>
                        setPhotos((prev) =>
                          prev.map((x) =>
                            x.id === item.id
                              ? { ...x, caption: e.target.value }
                              : x
                          )
                        )
                      }
                      placeholder="Caption (optional)..."
                      className="w-full min-h-[38px] rounded-lg border border-[#474329]/15 bg-[#F0E5DB]/50 px-3 text-base sm:text-xs text-[#474329] placeholder:text-[#8C8668] focus:outline-none"
                    />
                  )}
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setPhotos((prev) => prev.filter((x) => x.id !== item.id))
                  }
                  aria-label={`Remove ${item.file.name}`}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[#6E694C] hover:bg-red-50 hover:text-red-700"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        ) : null}
      </div>

      {/* Voice Note Section */}
      <div className="rounded-2xl border border-[#474329]/10 bg-[#F0E5DB]/55 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#474329]">
            Voice Note (Optional)
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setAudioMode("record")}
              className={`min-h-[36px] rounded-full px-3 text-xs font-semibold transition-colors ${
                audioMode === "record"
                  ? "bg-[#FC75B4] text-[#2E2B1A]"
                  : "bg-white text-[#474329] border border-[#474329]/15"
              }`}
            >
              Record
            </button>
            <button
              type="button"
              onClick={() => setAudioMode("upload")}
              className={`min-h-[36px] rounded-full px-3 text-xs font-semibold transition-colors ${
                audioMode === "upload"
                  ? "bg-[#FC75B4] text-[#2E2B1A]"
                  : "bg-white text-[#474329] border border-[#474329]/15"
              }`}
            >
              Upload Audio
            </button>
          </div>
        </div>

        {audioMode === "record" ? (
          <div className="flex flex-col items-center gap-3 py-2 text-center">
            {recorder.status === "idle" ? (
              <button
                type="button"
                onClick={() => void recorder.startRecording()}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#FC75B4] px-5 text-xs font-semibold text-[#2E2B1A] hover:bg-[#f55fa5]"
              >
                <Mic className="h-4 w-4" aria-hidden="true" />
                <span>Start Recording</span>
              </button>
            ) : null}

            {recorder.status === "requesting_permission" ? (
              <p className="text-xs text-[#595438]">
                Requesting microphone access...
              </p>
            ) : null}

            {recorder.status === "recording" ? (
              <div className="flex items-center gap-3">
                <span className="font-mono text-lg text-[#474329]">
                  {formatTimer(recorder.elapsedSec)} /{" "}
                  {formatTimer(MAX_RECORDING_SECONDS)}
                </span>
                <button
                  type="button"
                  onClick={recorder.stopRecording}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full bg-red-700 px-4 text-xs font-semibold text-white"
                >
                  <Square className="h-3.5 w-3.5 fill-current" />
                  <span>Stop</span>
                </button>
              </div>
            ) : null}

            {recorder.status === "preview" && recorder.recorded ? (
              <div className="w-full space-y-2">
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
                    className="inline-flex min-h-[38px] items-center gap-1 rounded-full border border-[#474329]/20 bg-white px-3 text-xs font-medium text-[#474329]"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Re-record
                  </button>
                  <button
                    type="button"
                    onClick={recorder.discard}
                    className="inline-flex min-h-[38px] items-center gap-1 rounded-full border border-red-200 bg-white px-3 text-xs font-medium text-red-700"
                  >
                    <Trash2 className="h-3 w-3" />
                    Remove
                  </button>
                </div>
              </div>
            ) : null}

            {recorder.status === "error" ? (
              <p className="text-xs text-red-700">{recorder.error}</p>
            ) : null}
          </div>
        ) : (
          <div className="space-y-2">
            <label
              htmlFor={audioInputId}
              className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-full bg-[#FC75B4] px-4 text-xs font-semibold text-[#2E2B1A] hover:bg-[#f55fa5]"
            >
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {uploadedAudio ? uploadedAudio.name : "Choose Audio File"}
              </span>
              <input
                id={audioInputId}
                type="file"
                accept="audio/mp4,audio/x-m4a,audio/aac,audio/mpeg,audio/webm,audio/ogg,audio/wav,.m4a,.mp3,.aac,.ogg,.wav,.webm"
                onChange={(e) => void handleAudioSelected(e)}
                className="sr-only"
              />
            </label>
            {uploadedAudio ? (
              <audio
                controls
                preload="metadata"
                src={uploadedAudio.dataUrl}
                className="w-full"
              />
            ) : null}
            {audioError ? (
              <p className="text-xs text-red-700">{audioError}</p>
            ) : null}
          </div>
        )}
      </div>

      {/* Unsaved-changes discard warning */}
      {confirmDiscard ? (
        <div
          role="alertdialog"
          className="rounded-xl border border-amber-300 bg-amber-50 p-3.5 flex flex-wrap items-center justify-between gap-2"
        >
          <span className="text-xs text-[#474329]">
            Discard this unsaved memory?
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setConfirmDiscard(false)}
              className="min-h-[36px] rounded-full border border-[#474329]/20 bg-white px-3 text-xs font-medium"
            >
              Keep
            </button>
            <button
              type="button"
              onClick={() => {
                recorder.discard();
                onCancel();
              }}
              className="min-h-[36px] rounded-full bg-red-700 px-3 text-xs font-medium text-white"
            >
              Discard
            </button>
          </div>
        </div>
      ) : null}

      {/* Actions */}
      <div className="pt-2 border-t border-[#474329]/10 flex justify-end gap-3">
        <button
          type="button"
          onClick={handleRequestCancel}
          className="min-h-[44px] rounded-full border border-[#474329]/20 bg-white px-5 text-sm font-medium text-[#474329] hover:bg-[#E6D9CC]"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={!canSave}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#FC75B4] px-6 text-sm font-semibold text-[#2E2B1A] hover:bg-[#f55fa5] disabled:opacity-50 transition-colors"
        >
          <Check className="h-4 w-4" aria-hidden="true" />
          <span>{saving ? "Saving..." : "Save Memory"}</span>
        </button>
      </div>
    </form>
  );
}
