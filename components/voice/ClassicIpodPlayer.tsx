"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  BatteryFull,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
} from "lucide-react";

export interface IpodTrack {
  id: string;
  title: string;
  authorName: string;
  journalTitle: string;
  dayNumber: number;
  date: string;
  url: string;
  durationSec?: number;
}

interface ClassicIpodPlayerProps {
  tracks: IpodTrack[];
  activeTrackId?: string | null;
  onSelectTrack?: (trackId: string) => void;
}

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

export function ClassicIpodPlayer({
  tracks,
  activeTrackId,
  onSelectTrack,
}: ClassicIpodPlayerProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [internalIndex, setInternalIndex] = useState(0);
  const [viewMode, setViewMode] = useState<"now_playing" | "menu">(
    "now_playing"
  );
  const [menuCursor, setMenuCursor] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [shouldPlayAfterSwitch, setShouldPlayAfterSwitch] = useState(false);

  const resolvedIndex = (() => {
    if (tracks.length === 0) return 0;
    if (activeTrackId) {
      const found = tracks.findIndex((t) => t.id === activeTrackId);
      if (found >= 0) return found;
    }
    return Math.min(internalIndex, tracks.length - 1);
  })();

  const activeTrack = tracks[resolvedIndex];

  const selectIndex = (nextIdx: number, autoStart = false) => {
    if (tracks.length === 0) return;
    const wrapped = ((nextIdx % tracks.length) + tracks.length) % tracks.length;
    setInternalIndex(wrapped);
    setMenuCursor(wrapped);
    setCurrentTime(0);
    setLoadError(null);
    setIsPlaying(false);
    setShouldPlayAfterSwitch(autoStart);
    onSelectTrack?.(tracks[wrapped].id);
  };

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !activeTrack) return;
    audio.load();
    if (shouldPlayAfterSwitch) {
      audio
        .play()
        .then(() => {
          setIsPlaying(true);
          setShouldPlayAfterSwitch(false);
        })
        .catch(() => {
          setIsPlaying(false);
          setShouldPlayAfterSwitch(false);
        });
    }
  }, [activeTrack, shouldPlayAfterSwitch]);

  const togglePlayPause = () => {
    const audio = audioRef.current;
    if (!audio || !activeTrack) return;
    if (loadError) {
      setLoadError(null);
      audio.load();
      return;
    }
    if (audio.paused) {
      audio
        .play()
        .then(() => setIsPlaying(true))
        .catch(() =>
          setLoadError("Could not start playback. Tap Retry to try again.")
        );
    } else {
      audio.pause();
      setIsPlaying(false);
    }
  };

  const handleSeek = (nextSec: number) => {
    const audio = audioRef.current;
    if (!audio || !Number.isFinite(nextSec)) return;
    audio.currentTime = nextSec;
    setCurrentTime(nextSec);
  };

  const handlePrev = () => {
    if (viewMode === "menu") {
      setMenuCursor((c) => (c - 1 + tracks.length) % tracks.length);
      return;
    }
    if (currentTime > 3 && audioRef.current) {
      handleSeek(0);
    } else {
      selectIndex(resolvedIndex - 1, isPlaying);
    }
  };

  const handleNext = () => {
    if (viewMode === "menu") {
      setMenuCursor((c) => (c + 1) % tracks.length);
      return;
    }
    selectIndex(resolvedIndex + 1, isPlaying);
  };

  const handleCenterSelect = () => {
    if (viewMode === "menu") {
      selectIndex(menuCursor, false);
      setViewMode("now_playing");
      return;
    }
    togglePlayPause();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      handlePrev();
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      handleNext();
    } else if (e.key === "ArrowUp" && viewMode === "menu") {
      e.preventDefault();
      setMenuCursor((c) => (c - 1 + tracks.length) % tracks.length);
    } else if (e.key === "ArrowDown" && viewMode === "menu") {
      e.preventDefault();
      setMenuCursor((c) => (c + 1) % tracks.length);
    } else if (e.key === "m" || e.key === "M") {
      e.preventDefault();
      setViewMode((v) => (v === "menu" ? "now_playing" : "menu"));
    } else if (e.key === " " || e.key === "Enter") {
      if ((e.target as HTMLElement)?.tagName !== "INPUT") {
        e.preventDefault();
        handleCenterSelect();
      }
    }
  };

  if (!activeTrack) return null;

  const effectiveDuration =
    duration > 0 ? duration : activeTrack.durationSec ?? 0;
  const remaining = Math.max(0, effectiveDuration - currentTime);

  return (
    <div
      tabIndex={0}
      onKeyDown={handleKeyDown}
      aria-label="Classic iPod voice note player"
      className="mx-auto w-full max-w-[330px] rounded-[36px] bg-gradient-to-b from-[#F0E5DB] via-[#ECE7DC] to-[#DCD5C7] p-5 shadow-[0_24px_60px_rgba(14,26,39,0.28),inset_0_2px_3px_rgba(255,255,255,0.9)] border border-[#474329]/15 select-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#474329]"
    >
      {/* Hidden real HTML audio element (never autoplays) */}
      <audio
        ref={audioRef}
        src={activeTrack.url || undefined}
        preload="metadata"
        onLoadedMetadata={(e) => {
          const d = e.currentTarget.duration;
          if (Number.isFinite(d) && d > 0) setDuration(d);
          setLoadError(null);
        }}
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onEnded={() => setIsPlaying(false)}
        onPause={() => setIsPlaying(false)}
        onPlay={() => setIsPlaying(true)}
        onError={() => {
          setIsPlaying(false);
          setLoadError("Unable to load this audio recording.");
        }}
      />

      {/* Recessed LCD Screen */}
      <div className="rounded-2xl bg-[#474329] p-1.5 shadow-inner">
        <div className="h-[196px] rounded-xl bg-gradient-to-b from-[#EEF2F5] to-[#DCE4EC] text-[#474329] p-3 flex flex-col justify-between overflow-hidden shadow-[inset_0_2px_6px_rgba(24,44,65,0.18)]">
          {/* LCD Top Status Bar */}
          <div className="flex items-center justify-between border-b border-[#474329]/15 pb-1.5 text-[11px] font-semibold tracking-wide">
            <span className="flex items-center gap-1.5">
              {isPlaying ? (
                <Play className="h-3 w-3 fill-current" aria-hidden="true" />
              ) : (
                <Pause className="h-3 w-3" aria-hidden="true" />
              )}
              <span>{viewMode === "menu" ? "Voice Notes" : "Now Playing"}</span>
            </span>
            <span className="flex items-center gap-1.5 text-[#FC75B4]">
              <span>
                {resolvedIndex + 1} of {tracks.length}
              </span>
              <BatteryFull className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          </div>

          {viewMode === "menu" ? (
            <ul
              aria-label="Recordings menu"
              className="my-1.5 flex-1 overflow-y-auto space-y-0.5 pr-1"
            >
              {tracks.map((track, idx) => {
                const highlighted = idx === menuCursor;
                return (
                  <li key={track.id}>
                    <button
                      type="button"
                      onClick={() => {
                        selectIndex(idx, false);
                        setViewMode("now_playing");
                      }}
                      className={`w-full flex items-center justify-between gap-2 rounded px-2 py-1.5 text-left text-xs transition-colors ${
                        highlighted
                          ? "bg-[#474329] text-[#F0E5DB] font-medium"
                          : "text-[#474329] hover:bg-[#474329]/10"
                      }`}
                    >
                      <span className="truncate">{track.title}</span>
                      <span className="shrink-0 opacity-75">
                        {track.authorName}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : loadError ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center px-2 gap-2">
              <AlertCircle className="h-5 w-5 text-red-700" aria-hidden="true" />
              <p className="text-xs text-red-800">{loadError}</p>
              <button
                type="button"
                onClick={() => {
                  setLoadError(null);
                  audioRef.current?.load();
                }}
                className="inline-flex items-center gap-1 rounded-full bg-[#474329] px-3 py-1 text-[11px] font-medium text-[#F0E5DB]"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                <span>Retry</span>
              </button>
            </div>
          ) : (
            <>
              {/* Track Metadata */}
              <div className="my-auto py-1 text-center">
                <p className="font-serif text-xl leading-tight text-[#474329] line-clamp-2">
                  {activeTrack.title}
                </p>
                <p className="mt-1 text-xs font-medium text-[#FC75B4]">
                  {activeTrack.authorName}
                </p>
                <p className="mt-0.5 text-[11px] text-[#6E694C] truncate">
                  {activeTrack.journalTitle} · Day{" "}
                  {String(activeTrack.dayNumber).padStart(2, "0")}
                </p>
              </div>

              {/* Interactive Seek Bar */}
              <div className="space-y-1">
                <input
                  type="range"
                  min={0}
                  max={effectiveDuration > 0 ? effectiveDuration : 1}
                  step={0.1}
                  value={Math.min(currentTime, effectiveDuration || 1)}
                  onChange={(e) => handleSeek(Number(e.target.value))}
                  aria-label="Seek recording playback"
                  className="w-full h-2 accent-[#474329] cursor-pointer"
                />
                <div className="flex items-center justify-between font-mono text-[10px] text-[#595438]">
                  <span>{formatTime(currentTime)}</span>
                  <span>-{formatTime(remaining)}</span>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Circular Click Wheel */}
      <div className="relative mx-auto mt-6 h-52 w-52 rounded-full bg-gradient-to-b from-[#F0E5DB] to-[#E3DDD0] shadow-[0_8px_24px_rgba(24,44,65,0.16),inset_0_2px_4px_rgba(255,255,255,0.85)] border border-[#474329]/12 flex items-center justify-center">
        {/* Top: MENU */}
        <button
          type="button"
          onClick={() =>
            setViewMode((v) => (v === "menu" ? "now_playing" : "menu"))
          }
          aria-label={
            viewMode === "menu" ? "Return to Now Playing" : "Open recordings menu"
          }
          className="absolute top-2 left-1/2 -translate-x-1/2 min-h-[44px] min-w-[64px] flex items-center justify-center text-[11px] font-bold tracking-widest text-[#595438] hover:text-[#474329] active:scale-95 transition-transform rounded-full focus-visible:outline-2 focus-visible:outline-[#474329]"
        >
          MENU
        </button>

        {/* Left: Previous */}
        <button
          type="button"
          onClick={handlePrev}
          aria-label={
            viewMode === "menu" ? "Move up in menu" : "Previous recording"
          }
          className="absolute left-2 top-1/2 -translate-y-1/2 h-12 w-12 flex items-center justify-center text-[#595438] hover:text-[#474329] active:scale-90 transition-transform rounded-full focus-visible:outline-2 focus-visible:outline-[#474329]"
        >
          <SkipBack className="h-4 w-4 fill-current" aria-hidden="true" />
        </button>

        {/* Right: Next */}
        <button
          type="button"
          onClick={handleNext}
          aria-label={
            viewMode === "menu" ? "Move down in menu" : "Next recording"
          }
          className="absolute right-2 top-1/2 -translate-y-1/2 h-12 w-12 flex items-center justify-center text-[#595438] hover:text-[#474329] active:scale-90 transition-transform rounded-full focus-visible:outline-2 focus-visible:outline-[#474329]"
        >
          <SkipForward className="h-4 w-4 fill-current" aria-hidden="true" />
        </button>

        {/* Bottom: Play / Pause */}
        <button
          type="button"
          onClick={togglePlayPause}
          aria-label={isPlaying ? "Pause recording" : "Play recording"}
          className="absolute bottom-2 left-1/2 -translate-x-1/2 min-h-[44px] min-w-[64px] flex items-center justify-center gap-0.5 text-[#595438] hover:text-[#474329] active:scale-90 transition-transform rounded-full focus-visible:outline-2 focus-visible:outline-[#474329]"
        >
          <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
          <Pause className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
        </button>

        {/* Center Select Button */}
        <button
          type="button"
          onClick={handleCenterSelect}
          aria-label={
            viewMode === "menu"
              ? "Select highlighted recording"
              : isPlaying
                ? "Pause"
                : "Play"
          }
          className="h-20 w-20 rounded-full bg-gradient-to-b from-[#E7E2D7] to-[#D5CEC0] border border-[#474329]/15 shadow-[inset_0_2px_4px_rgba(255,255,255,0.7),0_2px_6px_rgba(24,44,65,0.12)] active:scale-95 transition-transform focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#474329]"
        />
      </div>
    </div>
  );
}
