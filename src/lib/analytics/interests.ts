import type { WrappedReportData } from "@/types";

export function getInterestRankings(data: WrappedReportData) {
  return {
    topSearches: data.topSearches,
    searchesCount: data.searchesCount,
    storyInteractionsCount: data.storyInteractionsCount,
  };
}
