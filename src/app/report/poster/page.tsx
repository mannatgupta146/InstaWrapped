"use client";

import React, { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, Download, Eye, EyeOff, Sparkles, UploadCloud } from "lucide-react";
import { AppShell, Button, Card } from "@/components";
import { anonymizeReportData } from "@/lib/analytics/anonymize";
import { useWrapped } from "@/hooks/useWrapped";
import type { CardRatio } from "@/lib/export/mediaExport";
import {
  downloadPosterPng,
  POSTER_SHAPES,
  POSTER_STYLES,
  type PosterShapeId,
  type PosterStyleId,
} from "@/lib/export/posterExport";
import { formatCount } from "@/lib/formatters";
import { createDemoWrappedData } from "@/lib/parsers/zipParser";

const RATIO_OPTIONS: Array<{ id: CardRatio; label: string; frameClass: string }> = [
  { id: "4:5", label: "Post 4:5", frameClass: "mx-auto w-full max-w-md aspect-4/5" },
  { id: "9:16", label: "Story 9:16", frameClass: "mx-auto w-full max-w-sm aspect-9/16" },
  { id: "1:1", label: "Square 1:1", frameClass: "mx-auto w-full max-w-lg aspect-square" },
  { id: "wide", label: "Wide", frameClass: "w-full min-h-120" },
];

