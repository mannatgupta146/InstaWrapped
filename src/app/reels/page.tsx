"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronDown, ChevronUp, UploadCloud } from "lucide-react";
import { AppShell, Button } from "@/components";
import { VIDEO_DESIGNS, type VideoDesignId } from "@/lib/export/mediaExport";
import type { CommunityReel } from "@/lib/reels/types";
import { ReelPreviewCard } from "./_components/ReelPreviewCard";

export default function ReelsPage() {
  const [filter, setFilter] = useState<VideoDesignId | "all">("all");
  const [items, setItems] = useState<CommunityReel[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const scrollerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setActiveIndex(0);
    if (scrollerRef.current) {
      scrollerRef.current.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
    }
    const qs = filter === "all" ? "" : `?designId=${encodeURIComponent(filter)}`;
    fetch(`/api/reels${qs}`)
      .then((res) => res.json())
      .then((data: { items?: CommunityReel[]; totalCount?: number }) => {
        if (cancelled) return;
        setItems(Array.isArray(data.items) ? data.items : []);
        setTotalCount(typeof data.totalCount === "number" ? data.totalCount : 0);
      })
      .catch(() => {
        if (!cancelled) setItems([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [filter]);

  const scrollToIndex = useCallback(
    (nextIdx: number) => {
      const clamped = Math.max(0, Math.min(items.length - 1, nextIdx));
      const el = scrollerRef.current;
      if (!el) return;
      el.scrollTo({
        top: clamped * el.clientHeight,
        behavior: "smooth",
      });
    },
    [items.length]
  );

  const goPrev = useCallback(() => {
    scrollToIndex(activeIndex - 1);
  }, [activeIndex, scrollToIndex]);

  const goNext = useCallback(() => {
    scrollToIndex(activeIndex + 1);
  }, [activeIndex, scrollToIndex]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowUp") {
        e.preventDefault();
        goPrev();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        goNext();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [goNext, goPrev]);

  const handleScroll = () => {
    const el = scrollerRef.current;
    if (!el || el.clientHeight <= 0) return;
    const nextIdx = Math.round(el.scrollTop / el.clientHeight);
    if (nextIdx !== activeIndex && nextIdx >= 0 && nextIdx < items.length) {
      setActiveIndex(nextIdx);
    }
  };

  return (
    <AppShell>
      {/* Header Card */}
      <div className="rounded-2xl border border-[#dbdbdb] dark:border-[#262626] bg-white dark:bg-[#121212] px-4 py-3.5 sm:px-5 sm:py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="space-y-0.5">
          <h1 className="text-base sm:text-lg font-bold text-[#262626] dark:text-[#f5f5f5]">
            Wrapped Reels
          </h1>
          <p className="text-xs text-[#737373] dark:text-[#a8a8a8]">
            {totalCount > 0
              ? `${totalCount.toLocaleString("en-US")} Wrappeds shared by the community. Preview any template and use it for yours.`
              : "Preview community Wrappeds across all templates."}
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <Link href="/create">
            <Button
              size="sm"
              className="h-10 rounded-xl px-4 text-sm font-semibold whitespace-nowrap"
            >
              <UploadCloud className="h-4 w-4" />
              Create Yours
            </Button>
          </Link>
        </div>
      </div>

      {/* Template Filter Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        <button
          type="button"
          onClick={() => setFilter("all")}
          className={`shrink-0 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
            filter === "all"
              ? "bg-[#262626] dark:bg-[#f5f5f5] text-white dark:text-black"
              : "bg-[#efefef] dark:bg-[#262626] text-[#262626] dark:text-[#f5f5f5] hover:bg-[#e2e2e2] dark:hover:bg-[#333333]"
          }`}
        >
          All Templates
        </button>
        {VIDEO_DESIGNS.map((d) => (
          <button
            key={d.id}
            type="button"
            onClick={() => setFilter(d.id)}
            className={`shrink-0 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              filter === d.id
                ? "bg-[#262626] dark:bg-[#f5f5f5] text-white dark:text-black"
                : "bg-[#efefef] dark:bg-[#262626] text-[#262626] dark:text-[#f5f5f5] hover:bg-[#e2e2e2] dark:hover:bg-[#333333]"
            }`}
          >
            {d.label}
          </button>
        ))}
      </div>

      {/* Single-Reel Scroll-Snap Viewport (One at a time, smooth slide on scroll/buttons/keys) */}
      {loading ? (
        <div className="mx-auto w-full max-w-[380px] aspect-9/16 animate-pulse rounded-2xl border border-[#dbdbdb] dark:border-[#262626] bg-[#fafafa] dark:bg-[#121212]" />
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-[#dbdbdb] dark:border-[#262626] bg-white dark:bg-[#121212] p-8 text-center space-y-3">
          <p className="text-sm font-semibold text-[#262626] dark:text-[#f5f5f5]">
            No Reels in this template yet
          </p>
          <p className="text-xs text-[#737373] dark:text-[#a8a8a8]">
            Generate your Wrapped and publish it with this template.
          </p>
        </div>
      ) : (
        <div className="flex items-center justify-center gap-4 pb-2">
          <div
            ref={scrollerRef}
            onScroll={handleScroll}
            className="w-full max-w-[380px] aspect-9/16 overflow-y-auto snap-y snap-mandatory rounded-2xl bg-black shadow-2xl scrollbar-none"
          >
            {items.map((reel, idx) => (
              <div
                key={reel.id}
                className="h-full w-full snap-start snap-always shrink-0"
              >
                <ReelPreviewCard reel={reel} isActive={idx === activeIndex} />
              </div>
            ))}
          </div>

          {/* Up / Down Reel Navigation Controls */}
          {items.length > 1 && (
            <div className="flex flex-col items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={goPrev}
                disabled={activeIndex === 0}
                aria-label="Previous reel"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-[#dbdbdb] dark:border-[#262626] bg-white dark:bg-[#121212] text-[#262626] dark:text-[#f5f5f5] shadow-sm transition-opacity hover:bg-[#fafafa] dark:hover:bg-[#1a1a1a] disabled:opacity-35 cursor-pointer disabled:cursor-default"
              >
                <ChevronUp className="h-5 w-5" />
              </button>
              <span className="text-[11px] font-semibold text-[#737373] dark:text-[#a8a8a8] tabular-nums">
                {activeIndex + 1}/{items.length}
              </span>
              <button
                type="button"
                onClick={goNext}
                disabled={activeIndex === items.length - 1}
                aria-label="Next reel"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-[#dbdbdb] dark:border-[#262626] bg-white dark:bg-[#121212] text-[#262626] dark:text-[#f5f5f5] shadow-sm transition-opacity hover:bg-[#fafafa] dark:hover:bg-[#1a1a1a] disabled:opacity-35 cursor-pointer disabled:cursor-default"
              >
                <ChevronDown className="h-5 w-5" />
              </button>
            </div>
          )}
        </div>
      )}
    </AppShell>
  );
}
