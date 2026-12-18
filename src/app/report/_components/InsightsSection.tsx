import React from "react";
import { Heart, MessageCircle, Search } from "lucide-react";
import { Card, SectionHeader } from "@/components";
import { buildInsightHighlights } from "@/lib/ai/personaInsights";
import { formatCount } from "@/lib/formatters";
import type { WrappedReportData } from "@/types";

export function InsightsSection({ data }: { data: WrappedReportData }) {
  const highlights = buildInsightHighlights(data);
  const sb = data.storyBreakdown;

  const exportLines = [
    {
      label: "Followers",
      detail: `${formatCount(data.followersCount)} unique followers${
        data.newestFollower ? `. Newest: @${data.newestFollower}` : ""
      }.`,
    },
    {
      label: "Following",
      detail: `${formatCount(data.followingCount)} accounts you follow, ${formatCount(
        data.mutualsCount
      )} mutuals${data.newestFollowing ? `. Newest: @${data.newestFollowing}` : ""}.`,
    },
    {
      label: "Likes",
      detail: `${formatCount(data.postLikesCount ?? data.likesCount)} post likes and ${formatCount(
        data.commentLikesCount ?? 0
      )} comment likes.`,
    },
    {
      label: "Saved",
      detail: `${formatCount(data.savedCount)} saved posts.`,
    },
    {
      label: "Comments",
      detail: `${formatCount(data.commentsCount)} comments written${
        data.topCommentedCreators[0]
          ? `. Most commented on: ${data.topCommentedCreators[0].label} (${formatCount(
              data.topCommentedCreators[0].count
            )} times)`
          : ""
      }.`,
    },
    {
      label: "Messages",
      detail: `${formatCount(data.conversationsCount ?? data.topConversations.length)} conversations, ${formatCount(
        data.messagesCount
      )} messages (${formatCount(data.messagesSent ?? 0)} sent, ${formatCount(
        data.messagesReceived ?? 0
      )} received).`,
    },
    {
      label: "Searches",
      detail: `${formatCount(data.accountSearchesCount ?? 0)} account searches and ${formatCount(
        data.keywordSearchesCount ?? data.searchesCount
      )} keyword searches.`,
    },
    {
      label: "Story interactions",
      detail: sb
        ? `Story likes: ${formatCount(sb.likes)}, Polls: ${formatCount(
            sb.polls
          )}, Sliders: ${formatCount(sb.sliders)}, Questions: ${formatCount(
            sb.questions
          )}, Reactions: ${formatCount(sb.reactions)}, Other: ${formatCount(sb.other)}.`
        : `${formatCount(data.storyInteractionsCount)} total story interactions.`,
    },
    {
      label: "Content types",
      detail: `Posts: ${formatCount(data.contentPostsCount ?? 0)}, Reels: ${formatCount(
        data.contentReelsCount ?? 0
      )}, Stories: ${formatCount(data.contentStoriesCount ?? 0)}.`,
    },
    {
      label: "Login & Ads",
      detail: `${formatCount(data.loginActivityCount ?? 0)} login records${
        data.latestLoginDate ? ` (Latest: ${data.latestLoginDate})` : ""
      }; ${formatCount(data.adsTopicsCount ?? 0)} ad topics and ${formatCount(
        data.adClicksCount ?? 0
      )} ad clicks.`,
    },
  ];

  return (
    <div className="space-y-4">
      {highlights.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {highlights.map((h, idx) => {
            const Icon = idx === 0 ? Heart : idx === 1 ? MessageCircle : Search;
            return (
              <Card key={h} className="p-3.5! flex items-start gap-2.5 text-xs text-[#262626] dark:text-[#f5f5f5]">
                <Icon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0095f6]" />
                <span>{h}</span>
              </Card>
            );
          })}
        </div>
      )}

      <Card className="space-y-3">
        <SectionHeader
          title="Found in your export"
          subtitle={`${formatCount(data.filesScanned ?? data.filesParsed)} files scanned, ${formatCount(
            data.filesParsed
          )} data files parsed, ${formatCount(data.mediaSkipped)} media files skipped locally.`}
        />
        <div className="divide-y divide-[#dbdbdb] dark:divide-[#262626]">
          {exportLines.map((row) => (
            <div
              key={row.label}
              className="py-2 text-xs flex flex-col sm:flex-row sm:gap-3"
            >
              <span className="font-semibold text-[#262626] dark:text-[#f5f5f5] sm:w-36 shrink-0">
                {row.label}
              </span>
              <span className="text-[#737373] dark:text-[#a8a8a8]">
                {row.detail}
              </span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
