import React from "react";
import { RankedBarList } from "@/components";
import type { WrappedReportData } from "@/types";

export function ActivitySection({ data }: { data: WrappedReportData }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <RankedBarList
        title="Top Liked Creators"
        items={data.topLikedCreators}
        emptyText="No liked posts data found in this export."
        unit="likes"
      />
      <RankedBarList
        title="Top Saved Creators"
        items={data.topSavedCreators}
        emptyText="No saved posts data found in this export."
        unit="saves"
      />
    </div>
  );
}
