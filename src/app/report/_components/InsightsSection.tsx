import React from "react";
import { Card } from "@/components";
import { buildInsightHighlights } from "@/lib/ai/personaInsights";
import { formatCount } from "@/lib/formatters";
import type { WrappedReportData } from "@/types";

export function InsightsSection({ data }: { data: WrappedReportData }) {
  const highlights = buildInsightHighlights(data);
  return (
    <Card className="space-y-2.5">
      <h3 className="text-sm font-bold text-[#262626] dark:text-[#f5f5f5]">
        {data.persona.emoji} {data.persona.title}
      </h3>
      <p className="text-xs text-[#737373] dark:text-[#a8a8a8]">
        {data.persona.description}
      </p>
      {highlights.length > 0 && (
        <ul className="list-disc pl-4 space-y-1 text-xs text-[#262626] dark:text-[#f5f5f5]">
          {highlights.map((h) => (
            <li key={h}>{h}</li>
          ))}
        </ul>
      )}
      <p className="pt-1 text-[11px] text-[#737373] dark:text-[#a8a8a8]">
        Parsed {formatCount(data.filesParsed)} data files &bull; Skipped{" "}
        {formatCount(data.mediaSkipped)} media files locally in browser
      </p>
    </Card>
  );
}