function PosterBuilderInner() {
  const searchParams = useSearchParams();
  const initialBoard = searchParams.get("board") ?? "liked";
  const initialLimit = Number(searchParams.get("limit")) || 4;
  const fromSection = searchParams.get("from");
  const backHref = fromSection ? `/report/details#${fromSection}` : "/report/details";

  const { wrappedReport, setWrappedReport } = useWrapped();
  const [boardKey, setBoardKey] = useState(initialBoard);
  const [styleId, setStyleId] = useState<PosterStyleId>("insta");
  const [shapeId, setShapeId] = useState<PosterShapeId>("orbs");
  const [ratio, setRatio] = useState<CardRatio>("4:5");
  const [countLimit, setCountLimit] = useState<number>(initialLimit);
  const [hideNames, setHideNames] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState(false);

  const effectiveReport = useMemo(
    () => (wrappedReport && hideNames ? anonymizeReportData(wrappedReport) : wrappedReport),
    [wrappedReport, hideNames]
  );

  const boards = useMemo(() => {
    if (!effectiveReport) return [];
    const sb = effectiveReport.storyBreakdown;
    const storyItems = sb
      ? [
          { label: "Story Likes", count: sb.likes },
          { label: "Polls", count: sb.polls },
          { label: "Emoji Sliders", count: sb.sliders },
          { label: "Questions", count: sb.questions },
          { label: "Story Reactions", count: sb.reactions },
          { label: "Other Interactions", count: sb.other },
        ]
          .filter((s) => s.count > 0)
          .sort((a, b) => b.count - a.count)
      : [];
    const reactionItems = (effectiveReport.topMessageReactions ?? []).map((r) => ({
      label: r.emoji,
      count: r.count,
    }));

    return [
      { key: "liked", title: "Top Liked Creators", items: effectiveReport.topLikedCreators, unit: "likes" },
      { key: "dms", title: "Top Conversations (DMs)", items: effectiveReport.topConversations, unit: "msgs" },
      { key: "commented", title: "Top Commented Creators", items: effectiveReport.topCommentedCreators, unit: "comments" },
      { key: "saved", title: "Top Saved Creators", items: effectiveReport.topSavedCreators, unit: "saves" },
      { key: "searches", title: "Top Searches", items: effectiveReport.topSearches, unit: "searches" },
      { key: "reactions", title: "Top DM Reactions", items: reactionItems, unit: "reactions" },
      { key: "stories", title: "Story Interactions", items: storyItems, unit: "taps" },
    ].filter((b) => b.items.length > 0);
  }, [effectiveReport]);

  if (!wrappedReport) {
    return (
      <Card className="space-y-4 text-center py-10">
        <h1 className="text-xl font-bold text-[#262626] dark:text-[#f5f5f5]">
          No Report Loaded
        </h1>
        <p className="mx-auto max-w-md text-sm text-[#737373] dark:text-[#a8a8a8]">
          Upload your Instagram export ZIP or load the sample report to create a Top 10 poster.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link href="/create">
            <Button>
              <UploadCloud className="h-4 w-4" />
              Upload Export ZIP
            </Button>
          </Link>
          <Button
            variant="secondary"
            onClick={() => setWrappedReport(createDemoWrappedData())}
          >
            <Sparkles className="h-4 w-4 text-[#0095f6]" />
            Try Demo Wrapped
          </Button>
        </div>
      </Card>
    );
  }

  const activeBoard = boards.find((b) => b.key === boardKey) ?? boards[0];
  const totalAvailable = activeBoard ? activeBoard.items.length : 0;
  const effectiveLimit = Math.min(countLimit, totalAvailable);
  const visibleItems = activeBoard ? activeBoard.items.slice(0, effectiveLimit) : [];
  const activeStyle = POSTER_STYLES.find((s) => s.id === styleId) ?? POSTER_STYLES[0];
  const activeRatio = RATIO_OPTIONS.find((r) => r.id === ratio) ?? RATIO_OPTIONS[0];

  const handleDownload = async () => {
    if (!activeBoard) return;
    setIsSaving(true);
    try {
      await downloadPosterPng({
        title: activeBoard.title,
        items: visibleItems,
        unit: activeBoard.unit,
        styleId,
        shapeId,
        ratio,
        username: effectiveReport?.username ?? "user",
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#262626] dark:text-[#f5f5f5]">
            Create Top {visibleItems.length} Poster
          </h1>
          <p className="text-xs text-[#737373] dark:text-[#a8a8a8]">
            Pick a ranking, style and Instagram size to download and post.
          </p>
        </div>
        <Link href={backHref}>
          <Button variant="secondary" size="sm">
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Detailed Stats
          </Button>
        </Link>
      </div>

      {/* 2-Column Studio: Left = Live Preview, Right = All Controls + Download */}
      {activeBoard && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Roomy Live Poster Preview */}
          <div className="lg:col-span-7 flex justify-center">
            <div
              className={`relative rounded-2xl p-6 sm:p-8 shadow-xl flex flex-col justify-between overflow-hidden ${activeStyle.twBg} ${activeRatio.frameClass}`}
            >
              {/* 3D Background Shapes */}
              {shapeId === "orbs" && (
                <>
                  <div className="pointer-events-none absolute -top-14 -right-12 h-44 w-44 rounded-full border border-current/20 bg-current/10 shadow-[inset_0_2px_12px_rgba(255,255,255,0.25)]" />
                  <div className="pointer-events-none absolute -bottom-16 -left-12 h-40 w-40 rounded-full border border-current/20 bg-current/10 blur-xs" />
                </>
              )}
              {shapeId === "rings" && (
                <>
                  <div className="pointer-events-none absolute -top-10 -right-10 h-44 w-44 rounded-full border-4 border-current/20" />
                  <div className="pointer-events-none absolute -top-2 -right-2 h-28 w-28 rounded-full border-2 border-current/20" />
                  <div className="pointer-events-none absolute -bottom-12 -left-10 h-36 w-36 rounded-full border-4 border-current/20" />
                </>
              )}
              {shapeId === "cubes" && (
                <>
                  <div className="pointer-events-none absolute -top-8 -right-8 h-32 w-32 rounded-3xl border border-current/20 bg-current/10 rotate-18" />
                  <div className="pointer-events-none absolute top-[30%] left-4 h-16 w-16 rounded-2xl border border-current/15 bg-current/5 -rotate-12" />
                  <div className="pointer-events-none absolute top-[54%] right-6 h-24 w-24 rounded-3xl border border-current/15 bg-current/10 rotate-24" />
                  <div className="pointer-events-none absolute bottom-[22%] left-[18%] h-14 w-14 rounded-2xl border border-current/15 bg-current/5 rotate-12" />
                  <div className="pointer-events-none absolute -bottom-8 right-[20%] h-28 w-28 rounded-3xl border border-current/20 bg-current/10 -rotate-18" />
                </>
              )}
              {shapeId === "grid" && (
                <div className="pointer-events-none absolute inset-0 opacity-20 bg-[linear-gradient(to_right,currentColor_1px,transparent_1px),linear-gradient(to_bottom,currentColor_1px,transparent_1px)] bg-size-[36px_36px] mask-[radial-gradient(circle_at_50%_54%,transparent_18%,black_75%)]" />
              )}
              {shapeId === "waves" && (
                <svg
                  viewBox="0 0 400 500"
                  preserveAspectRatio="none"
                  className="pointer-events-none absolute inset-0 h-full w-full text-current"
                >
                  <defs>
                    <linearGradient id="waveGrad1" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="currentColor" stopOpacity="0.22" />
                      <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
                    </linearGradient>
                    <linearGradient id="waveGrad2" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="currentColor" stopOpacity="0.18" />
                      <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M0,250 C110,180 260,310 400,210 L400,500 L0,500 Z"
                    fill="url(#waveGrad2)"
                  />
                  <path
                    d="M0,330 C140,250 250,390 400,300 L400,500 L0,500 Z"
                    fill="url(#waveGrad1)"
                  />
                  <path
                    d="M0,410 C130,350 280,440 400,380 L400,500 L0,500 Z"
                    fill="url(#waveGrad1)"
                  />
                </svg>
              )}
              {shapeId === "halo" && (
                <>
                  <div className="pointer-events-none absolute top-1/2 left-1/2 h-80 w-80 -translate-x-1/2 -translate-y-1/2 rounded-full border-18 border-current/10 blur-md" />
                  {visibleItems.length === 1 && (
                    <div className="pointer-events-none absolute top-1/2 left-1/2 h-64 w-64 -translate-x-1/2 -translate-y-1/2 rounded-full border border-current/25 shadow-[0_0_50px_rgba(255,255,255,0.18)]" />
                  )}
                  <div className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-current/10 blur-2xl" />
                </>
              )}

              <div className="relative z-10 space-y-1">
                <p className="text-xs font-semibold tracking-wide opacity-80">
                  @{effectiveReport?.username} &bull; Insta Wrapped
                </p>
                <h2 className="text-2xl sm:text-3xl font-black tracking-tight">
                  {activeBoard.title}
                </h2>
              </div>

              {visibleItems.length === 1 && visibleItems[0] ? (
                <div
                  className={`relative z-10 my-auto p-6 sm:p-8 text-center space-y-3 ${
                    shapeId === "halo"
                      ? ""
                      : "rounded-3xl border border-current/20 bg-current/5"
                  }`}
                >
                  <p className="text-xs font-extrabold uppercase tracking-widest opacity-80">
                    #1 Spotlight
                  </p>
                  <p className="text-3xl sm:text-4xl font-black tracking-tight wrap-break-word">
                    {visibleItems[0].label}
                  </p>
                  <span className="inline-block rounded-xl border border-current/20 bg-current/5 px-4 py-1.5 text-base font-bold">
                    {formatCount(visibleItems[0].count)}{" "}
                    {visibleItems[0].count === 1 && activeBoard.unit === "searches"
                      ? "search"
                      : visibleItems[0].count === 1 && activeBoard.unit.endsWith("s")
                        ? activeBoard.unit.slice(0, -1)
                        : activeBoard.unit}
                  </span>
                </div>
              ) : (
                <div className="relative z-10 my-auto space-y-2.5 py-2">
                  {/* #1 Hero Winner */}
                  {visibleItems[0] && (
                    <div className="flex items-center justify-between gap-3 rounded-2xl border border-current/25 bg-current/12 px-4 py-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="shrink-0 rounded-lg bg-current/15 px-2 py-0.5 text-[11px] font-black tracking-wide">
                          #1
                        </span>
                        <span className="truncate text-sm font-black">
                          {visibleItems[0].label}
                        </span>
                      </div>
                      <span className="shrink-0 text-xs font-extrabold tabular-nums">
                        {formatCount(visibleItems[0].count)}{" "}
                        {visibleItems[0].count === 1 && activeBoard.unit === "searches"
                          ? "search"
                          : visibleItems[0].count === 1 && activeBoard.unit.endsWith("s")
                            ? activeBoard.unit.slice(0, -1)
                            : activeBoard.unit}
                      </span>
                    </div>
                  )}

                  {/* #2..N Clean Unified List */}
                  {visibleItems.length > 1 && (
                    <ul className="rounded-2xl bg-current/5 px-4 py-1 divide-y divide-current/10">
                      {visibleItems.slice(1).map((item, idx) => (
                        <li
                          key={`${item.label}-${idx + 1}`}
                          className="flex items-center justify-between gap-3 py-2 text-xs"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="w-4 shrink-0 text-[11px] font-bold opacity-60 tabular-nums">
                              {idx + 2}
                            </span>
                            <span className="truncate font-semibold">
                              {item.label}
                            </span>
                          </div>
                          <span className="shrink-0 font-bold opacity-80 tabular-nums">
                            {formatCount(item.count)}{" "}
                            {item.count === 1 && activeBoard.unit === "searches"
                              ? "search"
                              : item.count === 1 && activeBoard.unit.endsWith("s")
                                ? activeBoard.unit.slice(0, -1)
                                : activeBoard.unit}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Right: Sticky Controls + Download at Far Right */}
          <Card className="lg:col-span-5 lg:sticky lg:top-6 space-y-5">
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-[#737373] dark:text-[#a8a8a8]">
                Ranking Category
              </p>
              <div className="flex flex-wrap gap-1.5">
                {boards.map((b) => (
                  <Button
                    key={b.key}
                    type="button"
                    variant={activeBoard.key === b.key ? "primary" : "secondary"}
                    size="sm"
                    onClick={() => setBoardKey(b.key)}
                  >
                    {b.title}
                  </Button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-[#737373] dark:text-[#a8a8a8]">
                Poster Style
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

            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-[#737373] dark:text-[#a8a8a8]">
                3D Background Shapes
              </p>
              <div className="flex flex-wrap gap-1.5">
                {POSTER_SHAPES.map((sh) => (
                  <button
                    key={sh.id}
                    type="button"
                    onClick={() => setShapeId(sh.id)}
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                      shapeId === sh.id
                        ? "bg-[#262626] dark:bg-[#f5f5f5] text-white dark:text-black"
                        : "bg-[#efefef] dark:bg-[#262626] text-[#262626] dark:text-[#f5f5f5]"
                    }`}
                  >
                    {sh.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-[#737373] dark:text-[#a8a8a8]">
                Instagram Size
              </p>
              <div className="flex flex-wrap gap-1.5">
                {RATIO_OPTIONS.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setRatio(r.id)}
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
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

            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-[#737373] dark:text-[#a8a8a8]">
                Items Shown ({totalAvailable} available)
              </p>
              <div className="flex flex-wrap gap-1.5">
                {([1, 4, 8, 10] as const)
                  .filter((n) => n <= totalAvailable)
                  .map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setCountLimit(n)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                        effectiveLimit === n
                          ? "bg-[#262626] dark:bg-[#f5f5f5] text-white dark:text-black"
                          : "bg-[#efefef] dark:bg-[#262626] text-[#262626] dark:text-[#f5f5f5]"
                      }`}
                    >
                      Top {n}
                    </button>
                  ))}
                {totalAvailable > 0 && ![1, 4, 8, 10].includes(totalAvailable) && totalAvailable < 10 && (
                  <button
                    type="button"
                    onClick={() => setCountLimit(totalAvailable)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                      effectiveLimit === totalAvailable
                        ? "bg-[#262626] dark:bg-[#f5f5f5] text-white dark:text-black"
                        : "bg-[#efefef] dark:bg-[#262626] text-[#262626] dark:text-[#f5f5f5]"
                    }`}
                  >
                    All ({totalAvailable})
                  </button>
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-[#737373] dark:text-[#a8a8a8]">
                Privacy
              </p>
              <button
                type="button"
                onClick={() => setHideNames((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  hideNames
                    ? "bg-[#0095f6] text-white"
                    : "bg-[#efefef] dark:bg-[#262626] text-[#262626] dark:text-[#f5f5f5] hover:bg-[#e2e2e2] dark:hover:bg-[#363636]"
                }`}
              >
                {hideNames ? (
                  <>
                    <EyeOff className="h-3.5 w-3.5" />
                    Names Hidden
                  </>
                ) : (
                  <>
                    <Eye className="h-3.5 w-3.5" />
                    Hide Names (Numbers Only)
                  </>
                )}
              </button>
            </div>

            <Button
              onClick={handleDownload}
              disabled={isSaving}
              size="md"
              className="w-full whitespace-nowrap"
            >
              <Download className="h-4 w-4 shrink-0" />
              {isSaving ? "Exporting PNG..." : `Download PNG (${activeRatio.label})`}
            </Button>
          </Card>
        </div>
      )}
    </div>
  );
}

export default function PosterPage() {
  return (
    <AppShell wide>
      <Suspense fallback={null}>
        <PosterBuilderInner />
      </Suspense>
    </AppShell>
  );
}
