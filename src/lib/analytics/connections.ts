import type { WrappedReportData } from "@/types";

export function getConnectionMetrics(data: WrappedReportData) {
  return {
    followersCount: data.followersCount,
    followingCount: data.followingCount,
    mutualsCount: data.mutualsCount,
    notFollowingBack: data.notFollowingBack,
    fans: data.fans,
  };
}
