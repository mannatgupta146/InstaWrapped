"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BarChart2,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Heart,
  MessageCircle,
  Smile,
  Users,
  X,
} from "lucide-react";
import { formatCompactCount, formatCount } from "@/lib/formatters";
import type { WrappedReportData } from "@/types";
import type { StoryHighlightId } from "./StoryHighlights";

const STORY_ORDER: StoryHighlightId[] = [
  "year",
  "creators",
  "interests",
  "best",
  "emojis",
  "summary",
];

const STORY_META: Record<
  StoryHighlightId,
  {
    title: string;
    subtitle: string;
    gradient: string;
    icon: React.ComponentType<{ className?: string }>;
    ctaLabel: string;
    ctaHref: string;
  }
> = {
  year: {
    title: "Your year",
    subtitle: "Your Instagram year at a glance",
    gradient: "from-[#1a0b2e] via-[#831843] to-[#f97316]",
    icon: Calendar,
    ctaLabel: "Open Wrapped Video",
    ctaHref: "/report",
  },
  creators: {
    title: "Creators",
    subtitle: "Accounts you interacted with most",
    gradient: "from-[#3b0764] via-[#be185d] to-[#fb7185]",
    icon: Users,
    ctaLabel: "Create Creators Poster",
    ctaHref: "/report/details/poster?board=liked",
  },
  interests: {
    title: "Searches",
    subtitle: "What you looked up most",
    gradient: "from-[#0f172a] via-[#1d4ed8] to-[#06b6d4]",
    icon: Heart,
    ctaLabel: "Download Searches Poster",
    ctaHref: "/report/details/poster?board=searches",
  },
  best: {
    title: "Chats",
    subtitle: "Your most messaged DMs",
    gradient: "from-[#7c2d12] via-[#e11d48] to-[#f59e0b]",
    icon: MessageCircle,
    ctaLabel: "Customize Chats Poster",
    ctaHref: "/report/details/poster?board=dms",
  },
  emojis: {
    title: "Emojis",
    subtitle: "Your most used DM reactions",
    gradient: "from-[#4a044e] via-[#db2777] to-[#fb923c]",
    icon: Smile,
    ctaLabel: "Save Emoji Poster",
    ctaHref: "/report/details/poster?board=reactions",
  },
  summary: {
    title: "Summary",
    subtitle: "Complete activity breakdown",
    gradient: "from-[#09090b] via-[#312e81] to-[#c026d3]",
    icon: BarChart2,
    ctaLabel: "Generate Summary Poster",
    ctaHref: "/report/summary",
  },
};

interface StoryHighlightModalProps {
  activeId: StoryHighlightId | null;
  data: WrappedReportData;
  isDemo?: boolean;
  onSelect: (id: StoryHighlightId) => void;
  onClose: () => void;
}

