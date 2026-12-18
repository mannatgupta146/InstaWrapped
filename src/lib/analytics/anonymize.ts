import type { RankedItem, WrappedReportData } from "@/types";

function maskRankedList(items: RankedItem[], prefix: string): RankedItem[] {
  return items.map((item, idx) => ({
    ...item,
    label: `${prefix} #${idx + 1}`,
  }));
}

export function anonymizeReportData(data: WrappedReportData): WrappedReportData {
  return {
    ...data,
    newestFollower: data.newestFollower ? "Follower" : undefined,
    newestFollowing: data.newestFollowing ? "Account" : undefined,
    topLikedCreators: maskRankedList(data.topLikedCreators, "Creator"),
    topSavedCreators: maskRankedList(data.topSavedCreators, "Creator"),
    topCommentedCreators: maskRankedList(data.topCommentedCreators, "Creator"),
    topConversations: maskRankedList(data.topConversations, "Chat"),
    topSearches: maskRankedList(data.topSearches, "Search"),
    mostMessagedDetail: data.mostMessagedDetail
      ? {
          ...data.mostMessagedDetail,
          name: "Chat #1",
        }
      : undefined,
  };
}
