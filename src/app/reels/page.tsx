"use client";

import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronDown, ChevronUp, Loader2, UploadCloud } from "lucide-react";
import { AppShell, Button } from "@/components";
import { VIDEO_DESIGNS, type VideoDesignId } from "@/lib/export/mediaExport";
import {
  fetchReelsFeedDeduped,
  getLastReelsViewState,
  getReelsCacheEntry,
  isReelsCacheStale,
  setLastReelsViewState,
  setReelsCacheEntry,
  type ReelsFilterKey,
} from "@/lib/reels/clientCache";
import type { CommunityReel } from "@/lib/reels/types";
import { ReelPreviewCard } from "./_components/ReelPreviewCard";

export default function ReelsPage() {
  const [filter, setFilter] = useState<ReelsFilterKey>("all");
  const [items, setItems] = useState<CommunityReel[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [hasMore, setHasMore] = useState<boolean>(false);
  const [nextOffset, setNextOffset] = useState<number | null>(null);
  const [loadingMore, setLoadingMore] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [muted, setMuted] = useState<boolean>(true);
  const reelStageRef = useRef<HTMLDivElement | null>(null);
  const reelScrollerRef = useRef<HTMLDivElement | null>(null);
  const wheelLockRef = useRef<number>(0);
  const stageTransitionUntilRef = useRef<number>(0);
  const restoredScrollRef = useRef<boolean>(false);
  const hydratedRef = useRef<boolean>(false);

  // Hydrate synchronously before paint from sessionStorage/memory cache (no SSR mismatch, no reload flash)
  useLayoutEffect(() => {
    if (hydratedRef.current) return;
    hydratedRef.current = true;
    const savedView = getLastReelsViewState();
    const cached = getReelsCacheEntry(savedView.filter);
    if (savedView.filter !== "all") {
      setFilter(savedView.filter);
    }
    if (cached) {
      setItems(cached.items);
      setTotalCount(cached.totalCount);
      setHasMore(cached.hasMore);
      setNextOffset(cached.nextOffset);
      setLoading(false);
      const clampedIdx = Math.min(savedView.activeIndex, Math.max(0, cached.items.length - 1));
      setActiveIndex(clampedIdx);
      if (clampedIdx > 0 && !restoredScrollRef.current) {
        restoredScrollRef.current = true;
        requestAnimationFrame(() => {
          const target = reelScrollerRef.current?.querySelector<HTMLElement>(
            `[data-reel-index="${clampedIdx}"]`
          );
          target?.scrollIntoView({ behavior: "instant", block: "center" });
        });
      }
    }
  }, []);

  useEffect(() => {
    if (!hydratedRef.current) return;
    setLastReelsViewState(filter, activeIndex);
  }, [filter, activeIndex]);

  useEffect(() => {
    let cancelled = false;
    const cached = getReelsCacheEntry(filter);

    if (cached) {
      setItems(cached.items);
      setTotalCount(cached.totalCount);
      setHasMore(cached.hasMore);
      setNextOffset(cached.nextOffset);
      setLoading(false);
      if (!isReelsCacheStale(cached)) {
        return;
      }
    } else {
      setLoading(true);
      setActiveIndex(0);
      setHasMore(false);
      setNextOffset(null);
      if (reelScrollerRef.current) {
        reelScrollerRef.current.scrollTop = 0;
      }
    }

    fetchReelsFeedDeduped(filter, 10, 0)
      .then((data) => {
        if (cancelled) return;
        setItems(data.items);
        setTotalCount(data.totalCount);
        setHasMore(data.hasMore);
        setNextOffset(data.nextOffset);
        setReelsCacheEntry(filter, data);
      })
      .catch(() => {
        if (!cancelled && !cached) setItems([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [filter]);

  // Infinite scroll: prefetch next batch when nearing the end of loaded Reels
  useEffect(() => {
    if (!hasMore || nextOffset === null || loadingMore || loading) return;
    if (activeIndex < items.length - 2) return;

    let cancelled = false;
    setLoadingMore(true);
    fetchReelsFeedDeduped(filter, 10, nextOffset)
      .then((data) => {
        if (cancelled) return;
        const incoming = data.items;
        const nextHasMore = data.hasMore;
        const nextOff = data.nextOffset;
        if (incoming.length > 0) {
          setItems((prev) => {
            const seen = new Set(prev.map((r) => r.id));
            const merged = [...prev, ...incoming.filter((r) => !seen.has(r.id))];
            setReelsCacheEntry(filter, {
              items: merged,
              totalCount,
              hasMore: nextHasMore,
              nextOffset: nextOff,
            });
            return merged;
          });
        }
        setHasMore(nextHasMore);
          setNextOffset(nextOff);
        }
      )
      .catch(() => {
        // ignore transient fetch errors
      })
      .finally(() => {
        if (!cancelled) setLoadingMore(false);
      });

    return () => {
      cancelled = true;
    };
  }, [activeIndex, filter, hasMore, items.length, loading, loadingMore, nextOffset]);

  const scrollToIndex = useCallback(
    (idx: number) => {
      const clamped = Math.max(0, Math.min(Math.max(0, items.length - 1), idx));
      const scroller = reelScrollerRef.current;
      if (!scroller) return;
      const target = scroller.querySelector<HTMLElement>(
        `[data-reel-index="${clamped}"]`
      );
      target?.scrollIntoView({ behavior: "smooth", block: "center" });
    },
    [items.length]
  );

  const goPrev = useCallback(() => {
    scrollToIndex(activeIndex - 1);
  }, [activeIndex, scrollToIndex]);

  const goNext = useCallback(() => {
    scrollToIndex(activeIndex + 1);
  }, [activeIndex, scrollToIndex]);

  // IntersectionObserver tracks which Reel is snapped into view (autoplay/pause + fade)
  useEffect(() => {
    const scroller = reelScrollerRef.current;
    if (!scroller || items.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.6) {
            const idx = Number((entry.target as HTMLElement).dataset.reelIndex);
            if (!Number.isNaN(idx)) {
              setActiveIndex(idx);
            }
          }
        }
      },
      { root: scroller, threshold: [0.6] }
    );

    const slides = scroller.querySelectorAll<HTMLElement>("[data-reel-index]");
    slides.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [items]);

  // Smooth transition between page header and full-viewport snap-scroll Reel stage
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

    const onWheel = (e: WheelEvent) => {
      if (items.length === 0) return;
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;

      const now = Date.now();
      // Swallow leftover trackpad momentum while transitioning between header and Reel stage
      if (now < stageTransitionUntilRef.current) {
        e.preventDefault();
        return;
      }

      const stage = reelStageRef.current;
      const scroller = reelScrollerRef.current;
      const stageTop = stage ? stage.getBoundingClientRect().top + window.scrollY : 0;
      const targetY = Math.max(0, stageTop);

      // At header -> scrolling down smoothly brings Reel 1 into full view without skipping to Reel 2
      if (e.deltaY > 0 && stage && window.scrollY < targetY - 24) {
        e.preventDefault();
        if (Math.abs(e.deltaY) < 10) return;
        if (now - wheelLockRef.current < 500) return;
        wheelLockRef.current = now;
        stageTransitionUntilRef.current = now + 750;
        window.scrollTo({ top: targetY, behavior: "smooth" });
        return;
      }

      // On Reel stage at top of first Reel -> scrolling up returns to header & filter pills
      if (
        e.deltaY < 0 &&
        scroller &&
        scroller.scrollTop <= 2 &&
        window.scrollY > 24
      ) {
        e.preventDefault();
        if (Math.abs(e.deltaY) < 10) return;
        if (now - wheelLockRef.current < 500) return;
        wheelLockRef.current = now;
        stageTransitionUntilRef.current = now + 750;
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("wheel", onWheel);
    };
  }, [goNext, goPrev, items.length]);

  return (
    <AppShell wide>
      {/* Header Card */}
      <div className="rounded-2xl border border-[#dbdbdb] dark:border-[#262626] bg-white dark:bg-[#121212] px-4 py-3.5 sm:px-5 sm:py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="space-y-0.5">
          <h1 className="text-base sm:text-lg font-bold text-[#262626] dark:text-[#f5f5f5]">
            Wrapped Reels
          </h1>
          <p className="text-xs text-[#737373] dark:text-[#a8a8a8]">
            {totalCount > 0
              ? `${totalCount.toLocaleString("en-US")} ${totalCount === 1 ? "Wrapped" : "Wrappeds"} shared by the community. Preview any template and use it for yours.`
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

      {/* SSR-accessible template summary for search & AI crawlers */}
      <section className="sr-only" aria-label="Wrapped Video Templates">
        <h2>Available Instagram Wrapped Video Themes</h2>
        <ul>
          {VIDEO_DESIGNS.map((d) => (
            <li key={d.id}>
              {d.label}: Preview community Instagram Wrapped Reels and apply this
              template to your own 2026 year in review.
            </li>
          ))}
        </ul>
      </section>

      {/* Single-Reel Scroll-Snap Viewport (One at a time, header scrolls off above when scrolling down) */}
      {loading ? (
        <div className="flex min-h-48 flex-col items-center justify-center gap-3 rounded-2xl border border-[#dbdbdb] dark:border-[#262626] bg-white dark:bg-[#121212] p-8 text-center">
          <Loader2 className="h-5 w-5 animate-spin text-[#0095f6]" />
          <p className="text-xs font-medium text-[#737373] dark:text-[#a8a8a8]">
            Loading Wrapped Reels...
          </p>
        </div>
      ) : items.length === 0 ? (
        <div className="flex min-h-48 flex-col items-center justify-center gap-3 rounded-2xl border border-[#dbdbdb] dark:border-[#262626] bg-white dark:bg-[#121212] p-8 text-center">
          <p className="text-sm font-semibold text-[#262626] dark:text-[#f5f5f5]">
            {filter === "all"
              ? "No Wrapped Reels published yet"
              : "No Reels in this template yet"}
          </p>
          <p className="text-xs text-[#737373] dark:text-[#a8a8a8]">
            Create your Wrap and publish it to share with the community.
          </p>
          <Link href="/create" className="pt-1">
            <Button size="sm" className="h-9 rounded-xl px-4 text-xs font-semibold">
              <UploadCloud className="h-3.5 w-3.5" />
              Create Wrap
            </Button>
          </Link>
        </div>
      ) : (
        <div
          ref={reelStageRef}
          className="flex h-[calc(100dvh-7.5rem-env(safe-area-inset-bottom))] sm:h-dvh items-center justify-center gap-4 -mb-4 sm:-mb-12"
        >
          <div
            ref={reelScrollerRef}
            onScroll={() => {
              const stage = reelStageRef.current;
              if (!stage) return;
              const stageTop = Math.max(
                0,
                stage.getBoundingClientRect().top + window.scrollY - 56
              );
              if (window.scrollY < stageTop - 24) {
                window.scrollTo({ top: stageTop, behavior: "smooth" });
              }
            }}
            className="flex h-full w-full flex-1 flex-col gap-4 sm:gap-6 overflow-y-auto py-1 sm:py-4 snap-y snap-mandatory scrollbar-none overscroll-y-auto touch-pan-y"
          >
            {items.map((reel, idx) => {
              const shouldMount = Math.abs(idx - activeIndex) <= 1;
              return (
                <div
                  key={reel.id}
                  data-reel-index={idx}
                  className="h-[calc(100dvh-8rem-env(safe-area-inset-bottom))] sm:h-[calc(100dvh-2rem)] max-h-225 min-h-96 w-full shrink-0 snap-center snap-always"
                >
                  {shouldMount ? (
                    <ReelPreviewCard
                      reel={reel}
                      isActive={idx === activeIndex}
                      muted={muted}
                      onToggleMute={() => setMuted((v) => !v)}
                      onUnpublished={(reelId) => {
                        const nextItems = items.filter((item) => item.id !== reelId);
                        const nextTotal = Math.max(0, totalCount - 1);
                        setItems(nextItems);
                        setTotalCount(nextTotal);
                        setActiveIndex((prev) =>
                          Math.min(prev, Math.max(0, nextItems.length - 1))
                        );
                        setReelsCacheEntry(filter, {
                          items: nextItems,
                          totalCount: nextTotal,
                          hasMore,
                          nextOffset,
                        });
                      }}
                    />
                  ) : (
                    <div className="mx-auto h-full aspect-9/16 max-w-full rounded-xl bg-black/10 dark:bg-white/5" />
                  )}
                </div>
              );
            })}
          </div>

          {/* Up / Down Reel Navigation Controls (Desktop only, no counter) */}
          {items.length > 1 && (
            <div className="hidden md:flex flex-col items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={goPrev}
                disabled={activeIndex === 0}
                aria-label="Previous reel"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-[#dbdbdb] dark:border-[#262626] bg-white dark:bg-[#121212] text-[#262626] dark:text-[#f5f5f5] shadow-sm transition-opacity hover:bg-[#fafafa] dark:hover:bg-[#1a1a1a] disabled:opacity-35 cursor-pointer disabled:cursor-default"
              >
                <ChevronUp className="h-5 w-5" />
              </button>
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
