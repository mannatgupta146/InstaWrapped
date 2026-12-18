import React from "react";
import {
  Bookmark,
  Heart,
  MessageCircle,
  Search,
  Sparkles,
  Users,
} from "lucide-react";
import { Card } from "@/components";
import { formatCount } from "@/lib/formatters";
import type { WrappedReportData } from "@/types";

export function OverviewCards({ data }: { data: WrappedReportData }) {
  const metrics = [
    { label: "Followers", value: data.followersCount, icon: Users },
    { label: "Following", value: data.followingCount, icon: Users },
    { label: "Likes Given", value: data.likesCount, icon: Heart },
    { label: "Saved Posts", value: data.savedCount, icon: Bookmark },
    { label: "Comments", value: data.commentsCount, icon: MessageCircle },
    { label: "Messages", value: data.messagesCount, icon: MessageCircle },
    { label: "Searches", value: data.searchesCount, icon: Search },
    {
      label: "Story Interactions",
      value: data.storyInteractionsCount,
      icon: Sparkles,
    },
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
      {metrics.map((m) => {
        const Icon = m.icon;
        return (
          <Card key={m.label} className="p-4! space-y-1.5">
            <div className="flex items-center justify-between text-neutral-500 dark:text-neutral-400">
              <span className="text-xs font-medium">{m.label}</span>
              <Icon className="h-3.5 w-3.5 text-[#0095f6]" />
            </div>
            <p className="text-xl sm:text-2xl font-extrabold text-neutral-900 dark:text-white">
              {formatCount(m.value)}
            </p>
          </Card>
        );
      })}
    </div>
  );
}
