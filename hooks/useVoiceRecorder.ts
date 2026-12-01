"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type VoiceRecorderStatus =
  | "idle"
  | "requesting_permission"
  | "recording"
  | "preview"
  | "error";

export const MAX_RECORDING_SECONDS = 600; // 10 minutes
export const MAX_AUDIO_FILE_BYTES = 25 * 1024 * 1024; // 25 MB

const PREFERRED_MIME_TYPES = [
  "audio/mp4",
  "audio/webm;codecs=opus",
  "audio/webm",
];

export function getExtensionForMime(mime: string): string {
  const lower = mime.toLowerCase();
  if (lower.includes("mp4") || lower.includes("m4a")) return "m4a";
  if (lower.includes("webm")) return "webm";
  if (lower.includes("ogg")) return "ogg";
  if (lower.includes("mpeg") || lower.includes("mp3")) return "mp3";
  if (lower.includes("wav")) return "wav";
  if (lower.includes("aac")) return "aac";
  return "webm";
}

function selectSupportedMimeType(): string | undefined {
  if (typeof MediaRecorder === "undefined") return undefined;
  if (typeof MediaRecorder.isTypeSupported !== "function") return undefined;
  for (const mime of PREFERRED_MIME_TYPES) {
    if (MediaRecorder.isTypeSupported(mime)) {
      return mime;
    }
  }
  return undefined;
}

export interface RecordedAudioResult {
  blob: Blob;
  objectUrl: string;
  mime: string;
  durationSec: number;
}

export function useVoiceRecorder() {
  const [status, setStatus] = useState<VoiceRecorderStatus>("idle");
  const [elapsedSec, setElapsedSec] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [recorded, setRecorded] = useState<RecordedAudioResult | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);
  const activeObjectUrlRef = useRef<string | null>(null);

  const isSupported =
    typeof window !== "undefined" &&
    typeof navigator !== "undefined" &&
    Boolean(navigator.mediaDevices?.getUserMedia) &&
    typeof MediaRecorder !== "undefined";

  const stopTracks = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  }, []);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const revokePreviewUrl = useCallback(() => {
    if (activeObjectUrlRef.current) {
      URL.revokeObjectURL(activeObjectUrlRef.current);
      activeObjectUrlRef.current = null;
    }
  }, []);

  const cleanupRecording = useCallback(() => {
    clearTimer();
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state !== "inactive"
    ) {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        // Ignore stop errors during cleanup
      }
    }
    mediaRecorderRef.current = null;
    stopTracks();
  }, [clearTimer, stopTracks]);

  useEffect(() => {
    return () => {
      cleanupRecording();
      revokePreviewUrl();
    };
  }, [cleanupRecording, revokePreviewUrl]);

  const stopRecording = useCallback(() => {
    clearTimer();
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state === "recording"
    ) {
      mediaRecorderRef.current.stop();
    } else {
      stopTracks();
    }
  }, [clearTimer, stopTracks]);

  const startRecording = useCallback(async () => {
    if (!isSupported) {
      setError(
        "Voice recording is not supported in this browser. You can still upload an audio file."
      );
      setStatus("error");
      return;
    }

    revokePreviewUrl();
    setRecorded(null);
    setError(null);
    setElapsedSec(0);
    setStatus("requesting_permission");

    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (err) {
      const name = err instanceof DOMException ? err.name : "";
      if (name === "NotAllowedError" || name === "PermissionDeniedError") {
        setError(
          "Microphone permission was denied. Allow microphone access or upload an audio file instead."
        );
      } else if (name === "NotFoundError" || name === "DevicesNotFoundError") {
        setError(
          "No microphone was found on this device. You can upload an existing audio file instead."
        );
      } else {
        setError(
          "Could not access the microphone. You can upload an existing audio file instead."
        );
      }
      setStatus("error");
      return;
    }

    streamRef.current = stream;
    chunksRef.current = [];

    const preferredMime = selectSupportedMimeType();
    let recorder: MediaRecorder;
    try {
      recorder = preferredMime
        ? new MediaRecorder(stream, { mimeType: preferredMime })
        : new MediaRecorder(stream);
    } catch {
      stopTracks();
      setError("Could not start audio recording in this browser.");
      setStatus("error");
      return;
    }

    mediaRecorderRef.current = recorder;
    startTimeRef.current = Date.now();

    recorder.ondataavailable = (event: BlobEvent) => {
      if (event.data && event.data.size > 0) {
        chunksRef.current.push(event.data);
      }
    };

    recorder.onerror = () => {
      cleanupRecording();
      setError("Recording stopped unexpectedly due to a browser error.");
      setStatus("error");
    };

    recorder.onstop = () => {
      clearTimer();
      stopTracks();

      const actualMime =
        recorder.mimeType || preferredMime || "audio/webm";
      const blob = new Blob(chunksRef.current, { type: actualMime });
      chunksRef.current = [];

      if (blob.size === 0) {
        setError("The recording was empty. Please try recording again.");
        setStatus("error");
        return;
      }

      if (blob.size > MAX_AUDIO_FILE_BYTES) {
        setError("Recording exceeded the 25 MB size limit.");
        setStatus("error");
        return;
      }

      const durationSec = Math.max(
        1,
        Math.round((Date.now() - startTimeRef.current) / 1000)
      );
      const objectUrl = URL.createObjectURL(blob);
      activeObjectUrlRef.current = objectUrl;

      setRecorded({
        blob,
        objectUrl,
        mime: actualMime,
        durationSec,
      });
      setStatus("preview");
    };

    try {
      recorder.start(250);
      setStatus("recording");
      timerRef.current = window.setInterval(() => {
        const secs = Math.floor((Date.now() - startTimeRef.current) / 1000);
        setElapsedSec(secs);
        if (secs >= MAX_RECORDING_SECONDS) {
          stopRecording();
        }
      }, 250);
    } catch {
      cleanupRecording();
      setError("Could not start recording.");
      setStatus("error");
    }
  }, [
    isSupported,
    revokePreviewUrl,
    stopTracks,
    cleanupRecording,
    clearTimer,
    stopRecording,
  ]);

  const discard = useCallback(() => {
    cleanupRecording();
    revokePreviewUrl();
    setRecorded(null);
    setElapsedSec(0);
    setError(null);
    setStatus("idle");
  }, [cleanupRecording, revokePreviewUrl]);

  return {
    status,
    elapsedSec,
    error,
    recorded,
    isSupported,
    startRecording,
    stopRecording,
    discard,
  };
}
