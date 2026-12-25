"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Bookmark,
  Heart,
  MessageCircle,
  Music,
  Play,
  Send,
  Trash2,
  Volume2,
  VolumeX,
} from "lucide-react";
import { anonymizeReportData } from "@/lib/analytics/anonymize";
import { useWrapped } from "@/hooks/useWrapped";
import { formatCompactCount } from "@/lib/formatters";
import {
  invalidateReelsClientCache,
  setUsernamePublishedCache,
} from "@/lib/reels/clientCache";
import {
  ABYSS_TOTAL_MS,
  CAPTURED_TOTAL_MS,
  MERCURY_TOTAL_MS,
  VELOCITY_TOTAL_MS,
  VIDEO_DESIGNS,
  buildWrappedSlides,
  drawSlideToCanvas,
  getAbyssAtMs,
  getCapturedAtMs,
  getChapterAtMs,
  getMercuryAtMs,
  getTotalVideoMs,
  getVelocityAtMs,
  preloadAbyssAssets,
  preloadCapturedAssets,
  preloadCosmicAssets,
  preloadVelocityAssets,
  startAbyssAudioTrack,
  startCapturedAudioTrack,
  startMercuryAudioTrack,
  startVelocityAudioTrack,
  startWrappedSynthTrack,
} from "@/lib/export/mediaExport";
import type { CommunityReel } from "@/lib/reels/types";

interface ReelPreviewCardProps {
  reel: CommunityReel;
  isActive?: boolean;
  muted?: boolean;
  onToggleMute?: () => void;
  onUnpublished?: (reelId: string) => void;
}

