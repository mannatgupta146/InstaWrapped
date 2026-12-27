"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Heart,
  Laptop,
  Pause,
  Play,
  Smartphone,
  Volume2,
  VolumeX,
} from "lucide-react";
import { Card } from "@/components";
import { DesktopScreen } from "./download-guide/DesktopScreen";
import { StatusBar } from "./download-guide/GuideShared";
import {
  DESKTOP_REEL_STEPS,
  MOBILE_REEL_STEPS,
  STEP_DURATION_MS,
  VoiceGender,
} from "./download-guide/guideSteps";
import { PhoneScreen } from "./download-guide/PhoneScreen";
import { speakStepNarration } from "./download-guide/voiceNarration";

export function DownloadGuide() {
  const [device, setDevice] = useState<"mobile" | "desktop">("mobile");
  const [activeIdx, setActiveIdx] = useState(0);
  const [navDir, setNavDir] = useState<"next" | "prev">("next");
  const [isPlaying, setIsPlaying] = useState(true);
  const [isVoiceOn, setIsVoiceOn] = useState(false);
  const [voiceGender, setVoiceGender] = useState<VoiceGender>("female");
  const [voicesReady, setVoicesReady] = useState(0);
  const [likeBurstKey, setLikeBurstKey] = useState(0);
  const [showHelpfulToast, setShowHelpfulToast] = useState(false);
  const [playFeedback, setPlayFeedback] = useState<"play" | "pause" | null>(
    null
  );
  const tapTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const feedbackTimerRef = useRef<number | null>(null);
  const lastTapTimeRef = useRef(0);

  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      return;
    }
    const onVoices = () => setVoicesReady((v) => v + 1);
    window.speechSynthesis.addEventListener("voiceschanged", onVoices);
    return () => {
      window.speechSynthesis.removeEventListener("voiceschanged", onVoices);
      if (tapTimerRef.current) window.clearTimeout(tapTimerRef.current);
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      if (feedbackTimerRef.current) window.clearTimeout(feedbackTimerRef.current);
      window.speechSynthesis.cancel();
    };
  }, []);

  const steps = device === "mobile" ? MOBILE_REEL_STEPS : DESKTOP_REEL_STEPS;
  const current = steps[activeIdx];

  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      return;
    }
    if (!isVoiceOn || !isPlaying) {
      window.speechSynthesis.cancel();
      return;
    }
    return speakStepNarration(steps[activeIdx], voiceGender, () => {
      setNavDir("next");
      setActiveIdx((prev) => (prev + 1) % steps.length);
    });
  }, [activeIdx, isVoiceOn, isPlaying, device, steps, voiceGender, voicesReady]);

  const triggerPlayToggle = () => {
    setIsPlaying((prev) => {
      const next = !prev;
      setPlayFeedback(next ? "play" : "pause");
      if (feedbackTimerRef.current) window.clearTimeout(feedbackTimerRef.current);
      feedbackTimerRef.current = window.setTimeout(
        () => setPlayFeedback(null),
        650
      );
      return next;
    });
  };

  const handleScreenTap = () => {
    const now = Date.now();
    if (now - lastTapTimeRef.current < 260) {
      if (tapTimerRef.current) {
        window.clearTimeout(tapTimerRef.current);
        tapTimerRef.current = null;
      }
      lastTapTimeRef.current = 0;
      setLikeBurstKey((k) => k + 1);
      setShowHelpfulToast(true);
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = window.setTimeout(
        () => setShowHelpfulToast(false),
        1700
      );
      return;
    }

    lastTapTimeRef.current = now;
    tapTimerRef.current = window.setTimeout(() => {
      tapTimerRef.current = null;
      triggerPlayToggle();
    }, 260);
  };

  useEffect(() => {
    const syncMobile = () => {
      if (window.innerWidth < 640) setDevice("mobile");
    };
    syncMobile();
    window.addEventListener("resize", syncMobile);
    return () => window.removeEventListener("resize", syncMobile);
  }, []);

  useEffect(() => {
    if (!isPlaying || isVoiceOn) return;
    const id = window.setInterval(() => {
      setNavDir("next");
      setActiveIdx((prev) => (prev + 1) % steps.length);
    }, STEP_DURATION_MS);
    return () => window.clearInterval(id);
  }, [isPlaying, device, activeIdx, isVoiceOn, steps.length]);

  return (
    <div id="download">
      <Card className="p-4 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 dark:border-neutral-800 pb-4">
          <h2 className="text-lg sm:text-2xl font-bold tracking-tight text-neutral-900 dark:text-[#d4d4d8]">
            How to download your Instagram data
          </h2>

          <div className="hidden sm:flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setDevice("mobile");
                setActiveIdx(0);
              }}
              className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                device === "mobile"
                  ? "bg-[#262626] text-white dark:bg-[#262626] dark:text-[#e5e5e5] dark:ring-1 dark:ring-[#3d3d3d]"
                  : "border border-[#dbdbdb] dark:border-[#262626] text-[#737373] dark:text-[#a8a8a8] hover:text-[#262626] dark:hover:text-[#e5e5e5]"
              }`}
            >
              <Smartphone className="w-3.5 h-3.5 shrink-0" />
              <span>Phone</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setDevice("desktop");
                setActiveIdx(0);
              }}
              className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                device === "desktop"
                  ? "bg-[#262626] text-white dark:bg-[#262626] dark:text-[#e5e5e5] dark:ring-1 dark:ring-[#3d3d3d]"
                  : "border border-[#dbdbdb] dark:border-[#262626] text-[#737373] dark:text-[#a8a8a8] hover:text-[#262626] dark:hover:text-[#e5e5e5]"
              }`}
            >
              <Laptop className="w-3.5 h-3.5 shrink-0" />
              <span>Laptop / PC</span>
            </button>
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex min-h-9 items-center justify-end gap-2">
            {isVoiceOn && (
              <div
                className="inline-flex items-center gap-1 rounded-xl border border-[#dbdbdb] dark:border-[#262626] bg-[#fafafa] dark:bg-[#1a1a1a] p-1 shadow-xs"
                style={{
                  animation: "igCaptionSmooth 0.2s ease-out both",
                }}
              >
                <button
                  type="button"
                  onClick={() => setVoiceGender("female")}
                  title="Female voice"
                  aria-label="Female voice"
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                    voiceGender === "female"
                      ? "bg-[#262626] text-white dark:bg-[#f5f5f5] dark:text-black"
                      : "text-[#737373] dark:text-[#a8a8a8] hover:text-[#262626] dark:hover:text-[#f5f5f5]"
                  }`}
                >
                  F
                </button>
                <button
                  type="button"
                  onClick={() => setVoiceGender("male")}
                  title="Male voice"
                  aria-label="Male voice"
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                    voiceGender === "male"
                      ? "bg-[#262626] text-white dark:bg-[#f5f5f5] dark:text-black"
                      : "text-[#737373] dark:text-[#a8a8a8] hover:text-[#262626] dark:hover:text-[#f5f5f5]"
                  }`}
                >
                  M
                </button>
              </div>
            )}
            <button
              type="button"
              aria-label={isVoiceOn ? "Turn voice off" : "Turn voice on"}
              title={isVoiceOn ? "Voice On" : "Voice Off"}
              onClick={() => {
                setIsVoiceOn((prev) => {
                  const next = !prev;
                  if (
                    !next &&
                    typeof window !== "undefined" &&
                    "speechSynthesis" in window
                  ) {
                    window.speechSynthesis.cancel();
                  }
                  return next;
                });
              }}
              className={`flex h-8 w-8 items-center justify-center rounded-full bg-transparent transition-colors hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer ${
                isVoiceOn
                  ? "text-[#262626] dark:text-[#f5f5f5]"
                  : "text-[#737373] dark:text-[#a8a8a8] hover:text-[#262626] dark:hover:text-[#f5f5f5]"
              }`}
            >
              {isVoiceOn ? (
                <Volume2 className="h-4 w-4" />
              ) : (
                <VolumeX className="h-4 w-4" />
              )}
            </button>
          </div>

          <div className="space-y-5">
            <div className="relative flex h-auto py-1 sm:py-0 sm:h-131.25 items-center justify-center gap-1 sm:gap-6">
              <button
                type="button"
                aria-label="Previous step"
                onClick={() => {
                  setNavDir("prev");
                  setActiveIdx((i) => (i - 1 + steps.length) % steps.length);
                }}
                className="flex h-7 w-7 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-full border border-[#dbdbdb] dark:border-[#2c2f36] bg-white dark:bg-[#1a1c20] text-[#262626] dark:text-[#f5f5f5] shadow-xs hover:scale-105 transition-transform cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>

              <div
                role="button"
                tabIndex={0}
                aria-label="Tap to play or pause, double tap to like"
                onClick={handleScreenTap}
                onKeyDown={(e) => {
                  if (e.key === " " || e.key === "Enter") {
                    e.preventDefault();
                    triggerPlayToggle();
                  }
                }}
                className={`relative max-w-full border-[#1f1f23] dark:border-[#2c2c32] bg-white dark:bg-black shadow-2xl overflow-hidden flex flex-col cursor-pointer select-none transition-[width,height,border-radius,border-width] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  device === "mobile"
                    ? "w-51 min-[375px]:w-59 sm:w-73.75 h-100 min-[375px]:h-112.5 sm:h-130 rounded-[30px] sm:rounded-[38px] border-[5px] sm:border-[6px]"
                    : "w-full sm:w-185 h-72 sm:h-106.25 rounded-2xl border-4"
                }`}
              >
                {device === "mobile" && <StatusBar />}

                <div
                  className={`relative flex min-h-0 flex-1 flex-col overflow-hidden ${
                    !isPlaying ? "ig-paused" : ""
                  }`}
                >
                  <div
                    key={`${device}-${current.step}`}
                    className="flex min-h-0 flex-1 flex-col overflow-hidden"
                    style={{
                      animation: `${
                        navDir === "next" ? "igScreenPush" : "igScreenPop"
                      } 0.26s cubic-bezier(0.22, 1, 0.36, 1) both`,
                    }}
                  >
                    {device === "mobile" ? (
                      <PhoneScreen step={current.step} />
                    ) : (
                      <DesktopScreen step={current.step} />
                    )}
                  </div>

                  {(!isPlaying || playFeedback !== null) && (
                    <div className="pointer-events-none absolute inset-0 z-40 flex items-center justify-center">
                      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-black/35 text-white backdrop-blur-xs shadow-lg transition-transform">
                        {!isPlaying ? (
                          <Play className="h-6 w-6 ml-0.5 fill-white/80" />
                        ) : playFeedback === "pause" ? (
                          <Pause className="h-6 w-6 fill-white/80" />
                        ) : (
                          <Play className="h-6 w-6 ml-0.5 fill-white/80" />
                        )}
                      </div>
                    </div>
                  )}

                  {likeBurstKey > 0 && (
                    <div
                      key={likeBurstKey}
                      className="pointer-events-none absolute inset-0 z-50 flex items-center justify-center"
                    >
                      <Heart
                        className="h-20 w-20 text-[#ff3040] fill-[#ff3040] drop-shadow-[0_6px_18px_rgba(255,48,64,0.45)]"
                        style={{
                          animation:
                            "igHeartPop 0.9s cubic-bezier(0.22, 1, 0.36, 1) forwards",
                        }}
                      />
                    </div>
                  )}

                  {showHelpfulToast && (
                    <div
                      className="pointer-events-none absolute inset-x-4 bottom-4 z-50 flex justify-center"
                      style={{
                        animation:
                          "igToastPop 1.7s cubic-bezier(0.22, 1, 0.36, 1) forwards",
                      }}
                    >
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-black/75 px-3 py-1.5 text-[10px] font-semibold text-white backdrop-blur-sm shadow-md">
                        <Heart className="h-3 w-3 text-[#ff3040] fill-[#ff3040]" />
                        Glad you found this helpful!
                      </span>
                    </div>
                  )}

                  <div className="pointer-events-none absolute inset-x-0 bottom-0 z-40 h-0.5 bg-black/10 dark:bg-white/15">
                    <div
                      key={`${device}-${current.step}`}
                      className="ig-anim h-full w-full origin-left bg-[#0095f6]"
                      style={
                        {
                          "--reel-from": `${activeIdx / steps.length}`,
                          "--reel-to": `${(activeIdx + 1) / steps.length}`,
                          animation: `igReelStepProgress ${STEP_DURATION_MS}ms linear forwards`,
                        } as React.CSSProperties
                      }
                    />
                  </div>
                </div>
              </div>

              <button
                type="button"
                aria-label="Next step"
                onClick={() => {
                  setNavDir("next");
                  setActiveIdx((i) => (i + 1) % steps.length);
                }}
                className="flex h-7 w-7 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-full border border-[#dbdbdb] dark:border-[#2c2f36] bg-white dark:bg-[#1a1c20] text-[#262626] dark:text-[#f5f5f5] shadow-xs hover:scale-105 transition-transform cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            <div className="mx-auto max-w-lg text-center">
              <p
                key={`${device}-${current.step}`}
                className="min-h-12 flex items-center justify-center text-sm sm:text-base text-[#262626] dark:text-[#a8a8a8] leading-relaxed"
                style={{
                  animation: "igCaptionSmooth 0.28s ease-out both",
                }}
              >
                <span>
                  <span className="font-extrabold text-[#262626] dark:text-[#d4d4d8] mr-1.5">
                    Step {current.step}.
                  </span>
                  {current.caption}
                </span>
              </p>
            </div>
            <ol className="sr-only">
              {steps.map((s) => (
                <li key={`${device}-ssr-${s.step}`}>
                  Step {s.step}: {s.caption}
                </li>
              ))}
            </ol>
          </div>
        </div>
      </Card>
    </div>
  );
}
