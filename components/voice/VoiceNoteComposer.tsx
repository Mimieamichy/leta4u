"use client";

import React, { useId, useState } from "react";
import {
  AlertCircle,
  Check,
  Mic,
  RotateCcw,
  Square,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import {
  MAX_AUDIO_FILE_BYTES,
  MAX_RECORDING_SECONDS,
  useVoiceRecorder,
} from "@/hooks/useVoiceRecorder";

const SUPPORTED_AUDIO_EXTS = [".m4a", ".mp4", ".aac", ".mp3", ".webm", ".ogg", ".wav"];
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

interface VoiceNoteComposerProps {
  dayLabel: string;
  onSave: (payload: {
    entryId: string;
    title: string;
    body: string;
    attachment: {
      id: string;
      url: string;
      mime: string;
      durationSec?: number;
    };
  }) => void;
  onCancel: () => void;
}

export function VoiceNoteComposer({
  dayLabel,
  onSave,
  onCancel,
}: VoiceNoteComposerProps) {
  const fileInputId = useId();
  const [entryId] = useState(() => makeClientId("entry"));
  const [attachmentId] = useState(() => makeClientId("att"));
  const [mode, setMode] = useState<"record" | "upload">("record");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [uploadedAudio, setUploadedAudio] = useState<{
    name: string;
    dataUrl: string;
    mime: string;
    durationSec?: number;
  } | null>(null);
  const [uploadError, setUploadError] = useState("");
  const [saving, setSaving] = useState(false);

  const recorder = useVoiceRecorder();

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    const lower = file.name.toLowerCase();
    const validExt = SUPPORTED_AUDIO_EXTS.some((ext) => lower.endsWith(ext));
    const validMime = SUPPORTED_AUDIO_MIMES.has(file.type.toLowerCase());

    if (!validExt && !validMime) {
      setUploadError(
        `"${file.name}" is not a supported audio format. Use M4A, MP4, AAC, MP3, WebM, OGG, or WAV.`
      );
      return;
    }

    if (file.size === 0) {
      setUploadError(`"${file.name}" is empty.`);
      return;
    }

    if (file.size > MAX_AUDIO_FILE_BYTES) {
      setUploadError(`"${file.name}" exceeds the 25 MB file size limit.`);
      return;
    }

    setUploadError("");
    try {
      const dataUrl = await blobToDataUrl(file);
      let durationSec: number | undefined;
      try {
        durationSec = await new Promise<number | undefined>((resolve) => {
          const audio = new Audio();
          audio.preload = "metadata";
          audio.onloadedmetadata = () => {
            resolve(
              Number.isFinite(audio.duration)
                ? Math.max(1, Math.round(audio.duration))
                : undefined
            );
          };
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
      setUploadError("Could not read the selected audio file.");
    }
  };

  const canSave =
    !saving &&
    ((mode === "record" && recorder.status === "preview" && recorder.recorded) ||
      (mode === "upload" && uploadedAudio !== null));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSave) return;
    setSaving(true);

    try {
      if (mode === "record" && recorder.recorded) {
        const dataUrl = await blobToDataUrl(recorder.recorded.blob);
        onSave({
          entryId,
          title: title.trim() || "Voice Note",
          body: body.trim(),
          attachment: {
            id: attachmentId,
            url: dataUrl,
            mime: recorder.recorded.mime,
            durationSec: recorder.recorded.durationSec,
          },
        });
      } else if (mode === "upload" && uploadedAudio) {
        onSave({
          entryId,
          title:
            title.trim() ||
            uploadedAudio.name.replace(/\.[^.]+$/, "") ||
            "Voice Note",
          body: body.trim(),
          attachment: {
            id: attachmentId,
            url: uploadedAudio.dataUrl,
            mime: uploadedAudio.mime,
            durationSec: uploadedAudio.durationSec,
          },
        });
      }
    } catch {
      setUploadError("Failed to prepare audio for saving. Please retry.");
      setSaving(false);
    }
  };

  const handleClose = () => {
    recorder.discard();
    onCancel();
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-[#474329]/15 bg-[#FFFDF9] p-6 sm:p-8 shadow-sm space-y-5"
    >
      <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#474329]/10">
        <div>
          <span className="text-xs uppercase tracking-wider font-medium text-[#FC75B4]">
            {dayLabel} · Add Voice Note
          </span>
          <p className="mt-0.5 text-xs text-[#6E694C]">
            Record up to 10 minutes or upload M4A, MP3, AAC, WebM, OGG, or WAV
            (max 25 MB).
          </p>
        </div>

        <button
          type="button"
          onClick={handleClose}
          aria-label="Close voice note composer"
          className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[#6E694C] hover:bg-[#474329]/8"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Mode Switch */}
      <div className="grid grid-cols-2 gap-2 rounded-xl bg-[#E6D9CC] p-1">
        <button
          type="button"
          onClick={() => setMode("record")}
          aria-pressed={mode === "record"}
          className={`min-h-[44px] rounded-lg text-xs sm:text-sm font-medium transition-colors ${
            mode === "record"
              ? "bg-[#474329] text-[#F0E5DB]"
              : "text-[#595438] hover:text-[#474329]"
          }`}
        >
          Record Microphone
        </button>
        <button
          type="button"
          onClick={() => setMode("upload")}
          aria-pressed={mode === "upload"}
          className={`min-h-[44px] rounded-lg text-xs sm:text-sm font-medium transition-colors ${
            mode === "upload"
              ? "bg-[#474329] text-[#F0E5DB]"
              : "text-[#595438] hover:text-[#474329]"
          }`}
        >
          Upload Audio File
        </button>
      </div>

      {/* Title & Optional Note */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label
            htmlFor="voice-title"
            className="block text-xs font-medium text-[#595438]"
          >
            Recording title
          </label>
          <input
            id="voice-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Walk home under streetlamps"
            className="mt-1.5 w-full min-h-[44px] rounded-xl border border-[#474329]/15 bg-white px-4 text-base text-[#474329] placeholder:text-[#8C8668] focus:border-[#474329] focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="voice-note"
            className="block text-xs font-medium text-[#595438]"
          >
            Short context (optional)
          </label>
          <input
            id="voice-note"
            type="text"
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Where or when you recorded this"
            className="mt-1.5 w-full min-h-[44px] rounded-xl border border-[#474329]/15 bg-white px-4 text-base text-[#474329] placeholder:text-[#8C8668] focus:border-[#474329] focus:outline-none"
          />
        </div>
      </div>

      {/* Record Mode */}
      {mode === "record" ? (
        <div className="rounded-2xl border border-[#474329]/12 bg-[#F0E5DB] p-6 text-center space-y-4">
          {recorder.status === "idle" ? (
            <>
              <p className="text-sm text-[#595438]">
                Microphone permission is requested only when you tap Record.
              </p>
              <button
                type="button"
                onClick={() => void recorder.startRecording()}
                className="inline-flex min-h-[48px] items-center gap-2.5 rounded-full bg-[#FC75B4] px-7 text-sm font-semibold text-[#2E2B1A] hover:bg-[#f55fa5] transition-colors"
              >
                <Mic className="h-4 w-4" aria-hidden="true" />
                <span>Start Recording</span>
              </button>
            </>
          ) : null}

          {recorder.status === "requesting_permission" ? (
            <p role="status" className="text-sm text-[#595438]">
              Waiting for microphone permission...
            </p>
          ) : null}

          {recorder.status === "recording" ? (
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 rounded-full bg-red-50 border border-red-200 px-4 py-1.5 text-xs font-medium text-red-700">
                <span className="h-2.5 w-2.5 rounded-full bg-red-600 animate-pulse" />
                <span>Recording</span>
              </div>

              <p className="font-mono text-3xl text-[#474329]">
                {formatTimer(recorder.elapsedSec)}{" "}
                <span className="text-sm text-[#6E694C]">
                  / {formatTimer(MAX_RECORDING_SECONDS)}
                </span>
              </p>

              <button
                type="button"
                onClick={recorder.stopRecording}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-red-700 px-7 text-sm font-medium text-white hover:bg-red-800 transition-colors"
              >
                <Square className="h-4 w-4 fill-current" aria-hidden="true" />
                <span>Stop Recording</span>
              </button>
            </div>
          ) : null}

          {recorder.status === "preview" && recorder.recorded ? (
            <div className="space-y-4">
              <p className="text-xs font-medium uppercase tracking-wider text-[#FC75B4]">
                Preview ({formatTimer(recorder.recorded.durationSec)})
              </p>
              <audio
                controls
                preload="metadata"
                src={recorder.recorded.objectUrl}
                className="mx-auto w-full max-w-md"
                aria-label="Preview recorded voice note"
              />
              <div className="flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => void recorder.startRecording()}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#474329]/20 bg-white px-4 text-xs font-medium text-[#474329] hover:bg-[#E6D9CC]"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Re-record</span>
                </button>
                <button
                  type="button"
                  onClick={recorder.discard}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-red-200 bg-white px-4 text-xs font-medium text-red-700 hover:bg-red-50"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Discard</span>
                </button>
              </div>
            </div>
          ) : null}

          {recorder.status === "error" ? (
            <div className="space-y-3">
              <div className="inline-flex items-center gap-2 text-sm text-red-700">
                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{recorder.error}</span>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={recorder.discard}
                  className="min-h-[44px] rounded-full border border-[#474329]/20 bg-white px-4 text-xs font-medium text-[#474329]"
                >
                  Try Again
                </button>
                <button
                  type="button"
                  onClick={() => setMode("upload")}
                  className="min-h-[44px] rounded-full bg-[#474329] px-4 text-xs font-medium text-[#F0E5DB]"
                >
                  Upload Audio File Instead
                </button>
              </div>
            </div>
          ) : null}
        </div>
      ) : (
        /* Upload Mode */
        <div className="space-y-3">
          <label
            htmlFor={fileInputId}
            className="flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[#474329]/20 bg-[#F0E5DB] px-6 py-8 text-center cursor-pointer hover:border-[#474329]/45 transition-colors"
          >
            <Upload className="h-6 w-6 text-[#474329]" aria-hidden="true" />
            <span className="text-sm font-medium text-[#474329]">
              {uploadedAudio ? uploadedAudio.name : "Choose an audio file"}
            </span>
            <span className="text-xs text-[#6E694C]">
              M4A, MP4, AAC, MP3, WebM, OGG, WAV · up to 25 MB
            </span>
            <input
              id={fileInputId}
              type="file"
              accept="audio/mp4,audio/x-m4a,audio/aac,audio/mpeg,audio/webm,audio/ogg,audio/wav,.m4a,.mp3,.aac,.ogg,.wav,.webm"
              onChange={(e) => void handleFileChange(e)}
              className="sr-only"
            />
          </label>

          {uploadedAudio ? (
            <div className="rounded-xl border border-[#474329]/10 bg-white p-3.5">
              <audio
                controls
                preload="metadata"
                src={uploadedAudio.dataUrl}
                className="w-full"
                aria-label="Preview uploaded audio"
              />
            </div>
          ) : null}

          {uploadError ? (
            <p role="alert" className="text-xs text-red-700">
              {uploadError}
            </p>
          ) : null}
        </div>
      )}

      <div className="pt-2 border-t border-[#474329]/10 flex flex-wrap items-center justify-end gap-3">
        <button
          type="button"
          onClick={handleClose}
          className="min-h-[44px] rounded-full border border-[#474329]/20 px-5 text-sm font-medium text-[#474329] hover:bg-[#E6D9CC]"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={!canSave}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#FC75B4] px-6 text-sm font-semibold text-[#2E2B1A] hover:bg-[#f55fa5] disabled:opacity-50 transition-colors"
        >
          <Check className="h-4 w-4" aria-hidden="true" />
          <span>{saving ? "Saving..." : "Keep & Save"}</span>
        </button>
      </div>
    </form>
  );
}
