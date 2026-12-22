"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  BadgeCheck,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Heart,
  MessageCircle,
  Pencil,
  Send,
  Smile,
  User,
  X,
} from "lucide-react";
import { Card, RankedBarList } from "@/components";
import { formatCount } from "@/lib/formatters";
import type { WrappedReportData } from "@/types";

const AVATAR_GRADIENTS = [
  "from-[#833ab4] to-[#e1306c]",
  "from-[#0095f6] to-[#06b6d4]",
  "from-[#f77737] to-[#e1306c]",
  "from-[#10b981] to-[#0d9488]",
  "from-[#6366f1] to-[#a855f7]",
  "from-[#ec4899] to-[#f43f5e]",
  "from-[#0284c7] to-[#4f46e5]",
  "from-[#f59e0b] to-[#ef4444]",
];

function getAvatarGradient(username: string): string {
  let hash = 0;
  for (let i = 0; i < username.length; i += 1) {
    hash = (hash * 31 + username.charCodeAt(i)) >>> 0;
  }
  return AVATAR_GRADIENTS[hash % AVATAR_GRADIENTS.length];
}

function getInitials(username: string): string {
  const clean = username.replace(/^[_.\s]+/, "");
  return (clean.slice(0, 2) || username.slice(0, 2)).toUpperCase();
}

