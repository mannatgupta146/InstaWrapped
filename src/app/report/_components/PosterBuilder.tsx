"use client";

import React, { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, Check, ChevronDown, Download, Play, UploadCloud } from "lucide-react";
import { AppShell, Button, Card } from "@/components";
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
  { id: "wide", label: "Wide", frameClass: "mx-auto w-full max-w-3xl min-h-72 sm:min-h-112" },
  { id: "9:16", label: "Story 9:16", frameClass: "mx-auto w-full max-w-sm aspect-9/16" },
  { id: "4:5", label: "Post 4:5", frameClass: "mx-auto w-full max-w-md aspect-4/5" },
  { id: "1:1", label: "Square 1:1", frameClass: "mx-auto w-full max-w-lg aspect-square" },
];

interface PosterDropdownOption {
  value: string;
  label: string;
}

function PosterDropdown({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: PosterDropdownOption[];
  onChange: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [open]);

  const activeLabel = options.find((o) => o.value === value)?.label ?? "";

  return (
    <div className="space-y-1.5 relative" ref={wrapRef}>
      <span className="block text-xs font-semibold text-[#737373] dark:text-[#a8a8a8]">
        {label}
      </span>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="flex w-full h-10 items-center justify-between gap-2 rounded-xl border border-[#dbdbdb] dark:border-[#262626] bg-[#fafafa] dark:bg-[#1a1a1a] px-3 text-sm font-semibold text-[#262626] dark:text-[#f5f5f5] hover:bg-[#efefef] dark:hover:bg-[#222222] transition-colors cursor-pointer"
      >
        <span className="truncate">{activeLabel}</span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-[#737373] transition-transform ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <div className="absolute left-0 right-0 z-30 mt-1.5 max-h-60 overflow-y-auto rounded-xl border border-[#dbdbdb] dark:border-[#262626] bg-white dark:bg-[#1a1a1a] p-1 shadow-xl">
          {options.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => {
                onChange(opt.value);
                setOpen(false);
              }}
              className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium transition-colors cursor-pointer ${
                value === opt.value
                  ? "bg-[#efefef] dark:bg-[#262626] font-semibold text-[#262626] dark:text-[#f5f5f5]"
                  : "text-[#525252] dark:text-[#a8a8a8] hover:bg-[#fafafa] dark:hover:bg-[#222222]"
              }`}
            >
              <span className="truncate">{opt.label}</span>
              {value === opt.value && (
                <Check className="h-3.5 w-3.5 shrink-0 text-[#0095f6]" />
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function PosterBuilderInner({
  basePath,
  demoMode,
}: {
  basePath: string;
  demoMode: boolean;
}) {
  const searchParams = useSearchParams();
  const initialBoard = searchParams.get("board") ?? "liked";
  const initialLimit = Number(searchParams.get("limit")) || 4;
  const fromSection = searchParams.get("from");
  const backHref = fromSection
    ? `${basePath}/details#${fromSection}`
    : `${basePath}/details`;

  const { wrappedReport } = useWrapped();
  const demoReport = useMemo(
    () => (demoMode ? createDemoWrappedData() : null),
    [demoMode]
  );
  const report = demoMode ? demoReport : wrappedReport;

  const [boardKey, setBoardKey] = useState(initialBoard);
  const [styleId, setStyleId] = useState<PosterStyleId>("insta");
  const [shapeId, setShapeId] = useState<PosterShapeId>("orbs");
  const [ratio, setRatio] = useState<CardRatio>("4:5");
  const [countLimit, setCountLimit] = useState<number>(initialLimit);
  const [isSaving, setIsSaving] = useState(false);
  const controlsCardRef = useRef<HTMLDivElement | null>(null);
  const pendingAnchorTopRef = useRef<number | null>(null);

  const handleRatioChange = (nextRatio: CardRatio) => {
    pendingAnchorTopRef.current =
      controlsCardRef.current?.getBoundingClientRect().top ?? null;
    setRatio(nextRatio);
  };

  useLayoutEffect(() => {
    const prevTop = pendingAnchorTopRef.current;
    if (prevTop === null) return;
    pendingAnchorTopRef.current = null;
    const nextTop = controlsCardRef.current?.getBoundingClientRect().top ?? null;
    if (nextTop !== null) {
      window.scrollBy({ top: nextTop - prevTop, behavior: "instant" });
    }
  }, [ratio]);

  const boards = useMemo(() => {
    if (!report) return [];
    const sb = report.storyBreakdown;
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
    const reactionItems = (report.topMessageReactions ?? []).map((r) => ({
      label: r.emoji,
      count: r.count,
    }));

    return [
      { key: "liked", title: "Top Liked Creators", items: report.topLikedCreators, unit: "likes" },
      { key: "dms", title: "Top Conversations (DMs)", items: report.topConversations, unit: "msgs" },
      { key: "commented", title: "Top Commented Creators", items: report.topCommentedCreators, unit: "comments" },
      { key: "saved", title: "Top Saved Creators", items: report.topSavedCreators, unit: "saves" },
      { key: "searches", title: "Top Searches", items: report.topSearches, unit: "searches" },
      { key: "reactions", title: "Top DM Reactions", items: reactionItems, unit: "reactions" },
      { key: "stories", title: "Story Interactions", items: storyItems, unit: "taps" },
    ].filter((b) => b.items.length > 0);
  }, [report]);

  if (!report) {
    return (
      <Card className="space-y-4 text-center py-10">
        <h1 className="text-xl font-bold text-[#262626] dark:text-[#f5f5f5]">
          No Report Loaded
        </h1>
        <p className="mx-auto max-w-md text-sm text-[#737373] dark:text-[#a8a8a8]">
          Upload your Instagram export ZIP or preview the demo poster studio.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link href="/create">
            <Button>
              <UploadCloud className="h-4 w-4" />
              Create Wrap
            </Button>
          </Link>
          <Link href="/demo-report/details/poster">
            <Button variant="secondary">
              <Play className="h-4 w-4 text-[#0095f6]" />
              Try Demo Poster
            </Button>
          </Link>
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
        username: report.username ?? "user",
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
          <p className="text-sm text-[#737373] dark:text-[#a8a8a8]">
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

      {/* Poster Preview Above + Compact Controls Below */}
      {activeBoard && (
        <div className="space-y-6">
          {/* Live Poster Preview */}
          <div className="flex justify-center">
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
                  @{report.username} &bull; Insta Wrapped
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
                <div className="relative z-10 my-auto space-y-3 py-2">
                  {/* #1 Hero Winner */}
                  {visibleItems[0] && (
                    <div className="flex items-center justify-between gap-2 sm:gap-3 rounded-2xl border border-current/25 bg-current/12 px-3 py-3 sm:px-5 sm:py-4">
                      <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                        <span className="shrink-0 rounded-lg bg-current/15 px-2 sm:px-2.5 py-0.5 text-xs sm:text-sm font-black tracking-wide">
                          #1
                        </span>
                        <span className="text-sm sm:text-lg font-black wrap-break-word">
                          {visibleItems[0].label}
                        </span>
                      </div>
                      <span className="shrink-0 text-xs sm:text-base font-extrabold tabular-nums">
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
                    <ul className="rounded-2xl bg-current/5 px-3 sm:px-5 py-1.5 divide-y divide-current/10">
                      {visibleItems.slice(1).map((item, idx) => (
                        <li
                          key={`${item.label}-${idx + 1}`}
                          className="flex items-center justify-between gap-2 sm:gap-3 py-2.5 sm:py-3 text-xs sm:text-base"
                        >
                          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                            <span className="w-4 sm:w-5 shrink-0 text-[11px] sm:text-sm font-bold opacity-60 tabular-nums">
                              {idx + 2}
                            </span>
                            <span className="font-semibold wrap-break-word">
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

          {/* Below Poster: Dropdowns + Size/Count + Download */}
          <div ref={controlsCardRef} className="mx-auto max-w-3xl">
            <Card className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <PosterDropdown
                  label="Ranking Category"
                  value={activeBoard.key}
                  options={boards.map((b) => ({ value: b.key, label: b.title }))}
                  onChange={setBoardKey}
                />
                <PosterDropdown
                  label="Poster Style"
                  value={styleId}
                  options={POSTER_STYLES.map((s) => ({ value: s.id, label: s.label }))}
                  onChange={(val) => setStyleId(val as PosterStyleId)}
                />
                <PosterDropdown
                  label="3D Background Shapes"
                  value={shapeId}
                  options={POSTER_SHAPES.map((sh) => ({ value: sh.id, label: sh.label }))}
                  onChange={(val) => setShapeId(val as PosterShapeId)}
                />
              </div>

              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pt-1 border-t border-[#efefef] dark:border-[#262626]">
                <div className="flex flex-wrap items-center gap-4">
                  <div className="space-y-1.5">
                    <p className="text-xs font-semibold text-[#737373] dark:text-[#a8a8a8]">
                      Instagram Size
                    </p>
                    <div className="flex items-center gap-1 sm:gap-1.5 overflow-x-auto scrollbar-none">
                      {RATIO_OPTIONS.map((r) => (
                        <button
                          key={r.id}
                          type="button"
                          onClick={() => handleRatioChange(r.id)}
                          className={`shrink-0 whitespace-nowrap rounded-lg px-2 sm:px-2.5 py-1.5 text-[11px] sm:text-xs font-semibold transition-colors cursor-pointer ${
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
                          key={totalAvailable}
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
                </div>

                <Button
                  onClick={handleDownload}
                  disabled={isSaving}
                  size="md"
                  className="w-full sm:w-56 justify-center shrink-0 whitespace-nowrap"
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
  );
}

export function PosterBuilder({
  basePath = "/report",
  demoMode = false,
}: {
  basePath?: string;
  demoMode?: boolean;
}) {
  return (
    <AppShell wide>
      <Suspense fallback={null}>
        <PosterBuilderInner basePath={basePath} demoMode={demoMode} />
      </Suspense>
    </AppShell>
  );
}