export function ReelPreviewCard({
  reel,
  isActive = true,
  muted: controlledMuted,
  onToggleMute,
  onUnpublished,
}: ReelPreviewCardProps) {
  const router = useRouter();
  const { wrappedReport } = useWrapped();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioRef = useRef<{ stop: () => void } | null>(null);
  const [isPlaying, setIsPlaying] = useState(isActive);
  const [internalMuted, setInternalMuted] = useState(true);
  const [savedAvatarUrl, setSavedAvatarUrl] = useState<string | null>(
    reel.report?.avatarUrl ?? null
  );
  const [avatarError, setAvatarError] = useState(false);
  const [ownerToken, setOwnerToken] = useState<string | null>(null);
  const [unpublishing, setUnpublishing] = useState(false);

  const cleanUser = reel.username.trim().replace(/^@+/, "").toLowerCase();
  const tokenStorageKey = `instawrapped-reel-token:${cleanUser}`;

  useEffect(() => {
    try {
      setOwnerToken(localStorage.getItem(tokenStorageKey));
    } catch {
      setOwnerToken(null);
    }
  }, [tokenStorageKey]);

  const handleUnpublish = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!ownerToken || unpublishing) return;
    setUnpublishing(true);
    try {
      const res = await fetch("/api/reels", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: reel.username,
          deleteToken: ownerToken,
        }),
      });
      if (!res.ok && res.status !== 404) {
        return;
      }
      setOwnerToken(null);
      try {
        localStorage.removeItem(tokenStorageKey);
      } catch {
        // ignore storage errors
      }
      invalidateReelsClientCache();
      setUsernamePublishedCache(reel.username, false);
      onUnpublished?.(reel.id);
    } finally {
      setUnpublishing(false);
    }
  };

  useEffect(() => {
    if (reel.report?.avatarUrl) {
      setSavedAvatarUrl(reel.report.avatarUrl);
      return;
    }
    const cleanUser = reel.username.trim().replace(/^@+/, "").toLowerCase();
    if (!cleanUser) return;
    try {
      const raw = localStorage.getItem(`instawrapped-summary-poster:${cleanUser}`);
      if (!raw) return;
      const parsed = JSON.parse(raw) as { avatarUrl?: string | null };
      if (parsed?.avatarUrl) {
        setAvatarError(false);
        setSavedAvatarUrl(parsed.avatarUrl);
      }
    } catch {
      // ignore storage errors
    }
  }, [reel.username, reel.report?.avatarUrl]);

  const avatarSrc =
    !avatarError && savedAvatarUrl
      ? savedAvatarUrl.startsWith("https://")
        ? `/api/image?url=${encodeURIComponent(savedAvatarUrl)}`
        : savedAvatarUrl
      : null;
  const muted = controlledMuted ?? internalMuted;
  const toggleMute = () => {
    if (onToggleMute) onToggleMute();
    else setInternalMuted((v) => !v);
  };
  const [liked, setLiked] = useState(false);
  const [saved, setSaved] = useState(false);
  const [musicOpen, setMusicOpen] = useState(false);
  const [musicHovered, setMusicHovered] = useState(false);
  const [progressPct, setProgressPct] = useState(0);
  const elapsedRef = useRef(0);
  const startWallRef = useRef(0);
  const scrubBarRef = useRef<HTMLDivElement | null>(null);
  const progressFillRef = useRef<HTMLDivElement | null>(null);
  const isScrubbingRef = useRef(false);

  useEffect(() => {
    setIsPlaying(isActive);
    if (!isActive) {
      elapsedRef.current = 0;
      setProgressPct(0);
      setMusicOpen(false);
      setMusicHovered(false);
    }
  }, [isActive, reel.id]);

  useEffect(() => {
    if (!musicOpen) return;
    const close = () => setMusicOpen(false);
    window.addEventListener("click", close);
    return () => window.removeEventListener("click", close);
  }, [musicOpen]);

  const safeReport = useMemo(() => {
    if (!reel.hideNamesInVideo) return reel.report;
    const anon = anonymizeReportData(reel.report);
    return {
      ...anon,
      username: reel.username,
      fullName: reel.report.fullName ?? reel.username,
    };
  }, [reel.hideNamesInVideo, reel.report, reel.username]);

  const slides = useMemo(
    () => buildWrappedSlides(safeReport, { hideNames: reel.hideNamesInVideo }),
    [safeReport, reel.hideNamesInVideo]
  );

  const totalMs =
    reel.designId === "captured"
      ? CAPTURED_TOTAL_MS
      : reel.designId === "mercury"
        ? MERCURY_TOTAL_MS
        : reel.designId === "abyss"
          ? ABYSS_TOTAL_MS
          : reel.designId === "velocity"
            ? VELOCITY_TOTAL_MS
            : getTotalVideoMs(slides.length);

  const designLabel =
    VIDEO_DESIGNS.find((d) => d.id === reel.designId)?.label ?? reel.designId;

  const trackTitle =
    reel.designId === "abyss"
      ? "Ocean Drift"
      : reel.designId === "mercury"
        ? "Liquid Silver"
        : reel.designId === "velocity"
          ? "Open Road"
          : reel.designId === "captured"
            ? "Afterglow"
            : "Cosmic Journey";

  const trackAccent = "from-[#f09433] via-[#e1306c] to-[#bc1888]";

  const showMusicPopover = musicOpen || musicHovered;

  // Audio sync while playing and unmuted
  useEffect(() => {
    audioRef.current?.stop();
    audioRef.current = null;
    if (!isPlaying || muted) return;

    if (reel.designId === "abyss") {
      audioRef.current = startAbyssAudioTrack({
        connectSpeakers: true,
        startOffsetMs: elapsedRef.current,
      });
    } else if (reel.designId === "mercury") {
      audioRef.current = startMercuryAudioTrack({
        connectSpeakers: true,
        startOffsetMs: elapsedRef.current,
      });
    } else if (reel.designId === "velocity") {
      audioRef.current = startVelocityAudioTrack({
        connectSpeakers: true,
        startOffsetMs: elapsedRef.current,
      });
    } else if (reel.designId === "captured") {
      audioRef.current = startCapturedAudioTrack({
        connectSpeakers: true,
        startOffsetMs: elapsedRef.current,
      });
    } else {
      audioRef.current = startWrappedSynthTrack(
        Math.max(1000, totalMs - elapsedRef.current),
        { connectSpeakers: true, trackId: "memories" }
      );
    }

    return () => {
      audioRef.current?.stop();
      audioRef.current = null;
    };
  }, [isPlaying, muted, reel.designId, totalMs]);

  const drawAtMs = useCallback(
    (ms: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      if (reel.designId === "captured") {
        const c = getCapturedAtMs(ms);
        drawSlideToCanvas(
          canvas,
          slides,
          c.sceneIndex,
          "9:16",
          c.sceneProgress,
          reel.designId
        );
      } else if (reel.designId === "mercury") {
        const m = getMercuryAtMs(ms);
        drawSlideToCanvas(
          canvas,
          slides,
          m.sceneIndex,
          "9:16",
          m.sceneProgress,
          reel.designId
        );
      } else if (reel.designId === "abyss") {
        const a = getAbyssAtMs(ms);
        drawSlideToCanvas(
          canvas,
          slides,
          a.sceneIndex,
          "9:16",
          a.sceneProgress,
          reel.designId
        );
      } else if (reel.designId === "velocity") {
        const v = getVelocityAtMs(ms);
        drawSlideToCanvas(
          canvas,
          slides,
          v.sceneIndex,
          "9:16",
          v.sceneProgress,
          reel.designId
        );
      } else {
        const ch = getChapterAtMs(ms, slides.length);
        drawSlideToCanvas(
          canvas,
          slides,
          ch.slideIndex,
          "9:16",
          ch.slideProgress,
          reel.designId
        );
      }
    },
    [reel.designId, slides]
  );

  // Draw current frame (or initial preview frame) when paused
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || isPlaying) return;

    const previewMs =
      elapsedRef.current > 0
        ? elapsedRef.current
        : reel.designId === "abyss"
          ? 9500
          : Math.min(totalMs * 0.28, 9000);
    const renderFrame = () => {
      if (!canvasRef.current) return;
      drawAtMs(previewMs);
    };

    renderFrame();
    let cancelled = false;
    if (reel.designId !== "mercury") {
      const loader =
        reel.designId === "captured"
          ? preloadCapturedAssets()
          : reel.designId === "abyss"
            ? preloadAbyssAssets()
            : reel.designId === "velocity"
              ? preloadVelocityAssets()
              : preloadCosmicAssets();
      void loader.then(() => {
        if (!cancelled) renderFrame();
      });
    }
    return () => {
      cancelled = true;
    };
  }, [drawAtMs, isPlaying, reel.designId, totalMs]);

  // Preload theme assets while active/playing so textures render immediately
  useEffect(() => {
    if (reel.designId === "mercury") return;
    if (reel.designId === "captured") void preloadCapturedAssets();
    else if (reel.designId === "abyss") void preloadAbyssAssets();
    else if (reel.designId === "velocity") void preloadVelocityAssets();
    else void preloadCosmicAssets();
  }, [reel.designId]);

  // Live 60fps Reels playback loop
  useEffect(() => {
    if (!isPlaying) return;
    startWallRef.current = performance.now() - elapsedRef.current;
    let rafId = 0;

    const tick = () => {
      const nextMs = (performance.now() - startWallRef.current) % totalMs;
      elapsedRef.current = nextMs;
      const pct = (nextMs / totalMs) * 100;
      if (progressFillRef.current) {
        progressFillRef.current.style.width = `${pct}%`;
      }
      drawAtMs(nextMs);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      setProgressPct((elapsedRef.current / totalMs) * 100);
    };
  }, [drawAtMs, isPlaying, totalMs]);

  const seekFromClientX = useCallback(
    (clientX: number) => {
      const bar = scrubBarRef.current;
      if (!bar) return;
      const rect = bar.getBoundingClientRect();
      if (rect.width <= 0) return;
      const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      const targetMs = ratio * totalMs;
      const pct = ratio * 100;
      elapsedRef.current = targetMs;
      startWallRef.current = performance.now() - targetMs;
      if (progressFillRef.current) {
        progressFillRef.current.style.width = `${pct}%`;
      }
      setProgressPct(pct);
      drawAtMs(targetMs);
    },
    [drawAtMs, totalMs]
  );

  const handleUseTemplate = (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      sessionStorage.setItem("instawrapped-preferred-design", reel.designId);
    } catch {
      // ignore storage errors
    }
    router.push(wrappedReport ? "/my-wrap" : "/demo-report");
  };

  const initials = reel.username.slice(0, 2).toUpperCase();

  return (
    <div className="flex h-full w-full items-center justify-center gap-4">
      <div
        onClick={() => setIsPlaying((v) => !v)}
        className="relative aspect-9/16 h-full max-h-full max-w-full w-auto overflow-hidden rounded-xl bg-black ring-1 ring-black/10 dark:ring-white/10 cursor-pointer select-none group"
      >
        {/* Full 9:16 Canvas without horizontal cropping on narrow mobile viewports */}
        <canvas ref={canvasRef} className="h-full w-full object-contain" />

        {/* Top-Right Transparent Mute/Unmute */}
        <div className="absolute right-3.5 top-3.5 z-20">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              toggleMute();
            }}
            aria-label={muted ? "Unmute reel" : "Mute reel"}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 transition-colors cursor-pointer backdrop-blur-xs"
          >
            {muted ? (
              <VolumeX className="h-4 w-4" />
            ) : (
              <Volume2 className="h-4 w-4" />
            )}
          </button>
        </div>

        {/* Center Play Indicator when paused */}
        {!isPlaying && (
          <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-black/15">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-white/20 text-white backdrop-blur-md">
              <Play className="h-6 w-6 fill-white translate-x-0.5" />
            </span>
          </div>
        )}

        {/* Mobile-only Right Action Rail */}
        <div
          onClick={(e) => e.stopPropagation()}
          className="md:hidden absolute right-3 bottom-20 z-20 flex flex-col items-center gap-4 text-white"
        >
          <button
            type="button"
            onClick={() => setLiked((v) => !v)}
            className="flex flex-col items-center gap-1 cursor-pointer"
          >
            <Heart
              className={`h-6 w-6 drop-shadow transition-colors ${
                liked ? "fill-red-500 text-red-500" : "text-white"
              }`}
            />
            <span className="text-[11px] font-semibold drop-shadow">
              {formatCompactCount(safeReport.likesCount + (liked ? 1 : 0))}
            </span>
          </button>

          <div className="flex flex-col items-center gap-1">
            <MessageCircle className="h-6 w-6 drop-shadow" />
            <span className="text-[11px] font-semibold drop-shadow">
              {formatCompactCount(safeReport.commentsCount)}
            </span>
          </div>

          <button
            type="button"
            onClick={handleUseTemplate}
            title="Use this template"
            className="flex flex-col items-center gap-1 cursor-pointer"
          >
            <Send className="h-6 w-6 drop-shadow" />
          </button>

          <button
            type="button"
            onClick={() => setSaved((v) => !v)}
            aria-label="Save reel"
            className="flex flex-col items-center gap-1 cursor-pointer"
          >
            <Bookmark
              className={`h-6 w-6 drop-shadow ${saved ? "fill-white" : ""}`}
            />
          </button>
        </div>

        {/* Bottom-Left Info Overlay (Fades/settles in when active) */}
        <div
          className={`absolute inset-x-0 bottom-0 z-20 bg-linear-to-t from-black/85 via-black/45 to-transparent px-3.5 pb-4 pt-14 pr-14 md:pr-4 text-white space-y-2 transition-all duration-300 ${
            isActive ? "opacity-100 translate-y-0" : "opacity-65 translate-y-1"
          }`}
        >
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-full border border-white/60 bg-white/15 text-[11px] font-bold backdrop-blur-xs">
              {avatarSrc ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={avatarSrc}
                  alt={`@${reel.username}`}
                  onError={() => setAvatarError(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                initials
              )}
            </span>
            <span className="text-xs font-semibold truncate">
              @{reel.username}
            </span>
            <button
              type="button"
              onClick={handleUseTemplate}
              className="shrink-0 rounded-lg border border-white/60 bg-white/10 px-2 py-0.5 text-[11px] font-semibold text-white hover:bg-white/25 transition-colors cursor-pointer backdrop-blur-xs"
            >
              Use Template
            </button>
            {ownerToken && (
              <button
                type="button"
                disabled={unpublishing}
                onClick={handleUnpublish}
                title="Unpublish your Reel"
                className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-red-400/60 bg-red-500/25 px-2 py-0.5 text-[11px] font-semibold text-white hover:bg-red-500/45 transition-colors cursor-pointer backdrop-blur-xs disabled:opacity-50"
              >
                <Trash2 className="h-3 w-3" />
                <span>{unpublishing ? "Removing..." : "Unpublish"}</span>
              </button>
            )}
          </div>

          <p className="text-xs text-white/90 leading-snug">
            {reel.personaTitle} · {reel.personaDescription}
          </p>

          <div className="md:hidden flex items-center gap-1.5 text-[11px] font-medium text-white/80">
            <Music className="h-3 w-3 shrink-0" />
            <span className="truncate">
              {designLabel} · {reel.year} Wrapped
            </span>
          </div>
        </div>

        {/* Interactive Scrubbable Progress Bar (click/drag without toggling pause) */}
        <div
          ref={scrubBarRef}
          onClick={(e) => e.stopPropagation()}
          onPointerDown={(e) => {
            e.stopPropagation();
            isScrubbingRef.current = true;
            e.currentTarget.setPointerCapture(e.pointerId);
            seekFromClientX(e.clientX);
          }}
          onPointerMove={(e) => {
            if (!isScrubbingRef.current) return;
            e.stopPropagation();
            seekFromClientX(e.clientX);
          }}
          onPointerUp={(e) => {
            if (!isScrubbingRef.current) return;
            e.stopPropagation();
            isScrubbingRef.current = false;
            if (e.currentTarget.hasPointerCapture(e.pointerId)) {
              e.currentTarget.releasePointerCapture(e.pointerId);
            }
          }}
          onPointerCancel={() => {
            isScrubbingRef.current = false;
          }}
          role="slider"
          aria-label="Seek reel"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progressPct)}
          className="group/bar absolute inset-x-0 bottom-0 z-30 flex h-4 items-end cursor-pointer touch-none"
        >
          <div className="relative h-0.75 w-full bg-white/25 transition-all group-hover/bar:h-1.5">
            <div
              ref={progressFillRef}
              className="h-full bg-white/95"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Desktop Right Action Rail (Outside Reel div) */}
      <div
        className={`hidden md:flex w-12 shrink-0 flex-col items-center gap-5 pb-4 text-[#262626] dark:text-[#f5f5f5] transition-opacity duration-300 ${
          isActive ? "opacity-100" : "opacity-50"
        }`}
      >
        <button
          type="button"
          onClick={() => setLiked((v) => !v)}
          className="flex flex-col items-center gap-1 cursor-pointer hover:opacity-75 active:scale-90 transition-all"
        >
          <Heart
            className={`h-6 w-6 transition-colors ${
              liked ? "fill-red-500 text-red-500" : ""
            }`}
          />
          <span className="text-[11px] font-semibold">
            {formatCompactCount(safeReport.likesCount + (liked ? 1 : 0))}
          </span>
        </button>

        <div className="flex flex-col items-center gap-1">
          <MessageCircle className="h-6 w-6" />
          <span className="text-[11px] font-semibold">
            {formatCompactCount(safeReport.commentsCount)}
          </span>
        </div>

        <button
          type="button"
          onClick={handleUseTemplate}
          title="Use this template"
          className="flex flex-col items-center gap-1 cursor-pointer hover:opacity-75 transition-opacity"
        >
          <Send className="h-6 w-6" />
        </button>

        <button
          type="button"
          onClick={() => setSaved((v) => !v)}
          aria-label="Save reel"
          className="flex flex-col items-center gap-1 cursor-pointer hover:opacity-75 transition-opacity"
        >
          <Bookmark className={`h-6 w-6 ${saved ? "fill-current" : ""}`} />
        </button>

        <div
          className="relative"
          onMouseEnter={() => setMusicHovered(true)}
          onMouseLeave={() => {
            setMusicHovered(false);
            setMusicOpen(false);
          }}
        >
          {showMusicPopover && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="pointer-events-none absolute left-full bottom-0 ml-3 z-30 w-60 rounded-2xl border border-white/15 bg-neutral-950/92 px-3.5 py-2.5 text-white shadow-2xl backdrop-blur-xl text-left"
            >
              <div className="flex items-center gap-3">
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-linear-to-br ${trackAccent} shadow-md ring-1 ring-white/20`}
                >
                  {!muted && isPlaying ? (
                    <span className="flex items-end gap-0.5 h-3.5" aria-hidden="true">
                      <span className="w-0.5 h-2 rounded-full bg-white animate-pulse" />
                      <span className="w-0.5 h-3.5 rounded-full bg-white animate-pulse [animation-delay:150ms]" />
                      <span className="w-0.5 h-2.5 rounded-full bg-white animate-pulse [animation-delay:300ms]" />
                    </span>
                  ) : (
                    <Music className="h-4 w-4 text-white" />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-white truncate">
                    {trackTitle}
                  </p>
                  <p className="flex items-center gap-1.5 text-[11px] text-white/75 truncate">
                    <span>{designLabel}</span>
                    <span>·</span>
                    <span
                      className={
                        !muted && isPlaying
                          ? "font-semibold text-emerald-400"
                          : "text-white/55"
                      }
                    >
                      {muted ? "Muted" : isPlaying ? "Playing" : "Paused"}
                    </span>
                  </p>
                </div>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              toggleMute();
              setMusicOpen(true);
            }}
            aria-label={`${trackTitle} · ${designLabel}`}
            aria-expanded={showMusicPopover}
            className={`flex h-7 w-7 items-center justify-center rounded-lg bg-linear-to-br ${trackAccent} text-white shadow-sm ring-1 ring-black/10 dark:ring-white/20 hover:scale-105 active:scale-95 transition-transform cursor-pointer`}
          >
            {!muted && isPlaying ? (
              <span className="flex items-end gap-0.5 h-3" aria-hidden="true">
                <span className="w-0.5 h-1.5 rounded-full bg-white animate-pulse" />
                <span className="w-0.5 h-3 rounded-full bg-white animate-pulse [animation-delay:150ms]" />
                <span className="w-0.5 h-2 rounded-full bg-white animate-pulse [animation-delay:300ms]" />
              </span>
            ) : (
              <Music className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
