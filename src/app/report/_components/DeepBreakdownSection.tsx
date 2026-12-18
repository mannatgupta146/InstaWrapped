"use client";

import React, { useMemo, useState } from "react";
import { ArrowUpDown, ExternalLink, Search } from "lucide-react";
import { Card } from "@/components";
import { formatCount } from "@/lib/formatters";
import type { ConnectionDetail, WrappedReportData } from "@/types";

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
export function DeepBreakdownSection({ data }: { data: WrappedReportData }) {
  const [timelineIdx, setTimelineIdx] = useState(0);
  const [query, setQuery] = useState("");
  const [sortMode, setSortMode] = useState<
    "date-desc" | "date-asc" | "name-asc" | "name-desc"
  >("date-desc");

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

  const storyMax = Math.max(1, ...storyItems.map((s) => s.count));

  const notFollowingItems: ConnectionDetail[] =
    data.notFollowingBackDetails && data.notFollowingBackDetails.length > 0
      ? data.notFollowingBackDetails
      : data.notFollowingBack.map((username) => ({ username }));

  const timelineTabs: Array<{
    key: string;
    title: string;
    items: ConnectionDetail[];
  }> = [
    {
      key: "newest-followers",
      title: "Newest Followers",
      items: data.newestFollowers ?? [],
    },
    {
      key: "oldest-followers",
      title: "Oldest Followers",
      items: data.oldestFollowers ?? [],
    },
    {
      key: "newest-following",
      title: "Following",
      items: data.newestFollowingList ?? [],
    },
    {
      key: "not-following-back",
      title: "Not Following Back",
      items: notFollowingItems,
    },
  ].filter((t) => t.items.length > 0);

  const safeTimelineIdx = Math.min(timelineIdx, Math.max(0, timelineTabs.length - 1));
  const currentTimeline = timelineTabs[safeTimelineIdx];

  const filteredItems = useMemo(() => {
    if (!currentTimeline) return [];
    const q = query.trim().toLowerCase().replace(/^@/, "");
    let list = q
      ? currentTimeline.items.filter((item) =>
          item.username.toLowerCase().includes(q)
        )
      : [...currentTimeline.items];

    if (sortMode === "name-asc") {
      list = [...list].sort((a, b) => a.username.localeCompare(b.username));
    } else if (sortMode === "name-desc") {
      list = [...list].sort((a, b) => b.username.localeCompare(a.username));
    } else if (sortMode === "date-desc") {
      list = [...list].sort((a, b) => (b.ts ?? 0) - (a.ts ?? 0));
    } else if (sortMode === "date-asc") {
      list = [...list].sort((a, b) => (a.ts ?? 0) - (b.ts ?? 0));
    }
    return list;
  }, [currentTimeline, query, sortMode]);

  const followerSet = useMemo(
    () => new Set((data.newestFollowers ?? []).map((f) => f.username)),
    [data.newestFollowers]
  );
  const followingSet = useMemo(
    () => new Set((data.newestFollowingList ?? []).map((f) => f.username)),
    [data.newestFollowingList]
  );

  const getRelationLabel = (username: string) => {
    const isFollower = followerSet.has(username);
    const isFollowing = followingSet.has(username);
    if (isFollower && isFollowing) return "Mutual";
    if (isFollower) return "Follows you";
    if (isFollowing) return "Following";
    return "Account";
  };

  const visibleItems = filteredItems;

  const hasDmDeepDive =
    Boolean(data.mostMessagedDetail) || (data.topMessageReactions?.length ?? 0) > 0;
  const hasKeywords = (data.keywordSearches?.length ?? 0) > 0;
  const hasComments = (data.recentComments?.length ?? 0) > 0;

  if (
    !hasDmDeepDive &&
    storyItems.length === 0 &&
    timelineTabs.length === 0 &&
    !hasKeywords &&
    !hasComments
  ) {
    return null;
  }

  const toggleDateSort = () => {
    setSortMode((prev) => (prev === "date-desc" ? "date-asc" : "date-desc"));
  };

  const toggleNameSort = () => {
    setSortMode((prev) => (prev === "name-asc" ? "name-desc" : "name-asc"));
  };

  return (
    <div className="space-y-4">
      {(hasDmDeepDive || storyItems.length > 0) && (
        <div
          className={`grid grid-cols-1 gap-4 ${
            hasDmDeepDive && storyItems.length > 0 ? "md:grid-cols-2" : ""
          }`}
        >
          {hasDmDeepDive && (
            <Card className="flex flex-col justify-between space-y-5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-[#262626] dark:text-[#f5f5f5]">
                  DM Deep Dive
                </h3>
                {data.mostMessagedDetail && (
                  <span className="text-xs font-semibold text-[#737373] dark:text-[#a8a8a8] tabular-nums">
                    {formatCount(data.mostMessagedDetail.total)} msgs
                  </span>
                )}
              </div>

              {data.mostMessagedDetail && (
                <div className="space-y-2.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#737373] dark:text-[#a8a8a8]">
                      Most Messaged
                    </span>
                    <span className="text-sm font-bold text-[#262626] dark:text-[#f5f5f5]">
                      {data.mostMessagedDetail.name}
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[#efefef] dark:bg-[#262626] flex">
                    <div
                      className="h-full bg-[#0095f6]"
                      style={{
                        width: `${Math.round(
                          (data.mostMessagedDetail.sent /
                            Math.max(1, data.mostMessagedDetail.total)) *
                            100
                        )}%`,
                      }}
                    />
                    <div
                      className="h-full bg-[#e1306c]"
                      style={{
                        width: `${Math.round(
                          (data.mostMessagedDetail.received /
                            Math.max(1, data.mostMessagedDetail.total)) *
                            100
                        )}%`,
                      }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-[#737373] dark:text-[#a8a8a8] tabular-nums">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-[#0095f6]" />
                      {formatCount(data.mostMessagedDetail.sent)} sent
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-[#e1306c]" />
                      {formatCount(data.mostMessagedDetail.received)} received
                    </span>
                  </div>
                </div>
              )}

              {data.topMessageReactions && data.topMessageReactions.length > 0 && (
                <div className="border-t border-[#efefef] dark:border-[#262626] pt-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#737373] dark:text-[#a8a8a8]">
                      Top Message Reactions
                    </p>
                    {data.totalMessageReactions && (
                      <span className="text-xs font-semibold text-[#737373] dark:text-[#a8a8a8] tabular-nums">
                        {formatCount(data.totalMessageReactions)} total
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-5 gap-2">
                    {data.topMessageReactions.map((r) => (
                      <div
                        key={r.emoji}
                        className="flex flex-col items-center justify-center rounded-xl bg-[#fafafa] dark:bg-[#121212] py-2 px-1 text-center"
                      >
                        <span className="text-base leading-none">{r.emoji}</span>
                        <span className="mt-1.5 text-[11px] font-bold text-[#262626] dark:text-[#f5f5f5] tabular-nums">
                          {formatCount(r.count)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </Card>
          )}

          {storyItems.length > 0 && (
            <Card className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-[#262626] dark:text-[#f5f5f5]">
                  Story Interactions Breakdown
                </h3>
                <span className="text-xs font-semibold text-[#737373] dark:text-[#a8a8a8] tabular-nums">
                  {formatCount(data.storyInteractionsCount)} total
                </span>
              </div>
              <div className="space-y-3">
                {storyItems.map((item) => {
                  const pct = Math.round(
                    (item.count / Math.max(1, data.storyInteractionsCount)) * 100
                  );
                  return (
                    <div key={item.label} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-[#262626] dark:text-[#f5f5f5]">
                          {item.label}
                        </span>
                        <span className="font-bold text-[#737373] dark:text-[#a8a8a8] tabular-nums">
                          {formatCount(item.count)} ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-[#efefef] dark:bg-[#262626]">
                        <div
                          className="h-full rounded-full bg-linear-to-r from-[#833ab4] via-[#e1306c] to-[#f77737]"
                          style={{
                            width: `${Math.max(4, Math.round((item.count / storyMax) * 100))}%`,
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>
          )}
        </div>
      )}

      {currentTimeline && (
        <Card className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-[#262626] dark:text-[#f5f5f5]">
              {currentTimeline.title} ({formatCount(filteredItems.length)})
            </h3>
            {timelineTabs.length > 1 && (
              <div className="flex flex-wrap items-center gap-1.5">
                {timelineTabs.map((tab, idx) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setTimelineIdx(idx)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                      idx === safeTimelineIdx
                        ? "bg-[#0095f6] text-white"
                        : "bg-[#efefef] dark:bg-[#262626] text-[#262626] dark:text-[#f5f5f5] hover:bg-[#e2e2e2] dark:hover:bg-[#363636]"
                    }`}
                  >
                    {tab.title}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-48">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#737373] dark:text-[#a8a8a8]" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search @username..."
                className="w-full rounded-lg border border-[#dbdbdb] dark:border-[#363636] bg-[#fafafa] dark:bg-[#121212] py-1.5 pl-8 pr-3 text-xs text-[#262626] dark:text-[#f5f5f5] placeholder:text-[#737373] focus:border-[#0095f6] focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={toggleDateSort}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                sortMode.startsWith("date")
                  ? "bg-[#0095f6] text-white"
                  : "bg-[#efefef] dark:bg-[#262626] text-[#262626] dark:text-[#f5f5f5] hover:bg-[#e2e2e2] dark:hover:bg-[#363636]"
              }`}
            >
              <ArrowUpDown className="h-3.5 w-3.5" />
              {sortMode === "date-asc" ? "Date: Oldest" : "Date: Newest"}
            </button>
            <button
              type="button"
              onClick={toggleNameSort}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                sortMode.startsWith("name")
                  ? "bg-[#0095f6] text-white"
                  : "bg-[#efefef] dark:bg-[#262626] text-[#262626] dark:text-[#f5f5f5] hover:bg-[#e2e2e2] dark:hover:bg-[#363636]"
              }`}
            >
              <ArrowUpDown className="h-3.5 w-3.5" />
              {sortMode === "name-desc" ? "Name: Z to A" : "Name: A to Z"}
            </button>
          </div>

          {visibleItems.length > 0 ? (
            <ul className="max-h-104 overflow-y-auto divide-y divide-[#efefef] dark:divide-[#262626] pr-1">
              {visibleItems.map((item) => (
                <li key={item.username}>
                  <a
                    href={`https://www.instagram.com/${item.username}/`}
                    target="_blank"
                    rel="noreferrer"
                    className="group flex items-center justify-between gap-3 px-2 py-2.5 transition-colors hover:bg-[#fafafa] dark:hover:bg-[#1a1a1a]"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-linear-to-br ${getAvatarGradient(
                          item.username
                        )} text-xs font-bold text-white shadow-xs`}
                      >
                        {getInitials(item.username)}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-[#262626] dark:text-[#f5f5f5] group-hover:text-[#0095f6]">
                          @{item.username}
                        </p>
                        <p className="text-[11px] text-[#737373] dark:text-[#a8a8a8]">
                          {getRelationLabel(item.username)}
                        </p>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2 text-xs text-[#737373] dark:text-[#a8a8a8]">
                      {item.followedAt && <span>{item.followedAt}</span>}
                      <ExternalLink className="h-3.5 w-3.5 text-[#0095f6] opacity-0 transition-opacity group-hover:opacity-100" />
                    </div>
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <p className="py-4 text-center text-xs text-[#737373] dark:text-[#a8a8a8]">
              No matching accounts found.
            </p>
          )}
        </Card>
      )}

      {(hasKeywords || hasComments) && (
        <div
          className={`grid grid-cols-1 gap-4 ${
            hasKeywords && hasComments ? "md:grid-cols-2" : ""
          }`}
        >
          {hasKeywords && data.keywordSearches && (
            <Card className="space-y-3">
              <h3 className="text-sm font-bold text-[#262626] dark:text-[#f5f5f5]">
                Keywords You Searched
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {data.keywordSearches.map((kw) => (
                  <span
                    key={kw}
                    className="rounded-lg bg-[#efefef] dark:bg-[#262626] px-2.5 py-1 text-xs font-medium text-[#262626] dark:text-[#f5f5f5]"
                  >
                    {kw}
                  </span>
                ))}
              </div>
            </Card>
          )}

          {hasComments && data.recentComments && (
            <Card className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-[#262626] dark:text-[#f5f5f5]">
                  Recent Comments
                </h3>
                <span className="text-xs font-semibold text-[#737373] dark:text-[#a8a8a8]">
                  Latest {data.recentComments.length}
                </span>
              </div>
              <ul className="divide-y divide-[#efefef] dark:divide-[#262626]">
                {data.recentComments.map((c, idx) => (
                  <li
                    key={`${c.target}-${idx}`}
                    className="flex items-center justify-between gap-3 py-2.5 text-xs"
                  >
                    <div className="flex flex-wrap items-center gap-2 min-w-0">
                      <a
                        href={`https://www.instagram.com/${c.target}/`}
                        target="_blank"
                        rel="noreferrer"
                        className="font-semibold text-[#262626] dark:text-[#f5f5f5] hover:text-[#0095f6]"
                      >
                        @{c.target}
                      </a>
                      {c.text ? (
                        <span className="rounded-lg bg-[#fafafa] dark:bg-[#121212] border border-[#efefef] dark:border-[#262626] px-2.5 py-1 text-[#262626] dark:text-[#f5f5f5] wrap-break-word">
                          {c.text}
                        </span>
                      ) : (
                        <span className="rounded-md bg-[#efefef] dark:bg-[#262626] px-2 py-0.5 text-[11px] font-medium text-[#737373] dark:text-[#a8a8a8]">
                          GIF / Sticker
                        </span>
                      )}
                    </div>
                    {c.date && (
                      <span className="shrink-0 text-[11px] text-[#737373] dark:text-[#a8a8a8]">
                        {c.date}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
