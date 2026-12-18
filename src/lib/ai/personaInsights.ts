import type { WrappedReportData } from "@/types";

export function buildInsightHighlights(data: WrappedReportData): string[] {
  const highlights: string[] = [];
  if (data.topLikedCreators[0]) {
    highlights.push(
      `Your #1 creator is ${data.topLikedCreators[0].label} with ${data.topLikedCreators[0].count} likes.`
    );
  }
  if (data.topConversations[0]) {
    highlights.push(
      `Your most active chat is ${data.topConversations[0].label} (${data.topConversations[0].count} messages).`
    );
  }
  if (data.notFollowingBack.length > 0) {
    highlights.push(
      `${data.notFollowingBack.length} accounts you follow don't follow you back.`
    );
  }
  return highlights;
}
