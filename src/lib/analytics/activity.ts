import type { WrappedReportData } from "@/types";

export function getActivityMetrics(data: WrappedReportData) {
  return [
    { label: "Likes Given", value: data.likesCount },
    { label: "Saved Posts", value: data.savedCount },
    { label: "Comments", value: data.commentsCount },
    { label: "Messages", value: data.messagesCount },
    { label: "Searches", value: data.searchesCount },
    { label: "Story Interactions", value: data.storyInteractionsCount },
  ];
}
