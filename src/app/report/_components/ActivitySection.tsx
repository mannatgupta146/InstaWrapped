"use client";

import React, { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { RankedBarList } from "@/components";
import type { WrappedReportData } from "@/types";

export function ActivitySection({ data }: { data: WrappedReportData }) {
  const [index, setIndex] = useState(0);

  const boards = [
    {
      key: "liked",
      title: "Top Liked Creators",
      items: data.topLikedCreators,
      unit: "likes",
    },
    {
      key: "dms",
      title: "Top Conversations (DMs)",
      items: data.topConversations,
      unit: "msgs",
    },
    {
      key: "commented",
      title: "Top Commented Creators",
      items: data.topCommentedCreators,
      unit: "comments",
    },
    {
      key: "saved",
      title: "Top Saved Creators",
      items: data.topSavedCreators,
      unit: "saves",
    },
    {
      key: "searches",
      title: "Top Searches",
      items: data.topSearches,
      unit: "searches",
    },
  ].filter((b) => b.items.length > 0);

  if (boards.length === 0) return null;

  // Match the smallest populated board size (capped at 5) so every card has identical height
  const uniformLimit = Math.max(
    1,
    Math.min(5, ...boards.map((b) => b.items.length))
  );

  const safeIndex = Math.min(index, boards.length - 1);
  const current = boards[safeIndex];

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold text-[#262626] dark:text-[#f5f5f5]">
          Top Rankings
        </h2>
        {boards.length > 1 && (
          <span className="text-xs font-semibold text-[#737373] dark:text-[#a8a8a8] tabular-nums">
            {safeIndex + 1} / {boards.length}
          </span>
        )}
      </div>

      <div className="flex items-center gap-2.5 sm:gap-3">
        {boards.length > 1 && (
          <button
            type="button"
            aria-label="Previous ranking"
            disabled={safeIndex === 0}
            onClick={() => setIndex((i) => Math.max(0, i - 1))}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#dbdbdb] dark:border-[#363636] bg-white dark:bg-[#121212] text-[#262626] dark:text-[#f5f5f5] shadow-xs hover:bg-[#fafafa] dark:hover:bg-[#1a1a1a] disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed transition-colors"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
        )}

        <div className="min-w-0 flex-1">
          <RankedBarList
            key={current.title}
            title={current.title}
            items={current.items}
            emptyText=""
            unit={current.unit}
            limit={uniformLimit}
            posterHref={`/report/poster?board=${current.key}`}
          />
        </div>

        {boards.length > 1 && (
          <button
            type="button"
            aria-label="Next ranking"
            disabled={safeIndex === boards.length - 1}
            onClick={() => setIndex((i) => Math.min(boards.length - 1, i + 1))}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#dbdbdb] dark:border-[#363636] bg-white dark:bg-[#121212] text-[#262626] dark:text-[#f5f5f5] shadow-xs hover:bg-[#fafafa] dark:hover:bg-[#1a1a1a] disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed transition-colors"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
}