export function ActivitySection({
  data,
  basePath = "/report",
}: {
  data: WrappedReportData;
  basePath?: string;
}) {
  const [index, setIndex] = useState(0);
  const [liked, setLiked] = useState(false);
  const [saved, setSaved] = useState(false);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [draftComment, setDraftComment] = useState("");
  const [customComments, setCustomComments] = useState<
    Array<{ target: string; text?: string; date?: string }>
  >([]);
  const [userAvatarUrl, setUserAvatarUrl] = useState<string | null>(
    data.avatarUrl ?? null
  );

  useEffect(() => {
    if (data.avatarUrl) {
      setUserAvatarUrl(data.avatarUrl);
      return;
    }
    const cleanUser = data.username.replace(/^@/, "").trim();
    if (!cleanUser || cleanUser === "your_account" || cleanUser === "alex_creates") {
      return;
    }
    let cancelled = false;
    fetch(`/api/profile?username=${encodeURIComponent(cleanUser)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((profile: { avatarUrl?: string } | null) => {
        if (!cancelled && profile?.avatarUrl) {
          setUserAvatarUrl(profile.avatarUrl);
        }
      })
      .catch(() => {
        // Fallback to distinct owner monogram badge
      });
    const modalComments = [...customComments, ...(data.recentComments ?? [])];

  const handleAddComment = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draftComment.trim();
    if (!trimmed) return;
    setCustomComments((prev) => [
      { target: data.username, text: trimmed, date: "Just now" },
      ...prev,
    ]);
    setDraftComment("");
  };

  return () => {
      cancelled = true;
    };
  }, [data.username]);

  const storyItems = data.storyBreakdown
    ? [
        { label: "Story Likes", count: data.storyBreakdown.likes },
        { label: "Polls", count: data.storyBreakdown.polls },
        { label: "Emoji Sliders", count: data.storyBreakdown.sliders },
        { label: "Questions", count: data.storyBreakdown.questions },
        { label: "Story Reactions", count: data.storyBreakdown.reactions },
        { label: "Other Interactions", count: data.storyBreakdown.other },
      ]
        .filter((s) => s.count > 0)
        .sort((a, b) => b.count - a.count)
    : [];

  const hasDmDeepDive =
    Boolean(data.mostMessagedDetail) || (data.topMessageReactions?.length ?? 0) > 0;

  const boards: Array<{
    key: string;
    title: string;
    items: Array<{ label: string; count: number; meta?: string }>;
    unit: string;
    totalStat: number;
    caption: string;
    kind: "ranked" | "dm" | "stories";
  }> = [
    {
      key: "liked",
      title: "Liked Creators",
      items: data.topLikedCreators,
      unit: "likes",
      totalStat: data.likesCount,
      caption: data.topLikedCreators[0]
        ? `Liked Creators: #1 is ${data.topLikedCreators[0].label} with ${formatCount(
            data.topLikedCreators[0].count
          )} likes.`
        : "Liked Creators.",
      kind: "ranked" as const,
    },
    {
      key: "dms",
      title: "DM Chats",
      items: data.topConversations,
      unit: "msgs",
      totalStat: data.messagesCount,
      caption: data.topConversations[0]
        ? `DM Chats: #1 is ${data.topConversations[0].label} with ${formatCount(
            data.topConversations[0].count
          )} msgs.`
        : "DM Chats.",
      kind: "ranked" as const,
    },
    {
      key: "commented",
      title: "Commented Creators",
      items: data.topCommentedCreators,
      unit: "comments",
      totalStat: data.commentsCount,
      caption: data.topCommentedCreators[0]
        ? `Commented Creators: #1 is ${data.topCommentedCreators[0].label} with ${formatCount(
            data.topCommentedCreators[0].count
          )} comments.`
        : "Commented Creators.",
      kind: "ranked" as const,
    },
    {
      key: "saved",
      title: "Saved Creators",
      items: data.topSavedCreators,
      unit: "saves",
      totalStat: data.savedCount,
      caption: data.topSavedCreators[0]
        ? `Saved Creators: #1 is ${data.topSavedCreators[0].label} with ${formatCount(
            data.topSavedCreators[0].count
          )} saves.`
        : "Saved Creators.",
      kind: "ranked" as const,
    },
    {
      key: "searches",
      title: "Searches",
      items: data.topSearches,
      unit: "searches",
      totalStat: data.searchesCount,
      caption: data.topSearches[0]
        ? `Searches: #1 is ${data.topSearches[0].label} with ${formatCount(
            data.topSearches[0].count
          )} searches.`
        : "Searches.",
      kind: "ranked" as const,
    },
    ...(hasDmDeepDive
      ? [
          {
            key: "reactions",
            title: "DM Deep Dive",
            items: (data.topMessageReactions ?? []).map((r) => ({
              label: r.emoji,
              count: r.count,
            })),
            unit: "reactions",
            totalStat: data.messagesCount,
            caption: data.mostMessagedDetail
              ? `Most messaged: ${data.mostMessagedDetail.name} (${formatCount(
                  data.mostMessagedDetail.total
                )} messages).`
              : "Your top DM reactions.",
            kind: "dm" as const,
          },
        ]
      : []),
    ...(storyItems.length > 0
      ? [
          {
            key: "stories",
            title: "Story Interactions Breakdown",
            items: storyItems,
            unit: "taps",
            totalStat: data.storyInteractionsCount,
            caption: `${formatCount(
              data.storyInteractionsCount
            )} total story interactions across polls, likes and sliders.`,
            kind: "stories" as const,
          },
        ]
      : []),
  ].filter((b) => b.items.length > 0 || b.kind === "dm");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const boardParam = params.get("board");
    if (!boardParam) return;
    const matchedIdx = boards.findIndex((b) => b.key === boardParam);
    if (matchedIdx >= 0) {
      setIndex(matchedIdx);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [boards.length]);

  if (boards.length === 0) return null;

  const rankedBoards = boards.filter((b) => b.kind === "ranked");
  const uniformLimit =
    rankedBoards.length > 0
      ? Math.max(1, Math.min(4, ...rankedBoards.map((b) => b.items.length)))
      : 4;

  const safeIndex = Math.min(index, boards.length - 1);
  const current = boards[safeIndex];
  const initial =
    data.username.replace(/^@/, "").slice(0, 1).toUpperCase() || "I";
  const editLimit = current.kind === "ranked" ? uniformLimit : Math.max(4, current.items.length);

  const ownerAvatar = (sizeClass: string, iconClass: string) => (
    <div
      className={`${sizeClass} shrink-0 rounded-full bg-linear-to-tr from-[#f09433] via-[#dc2743] to-[#bc1888] p-0.5`}
    >
      <div className="h-full w-full rounded-full bg-white dark:bg-[#000000] p-0.5">
        {userAvatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={userAvatarUrl}
            alt={data.username}
            onError={() => setUserAvatarUrl(null)}
            className="h-full w-full rounded-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center rounded-full bg-linear-to-br from-[#262626] to-[#525252] dark:from-[#363636] dark:to-[#171717] text-white">
            <User className={iconClass} />
          </div>
        )}
      </div>
    </div>
  );

  const modalComments = [...customComments, ...(data.recentComments ?? [])];

  const handleAddComment = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draftComment.trim();
    if (!trimmed) return;
    setCustomComments((prev) => [
      { target: data.username, text: trimmed, date: "Just now" },
      ...prev,
    ]);
    setDraftComment("");
  };

  return (
    <div id="top-rankings" className="space-y-3 scroll-mt-6">
      <h2 className="text-sm font-bold text-[#262626] dark:text-[#f5f5f5]">
        Top Rankings
      </h2>

      <Card className="p-0! overflow-hidden">
        {/* Instagram Post Header */}
        <div className="flex items-center justify-between gap-2 px-4 py-3">
          <div className="flex items-center gap-2.5 min-w-0">
            {ownerAvatar("h-8 w-8", "h-3.5 w-3.5")}
            <div className="flex items-center gap-1.5 min-w-0 text-xs">
              <span className="truncate font-bold text-[#262626] dark:text-[#f5f5f5]">
                {data.username}
              </span>
              <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-[#0095f6]" />
              <span className="text-[#737373] dark:text-[#a8a8a8]">
                &bull; {data.latestYear ?? 2026}
              </span>
            </div>
          </div>

          <Link
            href={`${basePath}/details/poster?board=${current.key}&limit=${editLimit}&from=top-rankings`}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#efefef] dark:bg-[#262626] px-3 py-1.5 text-xs font-semibold text-[#262626] dark:text-[#f5f5f5] hover:bg-[#e2e2e2] dark:hover:bg-[#363636] transition-colors"
          >
            <Pencil className="h-3.5 w-3.5" />
            Edit
          </Link>
        </div>

        {/* Carousel Media Container */}
        <div className="relative px-3 sm:px-4">
          {current.kind === "ranked" && (
            <RankedBarList
              key={current.title}
              title={current.title}
              items={current.items}
              emptyText=""
              unit={current.unit}
              limit={uniformLimit}
            />
          )}

          {current.kind === "dm" && (
            <div className="relative overflow-hidden rounded-xl bg-linear-to-br from-[#1a0b2e] via-[#be185d] to-[#f97316] p-5 sm:p-6 text-white min-h-96 flex flex-col justify-between gap-3">
              <div className="pointer-events-none absolute -top-12 -right-10 h-36 w-36 rounded-full border border-white/20 bg-white/10 shadow-[inset_0_2px_12px_rgba(255,255,255,0.25)]" />
              <div className="pointer-events-none absolute -bottom-14 -left-10 h-32 w-32 rounded-full border border-white/20 bg-white/10 blur-xs" />

              <div className="relative z-10 flex items-center justify-between gap-2">
                <h3 className="text-lg sm:text-xl font-black tracking-tight text-white">
                  DM Deep Dive
                </h3>
                {data.mostMessagedDetail && (
                  <span className="rounded-md border border-white/20 bg-white/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white/90">
                    {formatCount(data.mostMessagedDetail.total)} msgs
                  </span>
                )}
              </div>

              <div className="relative z-10 my-auto space-y-4 py-2">
                {data.mostMessagedDetail && (
                  <div className="rounded-2xl border border-white/25 bg-white/12 px-4 py-3 space-y-2">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-white/75">
                        Most Messaged
                      </span>
                      <span className="text-sm font-black text-white">
                        {data.mostMessagedDetail.name}
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/15 flex">
                      <div
                        className="h-full bg-white"
                        style={{
                          width: `${Math.round(
                            (data.mostMessagedDetail.sent /
                              Math.max(1, data.mostMessagedDetail.total)) *
                              100
                          )}%`,
                        }}
                      />
                      <div
                        className="h-full bg-white/40"
                        style={{
                          width: `${Math.round(
                            (data.mostMessagedDetail.received /
                              Math.max(1, data.mostMessagedDetail.total)) *
                              100
                          )}%`,
                        }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-white/85 tabular-nums">
                      <span>{formatCount(data.mostMessagedDetail.sent)} sent</span>
                      <span>
                        {formatCount(data.mostMessagedDetail.received)} received
                      </span>
                    </div>
                  </div>
                )}

                {data.topMessageReactions &&
                  data.topMessageReactions.length > 0 && (
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-white/75">
                        <span>Top Message Reactions</span>
                        {data.totalMessageReactions && (
                          <span className="tabular-nums">
                            {formatCount(data.totalMessageReactions)} total
                          </span>
                        )}
                      </div>
                      <div className="grid grid-cols-5 gap-2">
                        {data.topMessageReactions.map((r) => (
                          <div
                            key={r.emoji}
                            className="flex flex-col items-center justify-center rounded-xl border border-white/20 bg-white/10 py-2 px-1 text-center"
                          >
                            <span className="text-base leading-none">{r.emoji}</span>
                            <span className="mt-1 text-[11px] font-bold text-white tabular-nums">
                              {formatCount(r.count)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
              </div>
            </div>
          )}

          {current.kind === "stories" && (
            <RankedBarList
              key="stories"
              title="Story Interactions Breakdown"
              items={storyItems}
              emptyText=""
              unit="taps"
              limit={uniformLimit}
            />
          )}

          {boards.length > 1 && safeIndex > 0 && (
            <button
              type="button"
              aria-label="Previous ranking"
              onClick={() => setIndex((i) => Math.max(0, i - 1))}
              className="absolute left-5 sm:left-6 top-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-full bg-white/90 dark:bg-[#262626]/90 text-[#262626] dark:text-[#f5f5f5] shadow-md hover:bg-white dark:hover:bg-[#363636] cursor-pointer transition-colors"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
          )}

          {boards.length > 1 && safeIndex < boards.length - 1 && (
            <button
              type="button"
              aria-label="Next ranking"
              onClick={() => setIndex((i) => Math.min(boards.length - 1, i + 1))}
              className="absolute right-5 sm:right-6 top-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-full bg-white/90 dark:bg-[#262626]/90 text-[#262626] dark:text-[#f5f5f5] shadow-md hover:bg-white dark:hover:bg-[#363636] cursor-pointer transition-colors"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Carousel Dots */}
        {boards.length > 1 && (
          <div className="flex items-center justify-center gap-1.5 pt-3">
            {boards.map((b, idx) => (
              <button
                key={b.key}
                type="button"
                aria-label={b.title}
                onClick={() => setIndex(idx)}
                className={`h-1.5 w-1.5 rounded-full transition-all cursor-pointer ${
                  idx === safeIndex
                    ? "bg-[#0095f6]"
                    : "bg-[#dbdbdb] dark:bg-[#525252]"
                }`}
              />
            ))}
          </div>
        )}

        {/* Instagram Post Action Bar */}
        <div className="flex items-center justify-between px-4 pt-2.5 pb-1.5 text-[#262626] dark:text-[#f5f5f5]">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setLiked((v) => !v)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
            >
              <Heart
                className={`h-5 w-5 transition-colors ${
                  liked ? "fill-[#ed4956] text-[#ed4956]" : ""
                }`}
              />
              <span className="tabular-nums">
                {formatCount(current.totalStat + (liked ? 1 : 0))}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setCommentsOpen(true)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold hover:text-[#0095f6] transition-colors cursor-pointer"
            >
              <MessageCircle className="h-5 w-5" />
              <span className="tabular-nums">{formatCount(data.commentsCount)}</span>
            </button>
            <Link
              href={`/report/poster?board=${current.key}&limit=${editLimit}&from=top-rankings`}
              className="inline-flex items-center gap-1.5 text-xs font-semibold hover:text-[#0095f6] transition-colors"
            >
              <Send className="h-5 w-5" />
            </Link>
          </div>
          <button
            type="button"
            onClick={() => setSaved((v) => !v)}
            aria-label="Save post"
            className="cursor-pointer"
          >
            <Bookmark className={`h-5 w-5 ${saved ? "fill-current" : ""}`} />
          </button>
        </div>

        {/* Instagram Caption */}
        <p className="px-4 pb-4 text-sm leading-relaxed text-[#262626] dark:text-[#f5f5f5]">
          <span className="font-bold mr-1.5">{data.username}</span>
          <span className="text-[#525252] dark:text-[#d4d4d4]">
            {current.caption}
          </span>
        </p>
      </Card>

      {/* Instagram Post Comments Modal */}
      {commentsOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          onClick={() => setCommentsOpen(false)}
        >
          <button
            type="button"
            aria-label="Close modal"
            onClick={() => setCommentsOpen(false)}
            className="fixed right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>

          <div
            className="grid w-full max-w-5xl max-h-[90vh] grid-cols-1 overflow-hidden rounded-2xl bg-white dark:bg-[#000000] border border-[#dbdbdb] dark:border-[#262626] md:grid-cols-12"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Left: Active Carousel Slide */}
            <div className="relative flex items-center justify-center bg-[#fafafa] dark:bg-[#0a0a0a] p-4 md:col-span-7">
              <div className="w-full">
                {current.kind === "ranked" && (
                  <RankedBarList
                    key={`modal-${current.title}`}
                    title={current.title}
                    items={current.items}
                    emptyText=""
                    unit={current.unit}
                    limit={uniformLimit}
                  />
                )}
                {current.kind === "dm" && (
                  <div className="relative overflow-hidden rounded-xl bg-linear-to-br from-[#1a0b2e] via-[#be185d] to-[#f97316] p-5 text-white min-h-96 flex flex-col justify-between gap-3">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-lg font-black tracking-tight text-white">
                        DM Deep Dive
                      </h3>
                      {data.mostMessagedDetail && (
                        <span className="rounded-md border border-white/20 bg-white/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white/90">
                          {formatCount(data.mostMessagedDetail.total)} msgs
                        </span>
                      )}
                    </div>
                    <div className="my-auto space-y-4 py-2">
                      {data.mostMessagedDetail && (
                        <div className="rounded-2xl border border-white/25 bg-white/12 px-4 py-3 space-y-2">
                          <div className="flex items-baseline justify-between gap-2">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-white/75">
                              Most Messaged
                            </span>
                            <span className="text-sm font-black text-white">
                              {data.mostMessagedDetail.name}
                            </span>
                          </div>
                          <div className="flex items-center justify-between text-[11px] text-white/85 tabular-nums">
                            <span>{formatCount(data.mostMessagedDetail.sent)} sent</span>
                            <span>
                              {formatCount(data.mostMessagedDetail.received)} received
                            </span>
                          </div>
                        </div>
                      )}
                      {data.topMessageReactions &&
                        data.topMessageReactions.length > 0 && (
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-white/75">
                              <span>Top Message Reactions</span>
                              {data.totalMessageReactions && (
                                <span className="tabular-nums">
                                  {formatCount(data.totalMessageReactions)} total
                                </span>
                              )}
                            </div>
                            <div className="grid grid-cols-5 gap-2">
                              {data.topMessageReactions.map((r) => (
                                <div
                                  key={r.emoji}
                                  className="flex flex-col items-center justify-center rounded-xl border border-white/20 bg-white/10 py-2 px-1 text-center"
                                >
                                  <span className="text-base leading-none">{r.emoji}</span>
                                  <span className="mt-1 text-[11px] font-bold text-white tabular-nums">
                                    {formatCount(r.count)}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                    </div>
                  </div>
                )}
                {current.kind === "stories" && (
                  <RankedBarList
                    key="modal-stories"
                    title="Story Interactions Breakdown"
                    items={storyItems}
                    emptyText=""
                    unit="taps"
                    limit={uniformLimit}
                  />
                )}
              </div>

              {boards.length > 1 && safeIndex > 0 && (
                <button
                  type="button"
                  aria-label="Previous slide"
                  onClick={() => setIndex((i) => Math.max(0, i - 1))}
                  className="absolute left-6 top-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-[#262626] shadow-md cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
              )}
              {boards.length > 1 && safeIndex < boards.length - 1 && (
                <button
                  type="button"
                  aria-label="Next slide"
                  onClick={() => setIndex((i) => Math.min(boards.length - 1, i + 1))}
                  className="absolute right-6 top-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-[#262626] shadow-md cursor-pointer"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              )}
            </div>

            {/* Right: Header + Caption + Recent Comments + Actions */}
            <div className="flex flex-col justify-between md:col-span-5 border-t md:border-t-0 md:border-l border-[#efefef] dark:border-[#262626] max-h-[85vh]">
              <div className="flex items-center justify-between gap-2 border-b border-[#efefef] dark:border-[#262626] px-4 py-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  {ownerAvatar("h-8 w-8", "h-3.5 w-3.5")}
                  <div className="flex items-center gap-1 min-w-0 text-xs">
                    <span className="truncate font-bold text-[#262626] dark:text-[#f5f5f5]">
                      {data.username}
                    </span>
                    <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-[#0095f6]" />
                  </div>
                </div>
                <Link
                  href={`/report/poster?board=${current.key}&limit=${editLimit}&from=top-rankings`}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#0095f6] hover:underline"
                >
                  <Pencil className="h-3 w-3" />
                  Edit
                </Link>
              </div>

              <div className="flex-1 overflow-y-auto px-4 py-3 space-y-4">
                {/* Post Caption */}
                <div className="flex items-start gap-2.5 text-xs">
                  {ownerAvatar("h-7 w-7", "h-3 w-3")}
                  <p className="text-[#262626] dark:text-[#f5f5f5] leading-relaxed">
                    <span className="font-bold mr-1.5">{data.username}</span>
                    {current.caption}
                  </p>
                </div>

                {/* Comments List */}
                {modalComments.length > 0 ? (
                  <div className="space-y-3 pt-1">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#737373] dark:text-[#a8a8a8]">
                      All Comments ({formatCount(modalComments.length)})
                    </p>
                    {modalComments.map((c, idx) => (
                      <div
                        key={`${c.target}-${idx}`}
                        className="flex items-start justify-between gap-3 py-1.5 text-xs"
                      >
                        <div className="flex items-start gap-2.5 min-w-0">
                          <div
                            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-linear-to-br ${getAvatarGradient(
                              c.target
                            )} text-[10px] font-bold text-white shadow-xs`}
                          >
                            {getInitials(c.target)}
                          </div>
                          <div className="min-w-0 space-y-0.5">
                            <a
                              href={`https://www.instagram.com/${c.target}/`}
                              target="_blank"
                              rel="noreferrer"
                              className="block truncate font-bold text-[#262626] dark:text-[#f5f5f5] hover:text-[#0095f6]"
                            >
                              @{c.target}
                            </a>
                            {c.text ? (
                              <p className="text-[#262626] dark:text-[#e5e5e5] wrap-break-word">
                                {c.text}
                              </p>
                            ) : (
                              <p className="text-[11px] text-[#737373] dark:text-[#a8a8a8]">
                                Commented with a{" "}
                                <span className="font-bold text-[#e1306c]">GIF</span>
                              </p>
                            )}
                          </div>
                        </div>
                        {c.date && (
                          <span className="shrink-0 text-[11px] text-[#737373] dark:text-[#a8a8a8] pt-0.5">
                            {c.date}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-[#737373] dark:text-[#a8a8a8]">
                    No recent comments found in export.
                  </p>
                )}
              </div>

              <div className="border-t border-[#efefef] dark:border-[#262626]">
                <div className="px-4 py-3 space-y-1.5">
                  <div className="flex items-center justify-between text-[#262626] dark:text-[#f5f5f5]">
                    <div className="flex items-center gap-4">
                      <button
                        type="button"
                        onClick={() => setLiked((v) => !v)}
                        className="cursor-pointer"
                      >
                        <Heart
                          className={`h-5 w-5 ${
                            liked ? "fill-[#ed4956] text-[#ed4956]" : ""
                          }`}
                        />
                      </button>
                      <MessageCircle className="h-5 w-5" />
                      <Link
                        href={`/report/poster?board=${current.key}&limit=${editLimit}&from=top-rankings`}
                      >
                        <Send className="h-5 w-5" />
                      </Link>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSaved((v) => !v)}
                      className="cursor-pointer"
                    >
                      <Bookmark className={`h-5 w-5 ${saved ? "fill-current" : ""}`} />
                    </button>
                  </div>
                  <p className="text-xs font-bold text-[#262626] dark:text-[#f5f5f5] tabular-nums">
                    {formatCount(current.totalStat + (liked ? 1 : 0))} {current.unit}
                  </p>
                  <p className="text-[11px] text-[#737373] dark:text-[#a8a8a8]">
                    {data.latestYear ?? 2026}
                  </p>
                </div>

                <form
                  onSubmit={handleAddComment}
                  className="flex items-center gap-2.5 border-t border-[#efefef] dark:border-[#262626] px-4 py-2.5"
                >
                  <Smile className="h-5 w-5 shrink-0 text-[#737373] dark:text-[#a8a8a8]" />
                  <input
                    type="text"
                    value={draftComment}
                    onChange={(e) => setDraftComment(e.target.value)}
                    placeholder="Add a comment..."
                    className="flex-1 bg-transparent text-xs text-[#262626] dark:text-[#f5f5f5] placeholder:text-[#737373] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={!draftComment.trim()}
                    className="text-xs font-bold text-[#0095f6] hover:text-[#1877f2] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                  >
                    Post
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
