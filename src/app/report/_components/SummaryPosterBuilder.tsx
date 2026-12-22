"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Download, Loader2, Play, Sparkles, UploadCloud } from "lucide-react";
import { AppShell, Button, Card } from "@/components";
import { useWrapped } from "@/hooks/useWrapped";
import type { CardRatio } from "@/lib/export/mediaExport";
import {
  downloadSummaryPosterPng,
  getSummaryPalette,
  POSTER_STYLES,
  type PosterStyleId,
} from "@/lib/export/posterExport";
import { formatCount } from "@/lib/formatters";
import { createDemoWrappedData } from "@/lib/parsers/zipParser";

const RATIO_OPTIONS: Array<{ id: CardRatio; label: string; frameClass: string }> = [
  { id: "wide", label: "Wide", frameClass: "mx-auto w-full max-w-3xl min-h-72 sm:min-h-112" },
  { id: "9:16", label: "Story 9:16", frameClass: "mx-auto w-full max-w-sm aspect-9/16" },
  { id: "4:5", label: "Post 4:5", frameClass: "mx-auto w-full max-w-md aspect-4/5" },
  { id: "1:1", label: "Square 1:1", frameClass: "mx-auto w-full max-w-lg aspect-square" },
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
            <Link href="/demo-report/details/summary-poster">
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
  const activeRatio = RATIO_OPTIONS.find((r) => r.id === ratio) ?? RATIO_OPTIONS[0];
  const summaryPalette = getSummaryPalette(styleId);
  const yearLabel = report.latestYear
    ? report.earliestYear && report.earliestYear !== report.latestYear
      ? `${report.earliestYear}–${report.latestYear}`
      : String(report.latestYear)
    : String(new Date().getFullYear());

  const resolvedAvatarUrl = fetchedAvatarUrl ?? report.avatarUrl ?? null;
  const avatarSrc = resolvedAvatarUrl
    ? resolvedAvatarUrl.startsWith("https://")
      ? `/api/image?url=${encodeURIComponent(resolvedAvatarUrl)}`
      : resolvedAvatarUrl
    : null;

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
          const profile = (await res.json()) as { avatarUrl?: string };
          if (profile?.avatarUrl) {
            setFetchedAvatarUrl(profile.avatarUrl);
          }
        }
      }
    } catch {
      // Fallback cleanly to monogram badge
    } finally {
      setHasGenerated(true);
      setIsGenerating(false);
    }
  };

  const handleDownload = async () => {
    setIsSaving(true);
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
          <Link href={`${basePath}/details`}>
            <Button variant="secondary" size="sm">
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Detailed Stats
            </Button>
          </Link>
        </div>

        {!hasGenerated ? (
          <Card className="mx-auto max-w-xl py-10 text-center space-y-4">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0095f6]/10 text-[#0095f6]">
              <Sparkles className="h-6 w-6" />
            </div>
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
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start gap-6">
            {/* Live Editorial Summary Poster Preview */}
            <div className="flex justify-center">
              <div
                className={`relative rounded-2xl px-5 py-6 sm:px-8 sm:py-7 shadow-xl flex flex-col justify-between overflow-hidden text-center ${activeStyle.twBg} ${activeRatio.frameClass}`}
              >
                <div className="space-y-1.5">
                  <h2
                    className="font-serif text-2xl sm:text-3xl font-bold leading-[1.05] tracking-tight"
                    style={{ color: summaryPalette.heading }}
                  >
                    Your Instagram,
                    <br />
                    Wrapped
                  </h2>
                  <div className="flex items-center gap-3 pt-1">
                    <div
                      className="h-px flex-1"
                      style={{ backgroundColor: summaryPalette.pillBg }}
                    />
                    <span
                      className="text-xs sm:text-sm font-medium"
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

                <div className="flex flex-col items-center gap-2 py-2">
                  <div
                    className="h-18 w-18 sm:h-22 sm:w-22 overflow-hidden border-2 flex items-center justify-center shrink-0"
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
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <span className="font-serif text-xl sm:text-2xl font-bold">
                        {report.username.replace(/^@/, "").slice(0, 2).toUpperCase() || "IG"}
                      </span>
                    )}
                  </div>
                  <p
                    className="text-sm sm:text-base font-bold"
                    style={{ color: summaryPalette.heading }}
                  >
                    @{report.username.replace(/^@/, "")}
                  </p>
                  <span
                    className="px-4 py-1 text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.2em]"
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
                      className="px-1 py-0.5"
                      style={{ borderColor: summaryPalette.divider }}
                    >
                      <p
                        className="font-serif text-lg sm:text-2xl font-bold leading-tight"
                        style={{ color: summaryPalette.heading }}
                      >
                        {s.value}
                      </p>
                      <p
                        className="text-[11px] sm:text-xs font-medium"
                        style={{ color: summaryPalette.muted }}
                      >
                        {s.label}
                      </p>
                    </div>
                  ))}
                </div>

                <div
                  className="px-4 py-3 sm:py-4 space-y-1"
                  style={{
                    backgroundColor: summaryPalette.primaryBannerBg,
                    color: summaryPalette.primaryBannerText,
                  }}
                >
                  <p
                    className="text-[9px] sm:text-[10px] font-bold uppercase tracking-[0.2em]"
                    style={{ color: summaryPalette.primaryBannerSub }}
                  >
                    Your Instagram Era
                  </p>
                  <p className="font-serif text-lg sm:text-2xl font-bold leading-tight">
                    {report.persona.title}
                  </p>
                  <p
                    className="text-[11px] sm:text-xs truncate"
                    style={{ color: summaryPalette.primaryBannerSub }}
                  >
                    {summarySubtitle}
                  </p>
                </div>

                <div className="space-y-1.5">
                  <p
                    className="text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.18em]"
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
                          className="font-serif text-lg sm:text-2xl font-bold leading-tight"
                          style={{ color: summaryPalette.heading }}
                        >
                          {s.value}
                        </p>
                        <p
                          className="text-[11px] sm:text-xs font-medium"
                          style={{ color: summaryPalette.muted }}
                        >
                          {s.label}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                <div
                  className="px-4 py-3 sm:py-3.5 space-y-1"
                  style={{
                    backgroundColor: summaryPalette.accentBannerBg,
                    color: summaryPalette.accentBannerText,
                  }}
                >
                  <p className="text-[9px] sm:text-[10px] font-bold uppercase tracking-[0.2em] opacity-90">
                    Your Instagram Story
                  </p>
                  <p className="text-[11px] sm:text-xs leading-snug line-clamp-3">
                    {report.persona.description}
                  </p>
                </div>
              </div>
            </div>

            {/* Color Choices + Ratio + Download */}
            <div className="w-full lg:sticky lg:top-6">
              <Card className="space-y-4">
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-[#737373] dark:text-[#a8a8a8]">
                    Color Theme
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {POSTER_STYLES.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setStyleId(s.id)}
                        className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                          styleId === s.id
                            ? "bg-[#262626] dark:bg-[#f5f5f5] text-white dark:text-black"
                            : "bg-[#efefef] dark:bg-[#262626] text-[#262626] dark:text-[#f5f5f5]"
                        }`}
                      >
                        {s.label}
                      </button>
                    ))}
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
                          onClick={() => setRatio(r.id)}
                          className={`shrink-0 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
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
