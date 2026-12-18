import React from "react";
import { RankedBarList } from "@/components";
import type { WrappedReportData } from "@/types";

export function EngagementSection({ data }: { data: WrappedReportData }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <RankedBarList
        title="Top Conversations (DMs)"
        items={data.topConversations}
        emptyText="No message threads found in this export."
        unit="msgs"
      />
      <RankedBarList
        title="Top Commented Creators"
        items={data.topCommentedCreators}
        emptyText="No comments data found in this export."
        unit="comments"
      />
    </div>
  );
}
