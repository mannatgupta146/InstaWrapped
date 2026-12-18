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
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              aria-label="Previous ranking"
              disabled={safeIndex === 0}
              onClick={() => setIndex((i) => Math.max(0, i - 1))}
              className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#efefef] dark:bg-[#262626] text-[#262626] dark:text-[#f5f5f5] hover:bg-[#e2e2e2] dark:hover:bg-[#363636] disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label="Next ranking"
              disabled={safeIndex === boards.length - 1}
              onClick={() => setIndex((i) => Math.min(boards.length - 1, i + 1))}
              className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#efefef] dark:bg-[#262626] text-[#262626] dark:text-[#f5f5f5] hover:bg-[#e2e2e2] dark:hover:bg-[#363636] disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>

      <RankedBarList
        key={current.title}
        title={current.title}
        items={current.items}
        emptyText=""
        unit={current.unit}
        limit={uniformLimit}
        posterHref={`/report/poster?board=${current.key}`}
      />

      {boards.length > 1 && (
        <div className="h-1 w-full overflow-hidden rounded-full bg-[#efefef] dark:bg-[#262626]">
          <div
            className="h-full rounded-full bg-[#0095f6] transition-all duration-300"
            style={{
              width: `${100 / boards.length}%`,
              marginLeft: `${(safeIndex / boards.length) * 100}%`,
            }}
          />
        </div>
      )}
    </div>
  );
}
