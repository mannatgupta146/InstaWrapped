"use client";

import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Check, ChevronDown, Download, Loader2, Play, Sparkles, UploadCloud } from "lucide-react";
import { AppShell, Button, Card } from "@/components";
import { useWrapped } from "@/hooks/useWrapped";
import type { CardRatio } from "@/lib/export/mediaExport";
import {
  downloadSummaryPosterPng,
  getSummaryPalette,
  loadImageForCanvas,
  POSTER_STYLES,
  type PosterStyleId,
} from "@/lib/export/posterExport";
import { formatCount } from "@/lib/formatters";
import { createDemoWrappedData } from "@/lib/parsers/zipParser";

const RATIO_OPTIONS: Array<{ id: CardRatio; label: string; frameClass: string }> = [
  { id: "9:16", label: "Story 9:16", frameClass: "mx-auto w-[74%] sm:w-full max-w-sm min-h-[470px] sm:aspect-9/16" },
  { id: "4:5", label: "Post 4:5", frameClass: "mx-auto w-full max-w-md min-h-[435px] sm:aspect-4/5" },
  { id: "1:1", label: "Square 1:1", frameClass: "mx-auto w-full max-w-xl min-h-[500px] sm:aspect-square" },
];

export function SummaryPosterBuilder({
  basePath = "/report",
  demoMode = false,
}: {
  basePath?: string;
  demoMode?: boolean;
}) {
  const { wrappedReport } = useWrapped();
  const demoReport = useMemo(
    () => (demoMode ? createDemoWrappedData() : null),
    [demoMode]
  );
  const report = demoMode ? demoReport : wrappedReport;

  const [styleId, setStyleId] = useState<PosterStyleId>("editorial");
  const [ratio, setRatio] = useState<CardRatio>("4:5");
  const [hasGenerated, setHasGenerated] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [fetchedAvatarUrl, setFetchedAvatarUrl] = useState<string | null>(null);
  const [avatarLoadError, setAvatarLoadError] = useState(false);
  const [themeOpen, setThemeOpen] = useState(false);
  const themeWrapRef = useRef<HTMLDivElement | null>(null);
  const controlsCardRef = useRef<HTMLDivElement | null>(null);
  const pendingAnchorTopRef = useRef<number | null>(null);

  const handleRatioChange = (nextRatio: CardRatio) => {
    pendingAnchorTopRef.current =
      controlsCardRef.current?.getBoundingClientRect().top ?? null;
    setRatio(nextRatio);
    persistSummaryState({ ratio: nextRatio });
  };

  useLayoutEffect(() => {
    const prevTop = pendingAnchorTopRef.current;
    if (prevTop === null) return;
    pendingAnchorTopRef.current = null;
    const nextTop = controlsCardRef.current?.getBoundingClientRect().top ?? null;
    if (nextTop !== null && Math.abs(nextTop - prevTop) > 1) {
      const root = document.documentElement;
      const prevBehavior = root.style.scrollBehavior;
      root.style.scrollBehavior = "auto";
      window.scrollBy({ top: nextTop - prevTop, behavior: "instant" });
      root.style.scrollBehavior = prevBehavior;
    }
  }, [ratio]);

  useEffect(() => {
    if (!themeOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (themeWrapRef.current && !themeWrapRef.current.contains(e.target as Node)) {
        setThemeOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [themeOpen]);

  const storageKey = report
    ? `instawrapped-summary-poster:${demoMode ? "demo" : report.username.trim().replace(/^@+/, "").toLowerCase()}`
    : null;

  useEffect(() => {
    if (!storageKey) return;
    try {
      const raw = localStorage.getItem(storageKey);
      if (!raw) return;
      const saved = JSON.parse(raw) as {
        generated?: boolean;
        avatarUrl?: string | null;
        styleId?: PosterStyleId;
        ratio?: CardRatio;
      };
      if (saved.generated) setHasGenerated(true);
      if (saved.avatarUrl) {
        setAvatarLoadError(false);
        setFetchedAvatarUrl(saved.avatarUrl);
      }
      if (saved.styleId && POSTER_STYLES.some((s) => s.id === saved.styleId)) {
        setStyleId(saved.styleId);
      }
      if (saved.ratio && RATIO_OPTIONS.some((r) => r.id === saved.ratio)) {
        setRatio(saved.ratio);
      }
    } catch {
      // ignore storage errors
    }
  }, [storageKey]);

  const persistSummaryState = (next: {
    generated?: boolean;
    avatarUrl?: string | null;
    styleId?: PosterStyleId;
    ratio?: CardRatio;
  }) => {
    if (!storageKey) return;
    try {
      localStorage.setItem(
        storageKey,
        JSON.stringify({
          generated: next.generated ?? hasGenerated,
          avatarUrl: next.avatarUrl !== undefined ? next.avatarUrl : fetchedAvatarUrl,
          styleId: next.styleId ?? styleId,
          ratio: next.ratio ?? ratio,
        })
      );
    } catch {
      // ignore storage errors
    }
  };

  if (!report) {
    return (
      <AppShell wide>
        <Card className="space-y-4 text-center py-10">
          <h1 className="text-xl font-bold text-[#262626] dark:text-[#f5f5f5]">
            No Report Loaded
          </h1>
          <p className="mx-auto max-w-md text-sm text-[#737373] dark:text-[#a8a8a8]">
            Upload your Instagram export ZIP or preview the demo summary poster.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link href="/create">
              <Button>
                <UploadCloud className="h-4 w-4" />
                Create Wrap
              </Button>
            </Link>
            <Link href="/demo-report/summary">
              <Button variant="secondary">
                <Play className="h-4 w-4 text-[#0095f6]" />
                Try Demo Summary Poster
              </Button>
            </Link>
          </div>
        </Card>
      </AppShell>
    );
  }

  const activeStyle = POSTER_STYLES.find((s) => s.id === styleId) ?? POSTER_STYLES[0];
  const activeRatio = RATIO_OPTIONS.find((r) => r.id === ratio) ?? RATIO_OPTIONS[1];
  const summaryPalette = getSummaryPalette(styleId);
  const yearLabel = String(report.latestYear ?? new Date().getFullYear());

  const resolvedAvatarUrl = fetchedAvatarUrl ?? report.avatarUrl ?? null;
  const avatarSrc =
    !avatarLoadError && resolvedAvatarUrl
      ? resolvedAvatarUrl.startsWith("https://")
        ? `/api/image?url=${encodeURIComponent(resolvedAvatarUrl)}`
        : resolvedAvatarUrl
      : null;

  useEffect(() => {
    if (hasGenerated && avatarSrc) {
      void loadImageForCanvas(avatarSrc);
    }
  }, [hasGenerated, avatarSrc]);

  const summaryTopStats = [
    { label: "Followers", value: formatCount(report.followersCount) },
    { label: "Following", value: formatCount(report.followingCount) },
    { label: "Likes", value: formatCount(report.likesCount) },
  ];
  const summaryBottomStats = [
    { label: "messages", value: formatCount(report.messagesCount) },
    { label: "saved", value: formatCount(report.savedCount) },
    { label: "searches", value: formatCount(report.searchesCount) },
  ];
  const summarySubtitle = report.topConversations[0]
    ? `Top chat: ${report.topConversations[0].label} · ${formatCount(report.mutualsCount)} mutuals`
    : `${formatCount(report.mutualsCount)} mutuals · ${formatCount(report.commentsCount)} comments`;

  const handleGenerate = async () => {
    setIsGenerating(true);
    let nextAvatar: string | null = fetchedAvatarUrl;
    try {
      const cleanUser = report.username.replace(/^@/, "").trim();
      if (
        !resolvedAvatarUrl &&
        cleanUser &&
        cleanUser !== "your_account" &&
        cleanUser !== "alex_creates"
      ) {
        const res = await fetch(`/api/profile?username=${encodeURIComponent(cleanUser)}`);
        if (res.ok) {
          const profile = (await res.json()) as {
            profilePicUrl?: string;
            avatarUrl?: string;
          };
          const pic = profile?.profilePicUrl ?? profile?.avatarUrl;
          if (pic) {
            setAvatarLoadError(false);
            setFetchedAvatarUrl(pic);
            nextAvatar = pic;
          }
        }
      }
    } catch {
      // Fallback cleanly to monogram badge
    } finally {
      setHasGenerated(true);
      setIsGenerating(false);
      persistSummaryState({ generated: true, avatarUrl: nextAvatar });
    }
  };

  const handleDownload = async () => {
    setIsSaving(true);
    await new Promise((r) => requestAnimationFrame(() => r(undefined)));
    try {
      await downloadSummaryPosterPng({
        username: report.username ?? "user",
        yearLabel,
        avatarSrc,
        personaTitle: report.persona.title,
        personaSubtitle: summarySubtitle,
        personaDescription: report.persona.description,
        topStats: summaryTopStats,
        bottomStats: summaryBottomStats,
        styleId,
        ratio,
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <AppShell wide>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-[#262626] dark:text-[#f5f5f5]">
              Overall Summary Poster
            </h1>
            <p className="text-sm text-[#737373] dark:text-[#a8a8a8]">
              Generate your editorial Wrapped summary poster with your profile photo and color theme.
            </p>
          </div>
          <Link href={basePath}>
            <Button variant="secondary" size="sm">
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Wrap
            </Button>
          </Link>
        </div>

        {!hasGenerated ? (
          <Card className="mx-auto max-w-xl py-10 text-center space-y-4">
            <div className="space-y-1.5">
              <h2 className="text-lg font-bold text-[#262626] dark:text-[#f5f5f5]">
                Ready to generate @{report.username.replace(/^@/, "")}&apos;s Summary Poster
              </h2>
              <p className="mx-auto max-w-md text-xs sm:text-sm text-[#737373] dark:text-[#a8a8a8]">
                Click below to fetch your profile picture and build your custom editorial Wrapped summary poster.
              </p>
            </div>
            <div className="pt-1">
              <Button
                onClick={handleGenerate}
                disabled={isGenerating}
                size="md"
                className="px-6"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Generating Poster...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    Generate Summary Poster
                  </>
                )}
              </Button>
            </div>
          </Card>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start gap-6 [overflow-anchor:none]">
            {/* Live Editorial Summary Poster Preview */}
            <div className="flex justify-center lg:min-h-160 lg:items-center">
              <div
                className={`relative rounded-2xl shadow-xl flex flex-col justify-between overflow-hidden text-center ${
                  ratio === "1:1"
                    ? "px-4 py-4 sm:px-6 sm:py-5 gap-2 sm:gap-1.5"
                    : "px-3.5 py-3.5 sm:px-6 sm:py-5 gap-1.5 sm:gap-0"
                } ${activeStyle.twBg} ${activeRatio.frameClass}`}
              >
                <div className="space-y-0.5 sm:space-y-1">
                  <h2
                    className={`font-serif font-bold leading-[1.05] tracking-tight ${
                      ratio === "4:5" ? "text-lg sm:text-2xl" : "text-xl sm:text-2xl"
                    }`}
                    style={{ color: summaryPalette.heading }}
                  >
                    Your Instagram,
                    <br />
                    Wrapped
                  </h2>
                  <div className="flex items-center gap-3 pt-0.5">
                    <div
                      className="h-px flex-1"
                      style={{ backgroundColor: summaryPalette.pillBg }}
                    />
                    <span
                      className="text-[11px] sm:text-xs font-medium"
                      style={{ color: summaryPalette.heading }}
                    >
                      Your {yearLabel} in scroll
                    </span>
                    <div
                      className="h-px flex-1"
                      style={{ backgroundColor: summaryPalette.pillBg }}
                    />
                  </div>
                </div>

                <div className="flex flex-col items-center gap-1 sm:gap-1.5 py-0.5 sm:py-1">
                  <div
                    className={`${
                      ratio === "4:5" ? "h-12 w-12 sm:h-16 sm:w-16" : "h-14 w-14 sm:h-16 sm:w-16"
                    } overflow-hidden border-2 flex items-center justify-center shrink-0`}
                    style={{
                      borderColor: summaryPalette.frameBorder,
                      backgroundColor: summaryPalette.primaryBannerBg,
                      color: summaryPalette.primaryBannerText,
                    }}
                  >
                    {avatarSrc ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={avatarSrc}
                        alt={`@${report.username}`}
                        onError={() => setAvatarLoadError(true)}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <span className="font-serif text-lg sm:text-xl font-bold">
                        {report.username.replace(/^@/, "").slice(0, 2).toUpperCase() || "IG"}
                      </span>
                    )}
                  </div>
                  <p
                    className="text-xs sm:text-sm font-bold"
                    style={{ color: summaryPalette.heading }}
                  >
                    @{report.username.replace(/^@/, "")}
                  </p>
                  <span
                    className="px-3.5 py-0.5 text-[9px] sm:text-[10px] font-bold uppercase tracking-[0.2em]"
                    style={{
                      backgroundColor: summaryPalette.pillBg,
                      color: summaryPalette.pillText,
                    }}
                  >
                    Personal Journey
                  </span>
                </div>

                <div
                  className="grid grid-cols-3 divide-x"
                  style={{ borderColor: summaryPalette.divider }}
                >
                  {summaryTopStats.map((s) => (
                    <div
                      key={s.label}
                      className="px-1"
                      style={{ borderColor: summaryPalette.divider }}
                    >
                      <p
                        className="font-serif text-base sm:text-xl font-bold leading-tight"
                        style={{ color: summaryPalette.heading }}
                      >
                        {s.value}
                      </p>
                      <p
                        className="text-[10px] sm:text-[11px] font-medium"
                        style={{ color: summaryPalette.muted }}
                      >
                        {s.label}
                      </p>
                    </div>
                  ))}
                </div>

                <div
                  className="px-3.5 py-2.5 sm:py-3 space-y-0.5"
                  style={{
                    backgroundColor: summaryPalette.primaryBannerBg,
                    color: summaryPalette.primaryBannerText,
                  }}
                >
                  <p
                    className="text-[9px] font-bold uppercase tracking-[0.2em]"
                    style={{ color: summaryPalette.primaryBannerSub }}
                  >
                    Your Instagram Era
                  </p>
                  <p className="font-serif text-base sm:text-xl font-bold leading-tight">
                    {report.persona.title}
                  </p>
                  <p
                    className="text-[10px] sm:text-[11px] truncate"
                    style={{ color: summaryPalette.primaryBannerSub }}
                  >
                    {summarySubtitle}
                  </p>
                </div>

                <div className="space-y-1">
                  <p
                    className="text-[9px] sm:text-[10px] font-bold uppercase tracking-[0.18em]"
                    style={{ color: summaryPalette.heading }}
                  >
                    Your {yearLabel} in a Nutshell
                  </p>
                  <div
                    className="grid grid-cols-3 divide-x"
                    style={{ borderColor: summaryPalette.divider }}
                  >
                    {summaryBottomStats.map((s) => (
                      <div
                        key={s.label}
                        className="px-1"
                        style={{ borderColor: summaryPalette.divider }}
                      >
                        <p
                          className="font-serif text-base sm:text-xl font-bold leading-tight"
                          style={{ color: summaryPalette.heading }}
                        >
                          {s.value}
                        </p>
                        <p
                          className="text-[10px] sm:text-[11px] font-medium"
                          style={{ color: summaryPalette.muted }}
                        >
                          {s.label}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                <div
                  className="px-3.5 py-2 sm:py-2.5 space-y-0.5"
                  style={{
                    backgroundColor: summaryPalette.accentBannerBg,
                    color: summaryPalette.accentBannerText,
                  }}
                >
                  <p className="text-[9px] font-bold uppercase tracking-[0.2em] opacity-90">
                    Your Instagram Story
                  </p>
                  <p className="text-[10px] sm:text-[11px] leading-snug line-clamp-2">
                    {report.persona.description}
                  </p>
                </div>

                <p
                  className="text-[10px] font-semibold tracking-wide opacity-70"
                  style={{ color: summaryPalette.muted }}
                >
                  by InstaWrapped
                </p>
              </div>
            </div>

            {/* Color Choices + Ratio + Download */}
            <div ref={controlsCardRef} className="w-full lg:sticky lg:top-6">
              <Card className="space-y-4">
                <div className="space-y-1.5" ref={themeWrapRef}>
                  <span className="block text-xs font-semibold text-[#737373] dark:text-[#a8a8a8]">
                    Color Theme
                  </span>
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setThemeOpen((prev) => !prev)}
                      className="flex w-full h-10 items-center justify-between gap-2 rounded-xl border border-[#dbdbdb] dark:border-[#262626] bg-[#fafafa] dark:bg-[#1a1a1a] px-3 text-sm font-semibold text-[#262626] dark:text-[#f5f5f5] hover:bg-[#efefef] dark:hover:bg-[#222222] transition-colors cursor-pointer"
                    >
                      <span className="truncate">{activeStyle.label}</span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-[#737373] transition-transform duration-150 ${
                          themeOpen ? "rotate-180" : ""
                        }`}
                      />
                    </button>

                    {themeOpen && (
                      <div className="absolute left-0 right-0 bottom-full mb-1.5 lg:bottom-auto lg:top-full lg:mt-1.5 lg:mb-0 z-30 max-h-80 overflow-y-auto scrollbar-none rounded-xl border border-[#dbdbdb] dark:border-[#262626] bg-white dark:bg-[#1a1a1a] p-1 shadow-xl">
                        {POSTER_STYLES.map((s) => (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() => {
                              setStyleId(s.id);
                              persistSummaryState({ styleId: s.id });
                              setThemeOpen(false);
                            }}
                            className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium transition-colors cursor-pointer ${
                              styleId === s.id
                                ? "bg-[#efefef] dark:bg-[#262626] font-semibold text-[#262626] dark:text-[#f5f5f5]"
                                : "text-[#525252] dark:text-[#a8a8a8] hover:bg-[#fafafa] dark:hover:bg-[#222222]"
                            }`}
                          >
                            <span className="truncate">{s.label}</span>
                            {styleId === s.id && (
                              <Check className="h-3.5 w-3.5 shrink-0 text-[#0095f6]" />
                            )}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="space-y-4 pt-3 border-t border-[#efefef] dark:border-[#262626]">
                  <div className="space-y-1.5">
                    <p className="text-xs font-semibold text-[#737373] dark:text-[#a8a8a8]">
                      Instagram Size
                    </p>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {RATIO_OPTIONS.map((r) => (
                        <button
                          key={r.id}
                          type="button"
                          onClick={() => handleRatioChange(r.id)}
                          className={`${
                            r.id === "1:1" ? "hidden sm:inline-flex" : "inline-flex"
                          } shrink-0 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                            ratio === r.id
                              ? "bg-[#0095f6] text-white"
                              : "bg-[#efefef] dark:bg-[#262626] text-[#262626] dark:text-[#f5f5f5]"
                          }`}
                        >
                          {r.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <Button
                    onClick={handleDownload}
                    disabled={isSaving}
                    size="md"
                    className="w-full justify-center whitespace-nowrap"
                  >
                    <Download className="h-4 w-4 shrink-0" />
                    {isSaving ? "Exporting PNG..." : `Download PNG (${activeRatio.label})`}
                  </Button>
                </div>
              </Card>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
