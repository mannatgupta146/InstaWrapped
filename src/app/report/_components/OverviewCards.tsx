import React from "react";
import {
  Bookmark,
  Film,
  Heart,
  Megaphone,
  MessageSquare,
  Search,
  Send,
  Shield,
  UserCheck,
  UserPlus,
  Users,
  Zap,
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
      gradient: "from-[#1a0b2e] via-[#831843] to-[#f97316]",
    },
    {
      eyebrow: "#1 DM CHAT",
      title: data.topConversations[0]?.label ?? "Quiet Inbox",
      stat: data.topConversations[0]
        ? `${formatCount(data.topConversations[0].count)} messages`
        : `${formatCompactCount(data.messagesCount)} total`,
      gradient: "from-[#091540] via-[#1d4ed8] to-[#7c3aed]",
    },
    {
      eyebrow: "#1 SAVED CREATOR",
      title: data.topSavedCreators[0]?.label ?? "Curator",
      stat: data.topSavedCreators[0]
        ? `${formatCount(data.topSavedCreators[0].count)} saves`
        : `${formatCompactCount(data.savedCount)} total`,
      gradient: "from-[#022c22] via-[#0d9488] to-[#06b6d4]",
    },
    {
      eyebrow: "YOUR IG PERSONA",
      title: data.persona.title,
      stat: `${formatCompactCount(data.mutualsCount)} mutuals`,
      gradient: "from-[#09090b] via-[#701a75] to-[#4c1d95]",
    },
  ];

  const metrics = [
    { label: "Followers", value: data.followersCount, icon: Users },
    { label: "Following", value: data.followingCount, icon: UserPlus },
    { label: "Mutuals", value: data.mutualsCount, icon: UserCheck },
    { label: "Likes Given", value: data.likesCount, icon: Heart },
    { label: "Saved Posts", value: data.savedCount, icon: Bookmark },
    { label: "Comments", value: data.commentsCount, icon: MessageSquare },
    { label: "Messages", value: data.messagesCount, icon: Send },
    { label: "Searches", value: data.searchesCount, icon: Search },
    { label: "Story Interactions", value: data.storyInteractionsCount, icon: Zap },
    {
      label: "Content Shared",
      value:
        (data.contentPostsCount ?? 0) +
        (data.contentReelsCount ?? 0) +
        (data.contentStoriesCount ?? 0),
      icon: Film,
    },
    { label: "Login Activity", value: data.loginActivityCount ?? 0, icon: Shield },
    {
      label: "Ads & Topics",
      value: (data.adsTopicsCount ?? 0) + (data.adClicksCount ?? 0),
      icon: Megaphone,
    },
  ];

  return (
    <div className="space-y-4">
      {/* Instagram Story-style 3D Glass Best-Of Cards (2x2 wide layout, no trimming) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {topHighlights.map((item) => (
          <div
            key={item.eyebrow}
            className={`relative overflow-hidden rounded-2xl bg-linear-to-br ${item.gradient} p-4 text-white shadow-lg min-h-36 flex flex-col justify-between`}
          >
            <div className="pointer-events-none -top-8 -right-8 absolute h-24 w-24 rounded-full border border-white/15 bg-white/10 blur-xs" />
            <div className="relative z-10 space-y-1.5">
              <div className="h-0.5 w-full rounded-full bg-white/50" />
              <p className="text-[10px] font-bold tracking-widest uppercase text-white/80">
                {item.eyebrow}
              </p>
            </div>
            <div className="relative z-10 rounded-xl border border-t-white/25 border-l-white/25 border-r-white/10 border-b-white/10 bg-white/10 p-3 backdrop-blur-xs space-y-1.5">
              <p className="text-base sm:text-lg font-extrabold leading-snug">
                {item.title}
              </p>
              <span className="inline-block rounded-lg bg-white/20 px-2 py-0.5 text-[11px] font-semibold">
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
