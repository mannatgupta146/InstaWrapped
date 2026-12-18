"use client";

import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  EyeOff,
  Heart,
  Image as ImageIcon,
  Images,
  Maximize2,
  MessageCircle,
  Minimize2,
  Pause,
  Play,
  Search,
  Sparkles,
  Trophy,
  User,
  Users,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { Button } from "@/components";
import { anonymizeReportData } from "@/lib/analytics/anonymize";
import {
  buildWrappedSlides,
  downloadAllSlidesZip,
  downloadSingleSlidePng,
  downloadWrappedVideo,
  startWrappedSynthTrack,
  type CardRatio,
  type SlideIconType,
} from "@/lib/export/mediaExport";
import type { WrappedReportData } from "@/types";

const RATIO_OPTIONS: Array<{
  id: CardRatio;
  label: string;
  frameClass: string;
  fullscreenClass: string;
}> = [
  {
    id: "wide",
    label: "Wide",
    frameClass: "w-full h-135 sm:h-145",
    fullscreenClass: "w-full max-w-5xl min-h-[82vh]",
  },
  {
    id: "9:16",
    label: "9:16",
    frameClass: "mx-auto w-full max-w-sm aspect-9/16",
    fullscreenClass: "h-[92vh] max-w-[94vw] aspect-9/16",
  },
  {
    id: "4:5",
    label: "4:5",
    frameClass: "mx-auto w-full max-w-md aspect-4/5",
    fullscreenClass: "h-[90vh] max-w-[94vw] aspect-4/5",
  },
  {
    id: "1:1",
    label: "1:1",
    frameClass: "mx-auto w-full max-w-lg aspect-square",
    fullscreenClass: "h-[88vh] max-w-[94vw] aspect-square",
  },
];

const SLIDE_MS = 2200;

interface StoryDeckProps {
  data: WrappedReportData;
}

