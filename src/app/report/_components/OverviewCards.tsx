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
import { formatCompactCount, formatCount } from "@/lib/formatters";
import type { WrappedReportData } from "@/types";

export function OverviewCards({ data }: { data: WrappedReportData }) {
  const topHighlights = [
    {
      eyebrow: "#1 LIKED CREATOR",
      title: data.topLikedCreators[0]?.label ?? "Feed Explorer",
      stat: data.topLikedCreators[0]
        ? `${formatCount(data.topLikedCreators[0].count)} likes`
        : `${formatCompactCount(data.likesCount)} total`,
      gradient: "from-pink-600 via-rose-500 to-amber-500",
    },
    {
      eyebrow: "#1 DM CHAT",
      title: data.topConversations[0]?.label ?? "Quiet Inbox",
      stat: data.topConversations[0]
        ? `${formatCount(data.topConversations[0].count)} messages`
        : `${formatCompactCount(data.messagesCount)} total`,
      gradient: "from-blue-600 via-indigo-600 to-purple-600",
    },
    {
      eyebrow: "#1 SAVED CREATOR",
      title: data.topSavedCreators[0]?.label ?? "Curator",
      stat: data.topSavedCreators[0]
        ? `${formatCount(data.topSavedCreators[0].count)} saves`
        : `${formatCompactCount(data.savedCount)} total`,
      gradient: "from-emerald-600 via-teal-600 to-cyan-600",
    },
    {
      eyebrow: "YOUR IG PERSONA",
      title: `${data.persona.emoji} ${data.persona.title}`,
      stat: `${formatCompactCount(data.mutualsCount)} mutuals`,
      gradient: "from-neutral-900 via-pink-950 to-purple-950",
    },
  ];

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
    <div className="space-y-4">
      {/* Instagram Story-style Best Of Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {topHighlights.map((item) => (
          <div
            key={item.eyebrow}
            className={`relative overflow-hidden rounded-2xl bg-linear-to-br ${item.gradient} p-4 text-white shadow-sm min-h-40 flex flex-col justify-between`}
          >
            <div className="space-y-1.5">
              <div className="h-0.5 w-full rounded-full bg-white/60" />
              <p className="text-[10px] font-bold tracking-[0.14em] uppercase text-white/80">
                {item.eyebrow}
              </p>
            </div>
            <div className="space-y-1 pt-4">
              <p className="text-base font-extrabold leading-tight wrap-break-word">
                {item.title}
              </p>
              <span className="inline-block rounded-lg bg-white/20 px-2 py-0.5 text-[11px] font-semibold backdrop-blur-xs">
                {item.stat}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Compact Totals Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {metrics.map((m) => {
          const Icon = m.icon;
          return (
            <Card key={m.label} className="p-3.5! space-y-1">
              <div className="flex items-center justify-between text-[#737373] dark:text-[#a8a8a8]">
                <span className="text-xs font-medium">{m.label}</span>
                <Icon className="h-3.5 w-3.5 text-[#0095f6]" />
              </div>
              <p className="text-lg sm:text-xl font-extrabold text-[#262626] dark:text-[#f5f5f5]">
                {formatCount(m.value)}
              </p>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
