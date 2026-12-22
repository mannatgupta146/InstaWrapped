"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Bookmark,
  EyeOff,
  Heart,
  MessageCircle,
  Music,
  Play,
  Send,
  Volume2,
  VolumeX,
} from "lucide-react";
import { anonymizeReportData } from "@/lib/analytics/anonymize";
import { formatCompactCount } from "@/lib/formatters";
import {
  ABYSS_TOTAL_MS,
  CAPTURED_TOTAL_MS,
  MERCURY_TOTAL_MS,
  VIDEO_DESIGNS,
  buildWrappedSlides,
  drawSlideToCanvas,
  getAbyssAtMs,
  getCapturedAtMs,
  getChapterAtMs,
  getMercuryAtMs,
  getTotalVideoMs,
  preloadAbyssAssets,
  preloadCapturedAssets,
  preloadCosmicAssets,
  startAbyssAudioTrack,
  startCapturedAudioTrack,
  startMercuryAudioTrack,
  startWrappedSynthTrack,
} from "@/lib/export/mediaExport";
import type { CommunityReel } from "@/lib/reels/types";

interface ReelPreviewCardProps {
  reel: CommunityReel;
  isActive?: boolean;
}

export function ReelPreviewCard({ reel, isActive = true }: ReelPreviewCardProps) {
  const router = useRouter();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioRef = useRef<{ stop: () => void } | null>(null);
  const [isPlaying, setIsPlaying] = useState(isActive);
  const [muted, setMuted] = useState(true);
  const [liked, setLiked] = useState(false);
  const [saved, setSaved] = useState(false);
  const [progressPct, setProgressPct] = useState(0);
  const elapsedRef = useRef(0);

  useEffect(() => {
    setIsPlaying(isActive);
    if (!isActive) {
      elapsedRef.current = 0;
      setProgressPct(0);
    }
  }, [isActive, reel.id]);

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
          : getTotalVideoMs(slides.length);

  const designLabel =
    VIDEO_DESIGNS.find((d) => d.id === reel.designId)?.label ?? reel.designId;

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

  // Draw settled 9:16 preview frame when paused
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || isPlaying) return;

    const previewMs =
      reel.designId === "abyss" ? 9500 : Math.min(totalMs * 0.28, 9000);
    const renderFrame = () => {
      if (!canvasRef.current) return;
      if (reel.designId === "captured") {
        const c = getCapturedAtMs(previewMs);
        drawSlideToCanvas(
          canvasRef.current,
          slides,
          c.sceneIndex,
          "9:16",
          0.55,
          reel.designId
        );
      } else if (reel.designId === "mercury") {
        const m = getMercuryAtMs(previewMs);
        drawSlideToCanvas(
          canvasRef.current,
          slides,
          m.sceneIndex,
          "9:16",
          0.55,
          reel.designId
        );
      } else if (reel.designId === "abyss") {
        const a = getAbyssAtMs(previewMs);
        drawSlideToCanvas(
          canvasRef.current,
          slides,
          a.sceneIndex,
          "9:16",
          0.58,
          reel.designId
        );
      } else {
        const ch = getChapterAtMs(previewMs, slides.length);
        drawSlideToCanvas(
          canvasRef.current,
          slides,
          ch.slideIndex,
          "9:16",
          0.58,
          reel.designId
        );
      }
    };

    renderFrame();
    let cancelled = false;
    if (reel.designId !== "mercury") {
      const loader =
        reel.designId === "captured"
          ? preloadCapturedAssets()
          : reel.designId === "abyss"
            ? preloadAbyssAssets()
            : preloadCosmicAssets();
      void loader.then(() => {
        if (!cancelled) renderFrame();
      });
    }
    return () => {
      cancelled = true;
    };
  }, [isPlaying, reel.designId, slides, totalMs]);

  // Live 60fps Reels playback loop
  useEffect(() => {
    if (!isPlaying) return;
    const startWall = performance.now() - elapsedRef.current;
    let rafId = 0;

    const tick = () => {
      const nextMs = (performance.now() - startWall) % totalMs;
      elapsedRef.current = nextMs;
      setProgressPct((nextMs / totalMs) * 100);
      const canvas = canvasRef.current;
      if (canvas) {
        if (reel.designId === "captured") {
          const c = getCapturedAtMs(nextMs);
          drawSlideToCanvas(
            canvas,
            slides,
            c.sceneIndex,
            "9:16",
            c.sceneProgress,
            reel.designId
          );
        } else if (reel.designId === "mercury") {
          const m = getMercuryAtMs(nextMs);
          drawSlideToCanvas(
            canvas,
            slides,
            m.sceneIndex,
            "9:16",
            m.sceneProgress,
            reel.designId
          );
        } else if (reel.designId === "abyss") {
          const a = getAbyssAtMs(nextMs);
          drawSlideToCanvas(
            canvas,
            slides,
            a.sceneIndex,
            "9:16",
            a.sceneProgress,
            reel.designId
          );
        } else {
          const ch = getChapterAtMs(nextMs, slides.length);
          drawSlideToCanvas(
            canvas,
            slides,
            ch.slideIndex,
            "9:16",
            ch.slideProgress,
            reel.designId
          );
        }
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, reel.designId, slides, totalMs]);

  const handleUseTemplate = (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      sessionStorage.setItem("instawrapped-preferred-design", reel.designId);
    } catch {
      // ignore storage errors
    }
    router.push("/report");
  };

  const initials = reel.username.slice(0, 2).toUpperCase();

  return (
    <div
      onClick={() => setIsPlaying((v) => !v)}
      className="relative h-full w-full overflow-hidden bg-black cursor-pointer select-none group"
    >
      {/* Full-bleed 9:16 Canvas */}
      <canvas ref={canvasRef} className="h-full w-full object-cover" />

      {/* Top Overlay: Names Hidden indicator (if opted in) + Mute/Unmute */}
      <div className="absolute inset-x-0 top-0 z-20 flex items-center justify-between px-3.5 pt-3.5 bg-linear-to-b from-black/55 to-transparent pb-6">
        <div className="flex items-center gap-2">
          {reel.hideNamesInVideo && (
            <span className="inline-flex items-center gap-1 rounded-full bg-black/50 px-2.5 py-1 text-[11px] font-semibold text-white/95 backdrop-blur-xs">
              <EyeOff className="h-3 w-3" />
              <span>Names hidden</span>
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setMuted((v) => !v);
          }}
          aria-label={muted ? "Unmute reel" : "Mute reel"}
          className="flex h-8 w-8 items-center justify-center rounded-full bg-black/50 text-white hover:bg-black/70 transition-colors cursor-pointer backdrop-blur-xs"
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
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-md">
            <Play className="h-6 w-6 fill-white translate-x-0.5" />
          </span>
        </div>
      )}

      {/* Right-Side Instagram Reels Action Rail */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="absolute right-3 bottom-20 z-20 flex flex-col items-center gap-4 text-white"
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

      {/* Bottom-Left Instagram Reels Info Overlay */}
      <div className="absolute inset-x-0 bottom-0 z-20 bg-linear-to-t from-black/85 via-black/45 to-transparent px-3.5 pb-4 pt-14 pr-14 text-white space-y-2">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/60 bg-white/15 text-xs font-bold backdrop-blur-xs">
            {initials}
          </span>
          <span className="text-sm font-semibold truncate">
            @{reel.username}
          </span>
          <button
            type="button"
            onClick={handleUseTemplate}
            className="shrink-0 rounded-lg border border-white/60 bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-white/25 transition-colors cursor-pointer backdrop-blur-xs"
          >
            Use Template
          </button>
        </div>

        <p className="text-xs text-white/90 line-clamp-2 leading-snug">
          {reel.personaTitle} · {reel.personaDescription}
        </p>

        <div className="flex items-center gap-1.5 text-[11px] font-medium text-white/80">
          <Music className="h-3 w-3 shrink-0" />
          <span className="truncate">
            {designLabel} · {reel.year} Wrapped
          </span>
        </div>
      </div>

      {/* Thin Bottom Reels Progress Bar */}
      <div className="absolute inset-x-0 bottom-0 z-30 h-0.5 bg-white/25">
        <div
          className="h-full bg-white transition-[width] duration-75"
          style={{ width: `${progressPct}%` }}
        />
      </div>
    </div>
  );
}
