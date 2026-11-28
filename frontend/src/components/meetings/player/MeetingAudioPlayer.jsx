"use client";

import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Play,
  Pause,
  RotateCcw,
  RotateCw,
  Volume2,
  VolumeX,
  Radio,
  Sparkles,
  ChevronUp,
} from "lucide-react";
import { useMeetingAudio } from "@/context/MeetingAudioContext";
import { MOTION_EASE, SPRING_SNAPPY } from "@/components/motion/MotionPrimitives";

function formatPlayerTime(seconds = 0) {
  const totalSeconds = Math.max(Math.floor(Number(seconds) || 0), 0);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const remainingSeconds = totalSeconds % 60;
  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, "0")}:${String(
      remainingSeconds
    ).padStart(2, "0")}`;
  }
  return `${String(minutes).padStart(2, "0")}:${String(
    remainingSeconds
  ).padStart(2, "0")}`;
}

const SPEED_OPTIONS = [0.75, 1, 1.25, 1.5, 2];

// Deterministic waveform heights (50 bars)
const WAVEFORM_BARS = [
  30, 45, 60, 40, 75, 90, 65, 80, 50, 40, 70, 85, 95, 60, 40, 75, 90, 80, 55,
  65, 85, 100, 70, 50, 45, 65, 80, 95, 60, 40, 70, 85, 90, 50, 65, 80, 75, 60,
  45, 85, 95, 70, 55, 65, 80, 50, 40, 60, 75, 45,
];

export default function MeetingAudioPlayer() {
  const {
    duration,
    recordingLoading,
    recordingError,
    retryRecording,
    currentTime,
    progressPercentage,
    isPlaying,
    playbackRate,
    volume,
    isMuted,
    autoScroll,
    currentSpeaker,
    togglePlay,
    seek,
    skipForward,
    skipBackward,
    changePlaybackRate,
    changeVolume,
    toggleMute,
    setAutoScroll,
  } = useMeetingAudio();

  const [hoverTime, setHoverTime] = useState(null);
  const [hoverPosition, setHoverPosition] = useState(0);
  const [speedMenuOpen, setSpeedMenuOpen] = useState(false);
  const scrubberRef = useRef(null);
  const speedMenuRef = useRef(null);

  // Close speed dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (speedMenuRef.current && !speedMenuRef.current.contains(event.target)) {
        setSpeedMenuOpen(false);
      }
    }
    if (speedMenuOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      return () => document.removeEventListener("mousedown", handleClickOutside);
    }
  }, [speedMenuOpen]);

  const handleScrubberMouseMove = (e) => {
    if (!scrubberRef.current || duration <= 0) return;
    const rect = scrubberRef.current.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const percentage = Math.max(0, Math.min(1, clickX / rect.width));
    setHoverPosition(percentage * 100);
    setHoverTime(percentage * duration);
  };

  const handleScrubberMouseLeave = () => {
    setHoverTime(null);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: MOTION_EASE }}
      className="meeting-player sticky bottom-[max(.25rem,env(safe-area-inset-bottom))] z-30 mt-4 w-full min-w-0 lg:fixed lg:mt-0"
    >
      <div className="relative rounded-xl sm:rounded-[2rem] border border-border bg-card/95 dark:bg-slate-950/85 p-2.5 sm:p-3.5 shadow-2xl shadow-indigo-950/10 dark:shadow-black/50 backdrop-blur-2xl sm:px-6 sm:py-3.5">
        {/* Glow ambient background spot (clipped inside its own container) */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-[2rem]">
          <div className="absolute -bottom-10 left-1/2 -translate-x-1/2 h-32 w-96 rounded-full bg-gradient-to-t from-indigo-500/10 via-violet-500/5 to-transparent dark:from-indigo-500/20 dark:via-violet-500/10 blur-2xl" />
        </div>

        {recordingLoading && <p role="status" className="mb-2 text-xs text-muted-foreground">Loading recording...</p>}
        {recordingError && (
          <p role="alert" className="mb-2 text-xs text-foreground">
            {recordingError} <button type="button" onClick={retryRecording} className="font-semibold underline">Retry</button>
          </p>
        )}
        <div className="relative z-10 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 lg:flex lg:gap-3 lg:justify-between">
          {/* Left: Controls & Current Speaker Pill */}
          <div className="flex min-w-0 items-center gap-1 lg:gap-4">
            <div className="flex items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={() => skipBackward(10)}
                className="flex size-8 sm:size-9 items-center justify-center rounded-xl border border-border bg-surface-raised text-muted-foreground transition hover:bg-surface-hover hover:text-foreground active:scale-95 cursor-pointer"
                title="Rewind 10 seconds"
              >
                <RotateCcw size={15} />
              </button>

              <button
                type="button"
                onClick={togglePlay}
                disabled={recordingLoading || Boolean(recordingError)}
                className="motion-press flex size-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-violet-500 text-white shadow-lg shadow-indigo-600/30 motion-safe:enabled:hover:scale-105 cursor-pointer"
                title={isPlaying ? "Pause" : "Play"}
              >
                <AnimatePresence mode="wait" initial={false}>
                  {isPlaying ? (
                    <motion.span
                      key="pause"
                      initial={{ scale: 0.6, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0.6, opacity: 0 }}
                      transition={SPRING_SNAPPY}
                      className="inline-flex"
                    >
                      <Pause size={18} className="fill-white" />
                    </motion.span>
                  ) : (
                    <motion.span
                      key="play"
                      initial={{ scale: 0.6, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0.6, opacity: 0 }}
                      transition={SPRING_SNAPPY}
                      className="inline-flex"
                    >
                      <Play size={18} className="fill-white ml-0.5" />
                    </motion.span>
                  )}
                </AnimatePresence>
              </button>

              <button
                type="button"
                onClick={() => skipForward(10)}
                className="flex size-8 sm:size-9 items-center justify-center rounded-xl border border-border bg-surface-raised text-muted-foreground transition hover:bg-surface-hover hover:text-foreground active:scale-95 cursor-pointer"
                title="Forward 10 seconds"
              >
                <RotateCw size={15} />
              </button>
            </div>

            {/* Speaker Indicator */}
            <div className="hidden min-w-0 items-center gap-2 rounded-xl border border-border bg-surface-raised px-3 py-1.5 xl:flex">
              <Radio
                size={14}
                className={
                  isPlaying
                    ? "text-emerald-500 animate-pulse"
                    : "text-muted-foreground"
                }
              />
              <div className="truncate text-xs" title={currentSpeaker || undefined}>
                {currentSpeaker ? (
                  <span className="font-semibold text-foreground">
                    <span className="text-muted-foreground font-normal">Speaker: </span>
                    {currentSpeaker}
                  </span>
                ) : (
                  <span className="text-muted-foreground">Audio Sync Ready</span>
                )}
              </div>
            </div>
          </div>

          {/* Center: Waveform Scrubber & Timestamps */}
          <div className="col-span-2 row-start-2 flex min-w-0 flex-1 items-center gap-1 px-1 sm:gap-3 sm:px-4">
            <span className="w-auto sm:w-12 text-right font-mono text-xs text-foreground/90 shrink-0">
              {formatPlayerTime(currentTime)}
            </span>

            {/* Interactive Waveform Scrubber */}
            <div
              ref={scrubberRef}
              onMouseMove={handleScrubberMouseMove}
              onMouseLeave={handleScrubberMouseLeave}
              className="group relative flex h-8 rounded focus-within:outline-2 focus-within:outline-primary min-w-0 flex-1 items-center sm:h-10 cursor-pointer select-none"
            >
              {/* Waveform Bars Container */}
              <div className="flex h-7 w-full items-center justify-between gap-[2px]">
                {WAVEFORM_BARS.map((heightPercent, index) => {
                  const barProgress = (index / (WAVEFORM_BARS.length - 1)) * 100;
                  const isPast = barProgress <= progressPercentage;

                  return (
                    <div
                      key={index}
                      className="relative flex h-full flex-1 items-center justify-center"
                    >
                      <div
                        style={{ height: `${heightPercent}%` }}
                        className={`w-full rounded-full transition-all duration-100 ${
                          isPast
                            ? "bg-gradient-to-t from-indigo-500 to-violet-500 shadow-[0_0_8px_rgba(99,102,241,0.5)]"
                            : "bg-slate-300 dark:bg-white/[0.15] group-hover:bg-slate-400 dark:group-hover:bg-white/[0.25]"
                        }`}
                      />
                    </div>
                  );
                })}
              </div>

              <input
                type="range" min="0" max={duration || 1} step="0.1"
                value={Math.min(currentTime, duration || 1)}
                aria-label="Seek recording"
                aria-valuetext={formatPlayerTime(currentTime)}
                onChange={(event) => seek(Number(event.target.value))}
                className="absolute inset-0 z-10 m-0 h-full w-full cursor-pointer opacity-0"
              />
              {/* Scrubber Playhead / Handle */}
              <div
                style={{ left: `${progressPercentage}%` }}
                className="pointer-events-none absolute top-1/2 -translate-y-1/2 -translate-x-1/2"
              >
                <div className="size-3.5 rounded-full border-2 border-white bg-indigo-600 shadow-md shadow-indigo-500/50" />
              </div>

              {/* Hover Tooltip */}
              {hoverTime !== null && (
                <div
                  style={{ left: `${hoverPosition}%` }}
                  className="pointer-events-none absolute -top-7 -translate-x-1/2 rounded-md bg-popover border border-border px-1.5 py-0.5 text-[10px] font-mono text-popover-foreground shadow-lg"
                >
                  {formatPlayerTime(hoverTime)}
                </div>
              )}
            </div>

            <span className="w-auto sm:w-12 text-left font-mono text-xs text-muted-foreground shrink-0">
              {formatPlayerTime(duration)}
            </span>
          </div>

          {/* Right: Speed, Volume & Auto-Scroll Controls */}
          <div className="col-start-2 row-start-1 flex items-center justify-end gap-1 shrink-0 sm:gap-2">
            {/* Auto-scroll toggle */}
            <button
              type="button"
              onClick={() => setAutoScroll(!autoScroll)}
              aria-pressed={autoScroll}
              className={`flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                autoScroll
                  ? "border-indigo-500/40 bg-indigo-500/15 text-primary dark:text-indigo-300"
                  : "border-border bg-surface-raised text-muted-foreground hover:bg-surface-hover hover:text-foreground"
              }`}
              title={
                autoScroll
                  ? "Auto-scroll transcript enabled"
                  : "Auto-scroll transcript disabled"
              }
            >
              <Sparkles size={13} />
              <span className="hidden xl:inline">Auto-scroll</span>
            </button>

            {/* Playback Speed Menu */}
            <div className="relative" ref={speedMenuRef}>
              <button
                type="button"
                onClick={() => setSpeedMenuOpen(!speedMenuOpen)}
                className="flex items-center gap-1 rounded-xl border border-border bg-surface-raised px-2.5 py-1.5 text-xs font-semibold text-foreground/80 hover:bg-surface-hover hover:text-foreground transition cursor-pointer"
                title="Playback speed"
                aria-expanded={speedMenuOpen}
              >
                <span>{playbackRate}x</span>
                <ChevronUp
                  size={12}
                  className={`transition-transform duration-200 ${
                    speedMenuOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              <AnimatePresence>
                {speedMenuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 8, scale: 0.95 }}
                    transition={{ duration: 0.16, ease: MOTION_EASE }}
                    className="absolute bottom-full right-0 mb-3 w-28 origin-bottom-right rounded-2xl border border-border bg-popover p-1.5 shadow-2xl backdrop-blur-2xl z-50"
                  >
                    {SPEED_OPTIONS.map((speed) => (
                      <button
                        key={speed}
                        type="button"
                        onClick={() => {
                          changePlaybackRate(speed);
                          setSpeedMenuOpen(false);
                        }}
                        className={`flex w-full items-center justify-between rounded-xl px-2.5 py-1.5 text-xs font-medium transition cursor-pointer ${
                          playbackRate === speed
                            ? "bg-primary text-primary-foreground font-semibold"
                            : "text-foreground/80 hover:bg-surface-hover hover:text-foreground"
                        }`}
                      >
                        <span>{speed}x</span>
                        {playbackRate === speed && <span>✓</span>}
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Volume Control */}
            <details className="relative">
              <summary aria-label="Volume controls" className="grid size-8 cursor-pointer list-none place-items-center rounded-xl border border-border bg-surface-raised text-muted-foreground sm:size-9 [&::-webkit-details-marker]:hidden">
                {isMuted || volume === 0 ? <VolumeX size={15} /> : <Volume2 size={15} />}
              </summary>
              <div className="absolute bottom-full right-0 z-50 mb-2 w-40 rounded-xl border border-border bg-popover p-3 shadow-xl">
                <label className="block text-xs">Volume
                  <input type="range" min="0" max="1" step="0.05" value={isMuted ? 0 : volume}
                    onChange={(event) => changeVolume(Number(event.target.value))}
                    className="mt-2 w-full accent-primary" />
                </label>
                <button type="button" onClick={toggleMute} className="mt-2 min-h-9 w-full rounded-lg border border-border text-xs">
                  {isMuted ? "Unmute" : "Mute"}
                </button>
              </div>
            </details>

          </div>
        </div>
      </div>
    </motion.div>
  );
}