export function StoryDeck({ data }: StoryDeckProps) {
  const [index, setIndex] = useState(0);
  const [ratio, setRatio] = useState<CardRatio>("wide");
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [videoPct, setVideoPct] = useState<number>(0);
  const [withMusic, setWithMusic] = useState<boolean>(true);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [hideNames, setHideNames] = useState<boolean>(false);
  const [slideProgress, setSlideProgress] = useState<number>(100);

  const audioRef = useRef<{ stop: () => void } | null>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const controlsRef = useRef<HTMLDivElement | null>(null);
  const pendingScrollTopRef = useRef<number | null>(null);
  const savedScrollYRef = useRef<number | null>(null);
  const effectiveData = useMemo(
    () => (hideNames ? anonymizeReportData(data) : data),
    [data, hideNames]
  );
  const slides = useMemo(
    () => buildWrappedSlides(effectiveData, { hideNames }),
    [effectiveData, hideNames]
  );

  useEffect(() => {
    const onFsChange = () => {
      const active = Boolean(document.fullscreenElement);
      setIsFullscreen(active);
      if (!active) {
        const restore = () => {
          if (savedScrollYRef.current !== null) {
            window.scrollTo({
              top: savedScrollYRef.current,
              behavior: "instant" as ScrollBehavior,
            });
          } else {
            cardRef.current?.scrollIntoView({
              block: "center",
              behavior: "instant" as ScrollBehavior,
            });
          }
        };
        requestAnimationFrame(restore);
        window.setTimeout(restore, 80);
      }
    };
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  const toggleFullscreen = async () => {
    if (!cardRef.current) return;
    if (document.fullscreenElement) {
      await document.exitFullscreen();
    } else if (cardRef.current.requestFullscreen) {
      savedScrollYRef.current = window.scrollY;
      await cardRef.current.requestFullscreen();
    }
  };

  const handleRatioChange = (nextRatio: CardRatio) => {
    if (controlsRef.current) {
      pendingScrollTopRef.current = controlsRef.current.getBoundingClientRect().top;
    }
    setRatio(nextRatio);
  };

  useLayoutEffect(() => {
    if (pendingScrollTopRef.current === null || !controlsRef.current) return;
    const nextTop = controlsRef.current.getBoundingClientRect().top;
    const delta = nextTop - pendingScrollTopRef.current;
    pendingScrollTopRef.current = null;
    if (Math.abs(delta) > 1) {
      window.scrollBy({ top: delta, behavior: "instant" as ScrollBehavior });
    }
  }, [ratio]);

  const stopPlayback = () => {
    setIsPlaying(false);
    setSlideProgress(100);
    audioRef.current?.stop();
    audioRef.current = null;
  };

  useEffect(() => {
    if (!isPlaying) return;

    const remainingSlides = slides.length - index;
    if (withMusic) {
      audioRef.current = startWrappedSynthTrack(remainingSlides * SLIDE_MS, {
        connectSpeakers: true,
      });
    }

    let currentIdx = index;
    let slideStart = performance.now();
    let rafId = 0;

    const tick = () => {
      const elapsed = performance.now() - slideStart;
      if (elapsed >= SLIDE_MS) {
        if (currentIdx + 1 >= slides.length) {
          stopPlayback();
          return;
        }
        currentIdx += 1;
        slideStart = performance.now();
        setIndex(currentIdx);
        setSlideProgress(0);
      } else {
        setSlideProgress(Math.round((elapsed / SLIDE_MS) * 100));
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      audioRef.current?.stop();
      audioRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPlaying]);

  const togglePlay = () => {
    if (isPlaying) {
      stopPlayback();
    } else {
      if (index === slides.length - 1) setIndex(0);
      setSlideProgress(0);
      setIsPlaying(true);
    }
  };

  const themes = [
    {
      bg: "from-[#1a0b2e] via-[#831843] to-[#f97316]",
      orb1: "bg-pink-400/35",
      orb2: "bg-amber-300/30",
    },
    {
      bg: "from-[#0f0c29] via-[#5b21b6] to-[#ec4899]",
      orb1: "bg-violet-400/35",
      orb2: "bg-fuchsia-300/30",
    },
    {
      bg: "from-[#2d0a18] via-[#dc2626] to-[#fb923c]",
      orb1: "bg-orange-300/35",
      orb2: "bg-rose-400/30",
    },
    {
      bg: "from-[#091540] via-[#1d4ed8] to-[#7c3aed]",
      orb1: "bg-cyan-400/35",
      orb2: "bg-indigo-300/30",
    },
    {
      bg: "from-[#022c22] via-[#0d9488] to-[#06b6d4]",
      orb1: "bg-emerald-300/35",
      orb2: "bg-cyan-300/30",
    },
    {
      bg: "from-[#0c1445] via-[#0284c7] to-[#4f46e5]",
      orb1: "bg-sky-300/35",
      orb2: "bg-blue-400/30",
    },
    {
      bg: "from-[#09090b] via-[#701a75] to-[#4c1d95]",
      orb1: "bg-fuchsia-400/30",
      orb2: "bg-purple-300/25",
    },
    {
      bg: "from-[#1e1b4b] via-[#be185d] to-[#2563eb]",
      orb1: "bg-rose-400/35",
      orb2: "bg-blue-300/30",
    },
  ];

  const current = slides[index];
  const theme = themes[index % themes.length];
  const activeRatio = RATIO_OPTIONS.find((r) => r.id === ratio) ?? RATIO_OPTIONS[0];

  const prev = () => {
    stopPlayback();
    setIndex((i) => Math.max(0, i - 1));
  };
  const next = () => {
    stopPlayback();
    setIndex((i) => Math.min(slides.length - 1, i + 1));
  };

  const handleDownloadSlide = async () => {
    stopPlayback();
    setBusyAction("png");
    try {
      await downloadSingleSlidePng(slides, index, ratio, effectiveData.username);
    } finally {
      setBusyAction(null);
    }
  };

  const handleDownloadAllPngs = async () => {
    stopPlayback();
    setBusyAction("zip");
    try {
      await downloadAllSlidesZip(slides, ratio, effectiveData.username);
    } finally {
      setBusyAction(null);
    }
  };

  const handleDownloadVideo = async () => {
    stopPlayback();
    setBusyAction("video");
    setVideoPct(0);
    try {
      await downloadWrappedVideo(
        slides,
        ratio,
        effectiveData.username,
        setVideoPct,
        withMusic
      );
    } finally {
      setBusyAction(null);
    }
  };

  const SLIDE_ICONS: Record<SlideIconType, React.ComponentType<{ className?: string }>> = {
    user: User,
    circle: Users,
    heart: Heart,
    dm: MessageCircle,
    trophy: Trophy,
    search: Search,
    persona: Sparkles,
    sparkles: Sparkles,
  };
  const BadgeIcon = SLIDE_ICONS[current.icon] ?? Sparkles;

  return (
    <div className="w-full space-y-3">
      {/* Controls Above Story Slide */}
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-[#737373] dark:text-[#a8a8a8]">
          Story Slides
        </span>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => {
              if (isPlaying) stopPlayback();
              setWithMusic((v) => !v);
            }}
          >
            {withMusic ? (
              <>
                <Volume2 className="h-3.5 w-3.5 text-[#0095f6]" />
                Music
              </>
            ) : (
              <>
                <VolumeX className="h-3.5 w-3.5" />
                Muted
              </>
            )}
          </Button>
          <Button
            type="button"
            variant={hideNames ? "primary" : "secondary"}
            size="sm"
            onClick={() => setHideNames((v) => !v)}
            title="Hide usernames and chat names while keeping all numbers"
          >
            {hideNames ? (
              <>
                <EyeOff className="h-3.5 w-3.5" />
                Names Hidden
              </>
            ) : (
              <>
                <Eye className="h-3.5 w-3.5" />
                Hide Names
              </>
            )}
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={toggleFullscreen}
          >
            {isFullscreen ? (
              <>
                <Minimize2 className="h-3.5 w-3.5" />
                Exit
              </>
            ) : (
              <>
                <Maximize2 className="h-3.5 w-3.5" />
                Fullscreen
              </>
            )}
          </Button>
        </div>
      </div>

      {/* 3D Layered Story Card (Fullscreen wrapper preserves selected aspect ratio) */}
      <div
        ref={cardRef}
        className={
          isFullscreen
            ? "relative flex h-screen w-screen items-center justify-center bg-white dark:bg-black p-4"
            : "w-full"
        }
      >
        {isFullscreen && (
          <button
            type="button"
            onClick={toggleFullscreen}
            aria-label="Exit fullscreen"
            className="absolute right-4 top-4 z-50 inline-flex items-center gap-1.5 rounded-full bg-black/70 dark:bg-white/20 px-3.5 py-2 text-xs font-semibold text-white shadow-lg hover:bg-black/85 dark:hover:bg-white/30 cursor-pointer backdrop-blur-xs"
          >
            <X className="h-4 w-4" />
            <span>Exit</span>
          </button>
        )}
        <div
          className={`relative overflow-hidden rounded-3xl bg-linear-to-br ${theme.bg} p-6 sm:p-8 text-white shadow-2xl ${
            isFullscreen ? activeRatio.fullscreenClass : activeRatio.frameClass
          } flex flex-col justify-between select-none transition-all duration-300`}
        >
        {/* 3D Ambient Spheres & Perspective Glow */}
        <div
          className={`pointer-events-none absolute -top-20 -right-16 h-64 w-64 rounded-full ${theme.orb1} blur-3xl`}
        />
        <div
          className={`pointer-events-none absolute -bottom-24 -left-16 h-72 w-72 rounded-full ${theme.orb2} blur-3xl`}
        />
        {/* Decorative 3D Floating Glass Rings */}
        <div className="pointer-events-none absolute top-14 -right-12 h-44 w-44 rounded-full border border-white/15 bg-white/5 shadow-[inset_0_2px_12px_rgba(255,255,255,0.25)] rotate-12" />
        <div className="pointer-events-none absolute bottom-16 -left-10 h-32 w-32 rounded-3xl border border-white/15 bg-white/5 shadow-[inset_0_2px_10px_rgba(255,255,255,0.2)] -rotate-12" />

        {/* Top story progress bars */}
        <div className="relative z-10 space-y-3">
          <div className="flex gap-1.5">
            {slides.map((_, i) => {
              const widthPct =
                i < index ? 100 : i === index ? slideProgress : 0;
              return (
                <button
                  key={i}
                  type="button"
                  aria-label={`Go to slide ${i + 1}`}
                  onClick={() => {
                    stopPlayback();
                    setIndex(i);
                  }}
                  className="h-1 flex-1 overflow-hidden rounded-full bg-white/25 cursor-pointer"
                >
                  <div
                    className="h-full rounded-full bg-white shadow-[0_0_8px_rgba(255,255,255,0.8)]"
                    style={{ width: `${widthPct}%` }}
                  />
                </button>
              );
            })}
          </div>
          <p className="whitespace-nowrap text-[10px] sm:text-[11px] font-bold tracking-widest uppercase text-white/80">
            {current.eyebrow}
          </p>
        </div>

        {/* 3D Floating Center Stage (no heavy outer box) */}
        <div className="relative z-10 my-auto min-h-0 py-2">
          <div
            className={`text-center ${
              ratio === "1:1"
                ? "px-2 space-y-2.5 max-h-full overflow-y-auto"
                : "px-2 sm:px-6 space-y-4"
            }`}
          >
            <h3
              className={`font-black tracking-tight leading-tight wrap-break-word drop-shadow-[0_4px_16px_rgba(0,0,0,0.35)] ${
                ratio === "1:1" ? "text-2xl sm:text-4xl" : "text-3xl sm:text-5xl"
              }`}
            >
              {current.title}
            </h3>
            <div className="inline-block rounded-2xl border border-white/25 bg-white/15 px-4 py-1.5 text-sm sm:text-base font-bold shadow-[0_8px_20px_rgba(0,0,0,0.2)] backdrop-blur-sm">
              {current.stat}
            </div>
            <p className="mx-auto max-w-md text-xs sm:text-sm text-white/90 leading-relaxed">
              {current.subtitle}
            </p>

            {/* Individual Floating Glass Stat Tiles */}
            {current.stats && current.stats.length > 0 && (
              <div
                className={`grid gap-2.5 pt-2 text-left ${
                  current.stats.length > 4
                    ? "grid-cols-2 sm:grid-cols-3"
                    : "grid-cols-2"
                }`}
              >
                {current.stats.map((cell) => (
                  <div
                    key={cell.label}
                    className="rounded-2xl border border-white/15 bg-white/10 px-3.5 py-2.5 backdrop-blur-xs space-y-0.5 min-w-0"
                  >
                    <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-white/75 whitespace-nowrap">
                      {cell.label}
                    </p>
                    <p className="text-base sm:text-lg font-extrabold leading-snug wrap-break-word tabular-nums">
                      {cell.value}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {current.list && current.list.length > 0 && (
              <ul className="rounded-2xl border border-white/15 bg-white/10 px-4 py-1 backdrop-blur-xs divide-y divide-white/10 text-left text-xs sm:text-sm">
                {current.list.map((row, idx) => {
                  const match = row.match(/^\d+\.\s+(.+?)\s+\(([^)]+)\)$/);
                  const label = match ? match[1] : row.replace(/^\d+\.\s+/, "");
                  const count = match ? match[2] : "";
                  return (
                    <li
                      key={row}
                      className="flex items-center justify-between gap-3 py-2"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-[10px] font-black ${
                            idx === 0
                              ? "bg-white text-[#120822]"
                              : "bg-white/15 text-white"
                          }`}
                        >
                          {idx + 1}
                        </span>
                        <span
                          className={`truncate ${
                            idx === 0 ? "font-extrabold" : "font-semibold"
                          } text-white`}
                        >
                          {label}
                        </span>
                      </div>
                      {count && (
                        <span className="shrink-0 font-bold text-white/85 tabular-nums">
                          {count}
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>

        {/* Bottom Player Controls */}
        <div className="relative z-10 flex items-center justify-between pt-4 border-t border-white/15">
          <button
            type="button"
            onClick={prev}
            disabled={index === 0}
            className="flex items-center gap-1 rounded-xl border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold hover:bg-white/20 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed backdrop-blur-xs"
          >
            <ChevronLeft className="h-4 w-4" />
            Prev
          </button>

          <button
            type="button"
            onClick={togglePlay}
            className="flex items-center gap-1.5 rounded-xl border border-white/30 bg-white/20 px-4 py-1.5 text-xs font-semibold shadow-sm hover:bg-white/30 cursor-pointer backdrop-blur-xs"
          >
            {isPlaying ? (
              <>
                <Pause className="h-3.5 w-3.5" />
                <span>Pause ({index + 1}/{slides.length})</span>
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5" />
                <span>Play ({index + 1}/{slides.length})</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={next}
            disabled={index === slides.length - 1}
            className="flex items-center gap-1 rounded-xl border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold hover:bg-white/20 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed backdrop-blur-xs"
          >
            Next
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
        </div>
      </div>

      {/* Bottom Controls: Ratio Switcher + Export Actions */}
      <div
        ref={controlsRef}
        className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 pt-1"
      >
        <div className="flex flex-wrap items-center gap-1.5">
          {RATIO_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => handleRatioChange(opt.id)}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                ratio === opt.id
                  ? "bg-[#262626] dark:bg-[#f5f5f5] text-white dark:text-black"
                  : "bg-[#efefef] dark:bg-[#262626] text-[#262626] dark:text-[#f5f5f5] hover:bg-[#e2e2e2] dark:hover:bg-[#363636]"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            className="min-w-24 justify-center whitespace-nowrap"
            disabled={busyAction !== null}
            onClick={handleDownloadSlide}
          >
            <ImageIcon className="h-3.5 w-3.5" />
            {busyAction === "png" ? "Saving..." : "Save PNG"}
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            className="min-w-24 justify-center whitespace-nowrap"
            disabled={busyAction !== null}
            onClick={handleDownloadAllPngs}
          >
            <Images className="h-3.5 w-3.5" />
            {busyAction === "zip" ? "Packing..." : "All PNGs"}
          </Button>
          <Button
            type="button"
            size="sm"
            className="min-w-28 justify-center whitespace-nowrap tabular-nums"
            disabled={busyAction !== null}
            onClick={handleDownloadVideo}
          >
            <Download className="h-3.5 w-3.5" />
            {busyAction === "video" ? `${videoPct}%` : "Save Video"}
          </Button>
        </div>
      </div>
    </div>
  );
}
