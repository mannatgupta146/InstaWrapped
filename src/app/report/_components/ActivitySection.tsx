import React from "react";
import { RankedBarList } from "@/components";
import type { WrappedReportData } from "@/types";

export function ActivitySection({ data }: { data: WrappedReportData }) {
  const boards = [
    {
      title: "Top Liked Creators",
      items: data.topLikedCreators,
      unit: "likes",
    },
    {
      title: "Top Conversations (DMs)",
      items: data.topConversations,
      unit: "msgs",
    },
    {
      title: "Top Saved Creators",
      items: data.topSavedCreators,
      unit: "saves",
    },
    {
      title: "Top Commented Creators",
      items: data.topCommentedCreators,
      unit: "comments",
    },
    {
      title: "Top Searches",
      items: data.topSearches,
      unit: "times",
    },
  ].filter((b) => b.items.length > 0);

  if (boards.length === 0) return null;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {boards.map((board, idx) => {
        const isOddLast = boards.length % 2 === 1 && idx === boards.length - 1;
        return (
          <div key={board.title} className={isOddLast ? "md:col-span-2" : ""}>
            <RankedBarList
              title={board.title}
              items={board.items}
              emptyText=""
              unit={board.unit}
            />
          </div>
        );
      })}
    </div>
  );
}
