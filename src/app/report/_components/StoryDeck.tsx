"use client";

import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  ChevronDown,
  Download,
  Eye,
  EyeOff,
  Layout,
  Maximize2,
  Minimize2,
  Music,
  Pause,
  Play,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { Button } from "@/components";
import { anonymizeReportData } from "@/lib/analytics/anonymize";
import {
  ABYSS_TOTAL_MS,
  CAPTURED_TOTAL_MS,
  MERCURY_TOTAL_MS,
  MUSIC_TRACKS,
  VELOCITY_TOTAL_MS,
  VIDEO_DESIGNS,
  buildWrappedSlides,
  downloadWrappedVideo,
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
  type AbyssAudioHandle,
  type CapturedAudioHandle,
  type MercuryAudioHandle,
  type VelocityAudioHandle,
  type CardRatio,
  type MusicTrackId,
  type VideoDesignId,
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
      frameClass: "w-full max-w-[453px] sm:max-w-[693px] aspect-4/3",
      fullscreenClass: "h-[82vh] max-w-[94vw] aspect-4/3",
    },
    {
      id: "9:16",
      label: "Story 9:16",
      frameClass: "h-full aspect-9/16",
      fullscreenClass: "h-[92vh] max-w-[94vw] aspect-9/16",
    },
    {
      id: "4:5",
      label: "Reel 4:5",
      frameClass: "h-full aspect-4/5",
      fullscreenClass: "h-[90vh] max-w-[94vw] aspect-4/5",
    },
    {
      id: "1:1",
      label: "Square 1:1",
      frameClass: "h-full max-w-full aspect-square",
      fullscreenClass: "h-[88vh] max-w-[94vw] aspect-square",
    },
  ];


