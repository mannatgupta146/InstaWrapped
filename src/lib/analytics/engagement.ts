import type { WrappedReportData } from "@/types";

export function getEngagementRankings(data: WrappedReportData) {
  return {
    topLikedCreators: data.topLikedCreators,
    topSavedCreators: data.topSavedCreators,
    topCommentedCreators: data.topCommentedCreators,
    topConversations: data.topConversations,
  };
}