export function StoryHighlightModal({
  activeId,
  data,
  isDemo = false,
  onSelect,
  onClose,
}: StoryHighlightModalProps) {
  const currentIdx = activeId ? STORY_ORDER.indexOf(activeId) : -1;

  useEffect(() => {
    if (!activeId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") {
        if (currentIdx < STORY_ORDER.length - 1) {
          onSelect(STORY_ORDER[currentIdx + 1]);
        } else {
          onClose();
        }
      }
      if (e.key === "ArrowLeft" && currentIdx > 0) {
        onSelect(STORY_ORDER[currentIdx - 1]);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeId, currentIdx, onClose, onSelect]);

  if (!activeId || currentIdx === -1) return null;

  const meta = STORY_META[activeId];
  const Icon = meta.icon;
  const yearLabel = `${data.latestYear ?? new Date().getFullYear()}`;
  const topCreator = data.topLikedCreators[0];
  const topConvo = data.topConversations[0];

  const goPrev = () => {
    if (currentIdx > 0) onSelect(STORY_ORDER[currentIdx - 1]);
  };

  const goNext = () => {
    if (currentIdx < STORY_ORDER.length - 1) {
      onSelect(STORY_ORDER[currentIdx + 1]);
    } else {
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex h-dvh w-screen items-center justify-center overflow-hidden bg-black p-0 sm:p-4"
      onClick={onClose}
    >
      {/* Desktop Prev Arrow */}
      <div className="hidden sm:flex mr-4 h-10 w-10 shrink-0 items-center justify-center">
        {currentIdx > 0 && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              goPrev();
            }}
            aria-label="Previous story"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 transition-colors cursor-pointer"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Fullscreen Story Frame */}
      <div
        onClick={(e) => e.stopPropagation()}
        className={`relative flex h-full w-full sm:h-[92dvh] sm:w-auto sm:aspect-9/16 max-w-full flex-col justify-between overflow-hidden rounded-none sm:rounded-3xl bg-linear-to-br ${meta.gradient} p-5 sm:p-6 text-white shadow-2xl select-none`}
      >
        {/* Top Progress Bars + Header */}
        <div className="relative z-20 space-y-3">
          <div className="flex items-center gap-1.5">
            {STORY_ORDER.map((id, idx) => (
              <button
                key={id}
                type="button"
                aria-label={`View ${STORY_META[id].title}`}
                onClick={() => onSelect(id)}
                className="h-1 flex-1 overflow-hidden rounded-full bg-white/30 cursor-pointer"
              >
                <div
                  className={`h-full rounded-full bg-white transition-all ${
                    idx <= currentIdx ? "w-full" : "w-0"
                  }`}
                />
              </button>
            ))}
          </div>

          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/20 backdrop-blur-xs">
                <Icon className="h-4 w-4 text-white" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-xs font-bold leading-tight">
                  {meta.title}
                </p>
                <p className="truncate text-[11px] text-white/75">
                  @{data.username} &bull; {yearLabel}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close story"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-black/25 text-white hover:bg-black/40 transition-colors cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Left / Right Tap Zones for Natural Instagram Story Navigation */}
        <button
          type="button"
          aria-label="Previous story"
          onClick={goPrev}
          className="absolute inset-y-16 left-0 z-10 w-1/3 cursor-pointer"
        />
        <button
          type="button"
          aria-label="Next story"
          onClick={goNext}
          className="absolute inset-y-16 right-0 z-10 w-2/3 cursor-pointer"
        />

        {/* Story Body Content */}
        <div className="relative z-0 my-auto space-y-4 py-4">
          {activeId === "year" && (
            <>
              <p className="text-xs font-bold uppercase tracking-widest text-white/75">
                Wrapped {yearLabel}
              </p>
              <h2 className="text-3xl font-black leading-tight">
                {formatCompactCount(
                  data.likesCount +
                    data.savedCount +
                    data.commentsCount +
                    data.messagesCount
                )}{" "}
                Total Actions
              </h2>
              <p className="text-sm text-white/85 leading-relaxed">
                {data.persona.title}: {data.persona.description}
              </p>
              <div className="grid grid-cols-2 gap-2.5 pt-2">
                <div className="rounded-2xl bg-white/12 p-3 backdrop-blur-xs">
                  <p className="text-lg font-extrabold">{formatCount(data.likesCount)}</p>
                  <p className="text-[11px] uppercase tracking-wide text-white/75">Likes</p>
                </div>
                <div className="rounded-2xl bg-white/12 p-3 backdrop-blur-xs">
                  <p className="text-lg font-extrabold">{formatCount(data.messagesCount)}</p>
                  <p className="text-[11px] uppercase tracking-wide text-white/75">Messages</p>
                </div>
              </div>
            </>
          )}

          {activeId === "creators" && (
            <>
              <p className="text-xs font-bold uppercase tracking-widest text-white/75">
                Top Liked Creators
              </p>
              {topCreator && (
                <div className="rounded-2xl border border-white/25 bg-white/15 p-3.5 backdrop-blur-xs">
                  <p className="text-[11px] font-bold uppercase text-white/75">#1 Favorite</p>
                  <p className="truncate text-xl font-black">{topCreator.label}</p>
                  <p className="text-xs font-semibold text-white/85">
                    {formatCount(topCreator.count)} likes
                  </p>
                </div>
              )}
              <ul className="space-y-2 rounded-2xl bg-black/20 p-3.5">
                {data.topLikedCreators.slice(1, 5).map((c, idx) => (
                  <li
                    key={c.label}
                    className="flex items-center justify-between text-xs font-semibold"
                  >
                    <span className="truncate">
                      <span className="mr-2 text-white/60">{idx + 2}.</span>
                      {c.label}
                    </span>
                    <span className="shrink-0 tabular-nums text-white/85">
                      {formatCount(c.count)}
                    </span>
                  </li>
                ))}
              </ul>
            </>
          )}

          {activeId === "interests" && (
            <>
              <p className="text-xs font-bold uppercase tracking-widest text-white/75">
                Your IG Character
              </p>
              <h2 className="text-3xl font-black leading-tight">
                {data.persona.title}
              </h2>
              <p className="text-sm text-white/85 leading-relaxed">
                {data.persona.description}
              </p>
              {data.topSearches.length > 0 && (
                <div className="space-y-1.5 rounded-2xl bg-white/12 p-3.5">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-white/75">
                    Top Searches
                  </p>
                  {data.topSearches.slice(0, 3).map((s, idx) => (
                    <p key={s.label} className="truncate text-xs font-semibold">
                      {idx + 1}. {s.label}
                    </p>
                  ))}
                </div>
              )}
            </>
          )}

          {activeId === "best" && (
            <>
              <p className="text-xs font-bold uppercase tracking-widest text-white/75">
                Top Conversations
              </p>
              {topConvo ? (
                <div className="rounded-2xl border border-white/25 bg-white/15 p-3.5 backdrop-blur-xs">
                  <p className="text-[11px] font-bold uppercase text-white/75">#1 Bestie</p>
                  <p className="truncate text-xl font-black">
                    {data.mostMessagedDetail?.name ?? topConvo.label}
                  </p>
                  <p className="text-xs font-semibold text-white/85">
                    {formatCount(data.mostMessagedDetail?.total ?? topConvo.count)} messages
                    {data.mostMessagedDetail && (
                      <span className="text-white/70">
                        {" "}
                        &bull; {formatCount(data.mostMessagedDetail.sent)} sent /{" "}
                        {formatCount(data.mostMessagedDetail.received)} received
                      </span>
                    )}
                  </p>
                </div>
              ) : (
                <div className="rounded-2xl border border-white/25 bg-white/15 p-4 text-center backdrop-blur-xs">
                  <p className="text-2xl font-black">{formatCount(data.messagesCount)}</p>
                  <p className="text-xs font-semibold text-white/80">Total messages</p>
                </div>
              )}
              {data.topConversations.length > 1 && (
                <ul className="space-y-2 rounded-2xl bg-black/20 p-3.5">
                  {data.topConversations.slice(1, 5).map((c, idx) => (
                    <li
                      key={c.label}
                      className="flex items-center justify-between text-xs font-semibold"
                    >
                      <span className="truncate">
                        <span className="mr-2 text-white/60">{idx + 2}.</span>
                        {c.label}
                      </span>
                      <span className="shrink-0 tabular-nums text-white/85">
                        {formatCount(c.count)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}

          {activeId === "emojis" && (
            <>
              <p className="text-xs font-bold uppercase tracking-widest text-white/75">
                Emoji Reactions (DMs)
              </p>
              {data.topMessageReactions && data.topMessageReactions.length > 0 ? (
                <>
                  <div className="rounded-2xl border border-white/25 bg-white/15 p-4 text-center backdrop-blur-xs">
                    <p className="text-[11px] font-bold uppercase text-white/75">
                      #1 Signature Emoji
                    </p>
                    <p className="py-1 text-4xl leading-none">
                      {data.topMessageReactions[0].emoji}
                    </p>
                    <p className="text-xs font-semibold text-white/85">
                      {formatCount(data.topMessageReactions[0].count)} reactions
                    </p>
                  </div>
                  {data.topMessageReactions.length > 1 && (
                    <ul className="space-y-2 rounded-2xl bg-black/20 p-3.5">
                      {data.topMessageReactions.slice(1, 5).map((r, idx) => (
                        <li
                          key={r.emoji}
                          className="flex items-center justify-between text-xs font-semibold"
                        >
                          <span>
                            <span className="mr-2 text-white/60">{idx + 2}.</span>
                            <span className="text-base align-middle">{r.emoji}</span>
                          </span>
                          <span className="shrink-0 tabular-nums text-white/85">
                            {formatCount(r.count)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </>
              ) : (
                <div className="rounded-2xl border border-white/25 bg-white/15 p-4 text-center backdrop-blur-xs">
                  <p className="text-2xl font-black">
                    {formatCount(data.totalMessageReactions ?? data.storyInteractionsCount)}
                  </p>
                  <p className="text-xs font-semibold text-white/80">Total reactions</p>
                </div>
              )}
            </>
          )}

          {activeId === "summary" && (
            <>
              <p className="text-xs font-bold uppercase tracking-widest text-white/75">
                Export Summary
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-2xl bg-white/12 p-3">
                  <p className="text-lg font-extrabold">{formatCount(data.followersCount)}</p>
                  <p className="text-[11px] uppercase text-white/75">Followers</p>
                </div>
                <div className="rounded-2xl bg-white/12 p-3">
                  <p className="text-lg font-extrabold">{formatCount(data.mutualsCount)}</p>
                  <p className="text-[11px] uppercase text-white/75">Mutuals</p>
                </div>
                <div className="rounded-2xl bg-white/12 p-3">
                  <p className="text-lg font-extrabold">{formatCount(data.savedCount)}</p>
                  <p className="text-[11px] uppercase text-white/75">Saved</p>
                </div>
                <div className="rounded-2xl bg-white/12 p-3">
                  <p className="text-lg font-extrabold">{formatCount(data.searchesCount)}</p>
                  <p className="text-[11px] uppercase text-white/75">Searches</p>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Bottom CTA */}
        <div className="relative z-20 pt-2">
          {(() => {
            const base = isDemo ? "/demo-report" : "/my-wrap";
            const ctaHref =
              activeId === "year"
                ? base
                : activeId === "creators"
                  ? `${base}/details/poster?board=liked`
                  : activeId === "interests"
                    ? `${base}/details/poster?board=searches`
                    : activeId === "best"
                      ? `${base}/details/poster?board=dms`
                      : activeId === "emojis"
                        ? `${base}/details/poster?board=reactions`
                        : `${base}/summary`;

            return (
              <Link
                href={ctaHref}
                onClick={onClose}
                className="flex w-full h-10 items-center justify-center gap-2 rounded-xl bg-white text-black text-xs font-bold shadow-md hover:bg-white/90 transition-colors"
              >
                <span>{meta.ctaLabel}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            );
          })()}
        </div>
      </div>

      {/* Desktop Next Arrow */}
      <div className="hidden sm:flex ml-4 h-10 w-10 shrink-0 items-center justify-center">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            goNext();
          }}
          aria-label="Next story"
          className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 transition-colors cursor-pointer"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
}