function formatVideoTime(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

interface StoryDeckProps {
  data: WrappedReportData;
  designId?: VideoDesignId;
  onDesignChange?: (id: VideoDesignId) => void;
}

export function StoryDeck({
  data,
  designId: controlledDesignId,
  onDesignChange,
}: StoryDeckProps) {
  const [ratio, setRatio] = useState<CardRatio>("wide");
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [videoPct, setVideoPct] = useState<number>(0);
  const [withMusic, setWithMusic] = useState<boolean>(true);
  const [withSfx, setWithSfx] = useState<boolean>(true);
  const [musicVolume, setMusicVolume] = useState<number>(0.85);
  const [sfxVolume, setSfxVolume] = useState<number>(0.75);
  const [audioMenuOpen, setAudioMenuOpen] = useState<boolean>(false);
  const [trackId, setTrackId] = useState<MusicTrackId>("memories");
  const [trackMenuOpen, setTrackMenuOpen] = useState<boolean>(false);
  const [internalDesignId, setInternalDesignId] = useState<VideoDesignId>("editorial");
  const designId = controlledDesignId ?? internalDesignId;
  const setDesignId = (next: VideoDesignId) => {
    setInternalDesignId(next);
    onDesignChange?.(next);
  };
  const [designMenuOpen, setDesignMenuOpen] = useState<boolean>(false);

  useEffect(() => {
    try {
      const preferred = sessionStorage.getItem("instawrapped-preferred-design");
      if (
        preferred === "editorial" ||
        preferred === "captured" ||
        preferred === "mercury" ||
        preferred === "abyss" ||
        preferred === "velocity"
      ) {
        setDesignId(preferred);
        sessionStorage.removeItem("instawrapped-preferred-design");
      }
    } catch {
      // ignore storage errors
    }
  }, []);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [hideNames, setHideNames] = useState<boolean>(false);
  const [elapsedMs, setElapsedMs] = useState<number>(0);
  const [isSwitching, setIsSwitching] = useState<boolean>(false);
  const didMountSwitchRef = useRef<boolean>(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioRef = useRef<{ stop: () => void } | null>(null);
  const capturedAudioRef = useRef<
    CapturedAudioHandle | MercuryAudioHandle | AbyssAudioHandle | VelocityAudioHandle | null
  >(null);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const controlsRef = useRef<HTMLDivElement | null>(null);
  const trackMenuRef = useRef<HTMLDivElement | null>(null);
  const designMenuRef = useRef<HTMLDivElement | null>(null);
  const audioMenuRef = useRef<HTMLDivElement | null>(null);
  const pendingScrollTopRef = useRef<number | null>(null);
  const savedScrollYRef = useRef<number | null>(null);
  const playOriginRef = useRef<{ offsetMs: number; wallMs: number }>({
    offsetMs: 0,
    wallMs: 0,
  });
  const elapsedRef = useRef<number>(0);

  const effectiveData = useMemo(
    () => (hideNames ? anonymizeReportData(data) : data),
    [data, hideNames]
  );
  const slides = useMemo(
    () => buildWrappedSlides(effectiveData, { hideNames }),
    [effectiveData, hideNames]
  );
  const totalMs =
    designId === "captured"
      ? CAPTURED_TOTAL_MS
      : designId === "mercury"
        ? MERCURY_TOTAL_MS
        : designId === "abyss"
          ? ABYSS_TOTAL_MS
          : designId === "velocity"
            ? VELOCITY_TOTAL_MS
            : getTotalVideoMs(slides.length);
  const isCosmicLocked = designId === "editorial";
  const effectiveTrackId: MusicTrackId = "memories";
  const effectiveWithMusic = withMusic;

  useEffect(() => {
    if (!trackMenuOpen && !designMenuOpen && !audioMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (
        trackMenuRef.current &&
        !trackMenuRef.current.contains(e.target as Node)
      ) {
        setTrackMenuOpen(false);
      }
      if (
        designMenuRef.current &&
        !designMenuRef.current.contains(e.target as Node)
      ) {
        setDesignMenuOpen(false);
      }
      if (
        audioMenuRef.current &&
        !audioMenuRef.current.contains(e.target as Node)
      ) {
        setAudioMenuOpen(false);
      }
    };
    window.addEventListener("mousedown", handleOutside);
    return () => window.removeEventListener("mousedown", handleOutside);
  }, [trackMenuOpen, designMenuOpen, audioMenuOpen]);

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

  useEffect(() => {
    if (!didMountSwitchRef.current) {
      didMountSwitchRef.current = true;
      return;
    }
    setIsSwitching(true);
    const timer = window.setTimeout(() => {
      setIsSwitching(false);
    }, 140);
    return () => window.clearTimeout(timer);
  }, [designId, ratio]);

  useEffect(() => {
    elapsedRef.current = 0;
    setElapsedMs(0);
  }, [designId]);

  const stopPlayback = () => {
    setIsPlaying(false);
    audioRef.current?.stop();
    audioRef.current = null;
    capturedAudioRef.current?.stop();
    capturedAudioRef.current = null;
  };

  // Start/stop synchronized audio when playing or switching design
  useEffect(() => {
    audioRef.current?.stop();
    audioRef.current = null;
    capturedAudioRef.current?.stop();
    capturedAudioRef.current = null;

    if (!isPlaying) return;

    if (designId === "captured") {
      capturedAudioRef.current = startCapturedAudioTrack({
        connectSpeakers: true,
        startOffsetMs: elapsedRef.current,
        withMusic,
        musicVolume,
        withSfx,
        sfxVolume,
      });
    } else if (designId === "mercury") {
      capturedAudioRef.current = startMercuryAudioTrack({
        connectSpeakers: true,
        startOffsetMs: elapsedRef.current,
        withMusic,
        musicVolume,
        withSfx,
        sfxVolume,
      });
    } else if (designId === "abyss") {
      capturedAudioRef.current = startAbyssAudioTrack({
        connectSpeakers: true,
        startOffsetMs: elapsedRef.current,
        withMusic,
        musicVolume,
        withSfx,
        sfxVolume,
      });
    } else if (designId === "velocity") {
      capturedAudioRef.current = startVelocityAudioTrack({
        connectSpeakers: true,
        startOffsetMs: elapsedRef.current,
        withMusic,
        musicVolume,
        withSfx,
        sfxVolume,
      });
    } else if (effectiveWithMusic) {
      const remainingMs = Math.max(1000, totalMs - elapsedRef.current);
      audioRef.current = startWrappedSynthTrack(remainingMs, {
        connectSpeakers: true,
        trackId: effectiveTrackId,
      });
    }

    return () => {
      audioRef.current?.stop();
      audioRef.current = null;
      capturedAudioRef.current?.stop();
      capturedAudioRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPlaying, designId, totalMs, isCosmicLocked ? effectiveWithMusic : true, effectiveTrackId]);

  // Live-update Journey music/SFX toggles & volume sliders without restarting playback
  useEffect(() => {
    const handle = capturedAudioRef.current;
    if (!handle) return;
    handle.setMusicEnabled(withMusic);
    handle.setMusicVolume(musicVolume);
    handle.setSfxEnabled(withSfx);
    handle.setSfxVolume(sfxVolume);
  }, [withMusic, musicVolume, withSfx, sfxVolume]);

  // Draw current frame whenever paused, scrubbed, or ratio/data changes
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ms = elapsedMs;
    const { idx, rawProgress } =
      designId === "captured"
        ? (() => {
            const c = getCapturedAtMs(ms);
            return { idx: c.sceneIndex, rawProgress: c.sceneProgress };
          })()
        : designId === "mercury"
          ? (() => {
              const m = getMercuryAtMs(ms);
              return { idx: m.sceneIndex, rawProgress: m.sceneProgress };
            })()
          : designId === "abyss"
            ? (() => {
                const a = getAbyssAtMs(ms);
                return { idx: a.sceneIndex, rawProgress: a.sceneProgress };
              })()
            : designId === "velocity"
              ? (() => {
                  const v = getVelocityAtMs(ms);
                  return { idx: v.sceneIndex, rawProgress: v.sceneProgress };
                })()
              : (() => {
                  const ch = getChapterAtMs(ms, slides.length);
                  return { idx: ch.slideIndex, rawProgress: ch.slideProgress };
                })();
    // Show a crisp settled preview frame at 0ms when paused
    const progress = !isPlaying && ms === 0 ? 0.58 : rawProgress;
    drawSlideToCanvas(canvas, slides, idx, ratio, progress, designId);
    let cancelled = false;
    if (designId === "mercury") return;
    const loader =
      designId === "captured"
        ? preloadCapturedAssets()
        : designId === "abyss"
          ? preloadAbyssAssets()
          : designId === "velocity"
            ? preloadVelocityAssets()
            : preloadCosmicAssets();
    void loader.then(() => {
      if (!cancelled && canvasRef.current) {
        drawSlideToCanvas(canvasRef.current, slides, idx, ratio, progress, designId);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [elapsedMs, slides, ratio, isPlaying, designId]);

  // 60fps Video Playback Loop
  useEffect(() => {
    if (!isPlaying) return;

    const startOffset = elapsedRef.current >= totalMs ? 0 : elapsedRef.current;
    playOriginRef.current = { offsetMs: startOffset, wallMs: performance.now() };
    let rafId = 0;

    const tick = () => {
      const nextMs =
        playOriginRef.current.offsetMs +
        (performance.now() - playOriginRef.current.wallMs);
      if (nextMs >= totalMs) {
        elapsedRef.current = totalMs;
        setElapsedMs(totalMs);
        stopPlayback();
        return;
      }
      elapsedRef.current = nextMs;
      setElapsedMs(nextMs);

      const canvas = canvasRef.current;
      if (canvas) {
        if (designId === "captured") {
          const { sceneIndex, sceneProgress } = getCapturedAtMs(nextMs);
          drawSlideToCanvas(canvas, slides, sceneIndex, ratio, sceneProgress, designId);
        } else if (designId === "mercury") {
          const { sceneIndex, sceneProgress } = getMercuryAtMs(nextMs);
          drawSlideToCanvas(canvas, slides, sceneIndex, ratio, sceneProgress, designId);
        } else if (designId === "abyss") {
          const { sceneIndex, sceneProgress } = getAbyssAtMs(nextMs);
          drawSlideToCanvas(canvas, slides, sceneIndex, ratio, sceneProgress, designId);
        } else if (designId === "velocity") {
          const { sceneIndex, sceneProgress } = getVelocityAtMs(nextMs);
          drawSlideToCanvas(canvas, slides, sceneIndex, ratio, sceneProgress, designId);
        } else {
          const { slideIndex: idx, slideProgress: progress } = getChapterAtMs(
            nextMs,
            slides.length
          );
          drawSlideToCanvas(canvas, slides, idx, ratio, progress, designId);
        }
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, slides, ratio, totalMs, designId]);

  const togglePlay = () => {
    if (isPlaying) {
      stopPlayback();
    } else {
      if (elapsedRef.current >= totalMs - 50) {
        elapsedRef.current = 0;
        setElapsedMs(0);
      }
      setIsPlaying(true);
    }
  };

  const handleScrub = (e: React.ChangeEvent<HTMLInputElement>) => {
    const nextMs = Number(e.target.value);
    elapsedRef.current = nextMs;
    playOriginRef.current = { offsetMs: nextMs, wallMs: performance.now() };
    setElapsedMs(nextMs);
    if (
      isPlaying &&
      (designId === "captured" ||
        designId === "mercury" ||
        designId === "abyss" ||
        designId === "velocity")
    ) {
      capturedAudioRef.current?.stop();
      capturedAudioRef.current =
        designId === "mercury"
          ? startMercuryAudioTrack({
              connectSpeakers: true,
              startOffsetMs: nextMs,
              withMusic,
              musicVolume,
              withSfx,
              sfxVolume,
            })
          : designId === "abyss"
            ? startAbyssAudioTrack({
                connectSpeakers: true,
                startOffsetMs: nextMs,
                withMusic,
                musicVolume,
                withSfx,
                sfxVolume,
              })
            : designId === "velocity"
              ? startVelocityAudioTrack({
                  connectSpeakers: true,
                  startOffsetMs: nextMs,
                  withMusic,
                  musicVolume,
                  withSfx,
                  sfxVolume,
                })
              : startCapturedAudioTrack({
                connectSpeakers: true,
                startOffsetMs: nextMs,
                withMusic,
                musicVolume,
                withSfx,
                sfxVolume,
              });
    }
  };

  const handleDownloadVideo = async () => {
    stopPlayback();
    setIsExporting(true);
    setVideoPct(0);
    try {
      await downloadWrappedVideo(
        slides,
        ratio,
        effectiveData.username,
        setVideoPct,
        effectiveWithMusic,
        effectiveTrackId,
        designId,
        { withSfx, musicVolume, sfxVolume }
      );
    } finally {
      setIsExporting(false);
    }
  };

  const activeRatio =
    RATIO_OPTIONS.find((r) => r.id === ratio) ?? RATIO_OPTIONS[0];
  const progressPct = totalMs > 0 ? Math.min(100, (elapsedMs / totalMs) * 100) : 0;

  const scrubberBar = (
    <div
      className={
        isFullscreen
          ? "flex w-full max-w-4xl shrink-0 items-center gap-3 rounded-2xl bg-white/10 px-4 py-2.5 backdrop-blur-md"
          : "absolute inset-x-0 bottom-0 z-20 flex items-center gap-3 bg-linear-to-t from-black/80 via-black/40 to-transparent px-4 pb-3.5 pt-8"
      }
    >
      <button
        type="button"
        onClick={togglePlay}
        aria-label={isPlaying ? "Pause video" : "Play video"}
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 transition-colors cursor-pointer backdrop-blur-xs"
      >
        {isPlaying ? (
          <Pause className="h-3.5 w-3.5 fill-white" />
        ) : (
          <Play className="h-3.5 w-3.5 fill-white" />
        )}
      </button>

      <span className="shrink-0 text-[11px] font-semibold text-white/90 tabular-nums">
        {formatVideoTime(elapsedMs)} / {formatVideoTime(totalMs)}
      </span>

      <div className="relative flex-1 flex items-center">
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/25">
          <div
            className="h-full rounded-full bg-white"
            style={{ width: `${progressPct}%` }}
          />
        </div>
        <input
          type="range"
          min={0}
          max={totalMs}
          step={50}
          value={elapsedMs}
          onChange={handleScrub}
          aria-label="Seek video"
          className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
        />
      </div>
    </div>
  );

  return (
    <div className="w-full space-y-3">
      {/* Top Controls Above Video */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold text-[#737373] dark:text-[#a8a8a8]">
          Wrapped Video
        </span>
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:flex-initial" ref={designMenuRef}>
            <button
              type="button"
              onClick={() => setDesignMenuOpen((prev) => !prev)}
              className="inline-flex w-full sm:w-44 items-center justify-between gap-1.5 rounded-lg border border-[#dbdbdb] dark:border-[#262626] bg-[#fafafa] dark:bg-[#1a1a1a] px-2.5 py-1.5 text-xs font-semibold text-[#262626] dark:text-[#e0e0e0] hover:bg-[#efefef] dark:hover:bg-[#222222] transition-colors cursor-pointer whitespace-nowrap"
            >
              <span className="inline-flex items-center gap-1.5 truncate">
                <Layout className="h-3.5 w-3.5 shrink-0 text-[#737373] dark:text-[#a8a8a8]" />
                <span className="truncate">
                  {VIDEO_DESIGNS.find((d) => d.id === designId)?.label ?? "Design"}
                </span>
              </span>
              <ChevronDown
                className={`h-3.5 w-3.5 shrink-0 text-[#737373] transition-transform ${
                  designMenuOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {designMenuOpen && (
              <div className="absolute right-0 z-30 mt-1.5 w-44 overflow-hidden rounded-xl border border-[#dbdbdb] dark:border-[#262626] bg-white dark:bg-[#1a1a1a] p-1 shadow-xl">
                {VIDEO_DESIGNS.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => {
                      setDesignId(d.id);
                      setDesignMenuOpen(false);
                    }}
                    className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                      designId === d.id
                        ? "bg-[#efefef] dark:bg-[#262626] font-semibold text-[#262626] dark:text-[#e0e0e0]"
                        : "text-[#525252] dark:text-[#a8a8a8] hover:bg-[#fafafa] dark:hover:bg-[#222222]"
                    }`}
                  >
                    <span>{d.label}</span>
                    {designId === d.id && (
                      <Check className="h-3.5 w-3.5 text-[#0095f6]" />
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

          <Button
            type="button"
            variant={hideNames ? "primary" : "secondary"}
            size="sm"
            className="w-33 justify-center whitespace-nowrap"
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
            className="w-28 justify-center whitespace-nowrap"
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

      {/* Direct 3D Video Player Viewport */}
      <div
        ref={cardRef}
        className={
          isFullscreen
            ? "relative flex h-screen w-screen flex-col items-center justify-center gap-3 bg-black p-4"
            : "flex h-85 sm:h-130 w-full items-center justify-center"
        }
      >
        {isFullscreen && (
          <button
            type="button"
            onClick={toggleFullscreen}
            aria-label="Exit fullscreen"
            className="absolute right-4 top-4 z-50 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3.5 py-2 text-xs font-semibold text-white shadow-lg hover:bg-white/25 cursor-pointer backdrop-blur-xs"
          >
            <X className="h-4 w-4" />
            <span>Exit</span>
          </button>
        )}

        <div
          className={`relative overflow-hidden rounded-xl bg-black shadow-2xl transition-[max-width,aspect-ratio,height,opacity,transform] duration-300 ease-out ${isFullscreen ? activeRatio.fullscreenClass : activeRatio.frameClass
            } flex items-center justify-center select-none group`}
        >
          <canvas
            ref={canvasRef}
            onClick={togglePlay}
            className={`h-full w-full object-fill cursor-pointer transition-[opacity,transform,filter] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${isSwitching ? "opacity-55 scale-[0.985] blur-[2px]" : "opacity-100 scale-100 blur-0"}`}
          />

          {/* Centered Play Button Overlay when paused */}
          {!isPlaying && (
            <button
              type="button"
              onClick={togglePlay}
              aria-label="Play video"
              className="absolute inset-0 z-10 flex items-center justify-center bg-black/15 transition-opacity cursor-pointer"
            >
              <span className="flex h-16 w-16 items-center justify-center rounded-full border border-white/30 bg-black/55 text-white shadow-2xl backdrop-blur-md transition-transform hover:scale-105">
                <Play className="h-7 w-7 fill-white translate-x-0.5" />
              </span>
            </button>
          )}

          {/* Top-Right Quick Audio Mute/Unmute */}
          <button
            type="button"
            onClick={() => {
              if (isCosmicLocked) {
                setWithMusic((v) => !v);
              } else {
                const anyOn = withMusic || withSfx;
                setWithMusic(!anyOn);
                setWithSfx(!anyOn);
              }
            }}
            aria-label={
              (isCosmicLocked ? withMusic : withMusic || withSfx)
                ? "Mute audio"
                : "Unmute audio"
            }
            title={
              (isCosmicLocked ? withMusic : withMusic || withSfx)
                ? "Mute audio"
                : "Unmute audio"
            }
            className="absolute right-3.5 top-3.5 z-20 flex h-8 w-8 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 transition-colors cursor-pointer backdrop-blur-xs"
          >
            {(isCosmicLocked ? withMusic : withMusic || withSfx) ? (
              <Volume2 className="h-4 w-4" />
            ) : (
              <VolumeX className="h-4 w-4 text-white/65" />
            )}
          </button>

          {!isFullscreen && scrubberBar}
        </div>

        {isFullscreen && scrubberBar}
      </div>

      {/* Bottom Controls: Ratio Switcher + Download Video */}
      <div
        ref={controlsRef}
        className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 pt-1"
      >
        <div className="flex items-center gap-1 sm:gap-1.5 overflow-x-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] scrollbar-none">
          {RATIO_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => handleRatioChange(opt.id)}
              className={`shrink-0 whitespace-nowrap rounded-lg px-2 sm:px-2.5 py-1.5 text-[11px] sm:text-xs font-semibold transition-colors cursor-pointer ${ratio === opt.id
                  ? "bg-[#262626] dark:bg-[#f5f5f5] text-white dark:text-black"
                  : "bg-[#efefef] dark:bg-[#262626] text-[#262626] dark:text-[#f5f5f5] hover:bg-[#e2e2e2] dark:hover:bg-[#363636]"
                }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Button
            type="button"
            size="sm"
            className="w-full sm:w-auto min-w-36 justify-center whitespace-nowrap tabular-nums"
            disabled={isExporting}
            onClick={handleDownloadVideo}
          >
            <Download className="h-3.5 w-3.5" />
            {isExporting ? `Generating ${videoPct}%` : "Download Video"}
          </Button>
        </div>
      </div>
    </div>
  );
}
