import React from "react";
import { RankedBarList } from "@/components";
import type { WrappedReportData } from "@/types";

export function InterestsSection({ data }: { data: WrappedReportData }) {
  return (
    <RankedBarList
      title="Top Searches"
      items={data.topSearches}
      emptyText="No recent search history found in this export."
      unit="times"
    />
  );
}
