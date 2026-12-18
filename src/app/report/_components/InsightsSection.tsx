"use client";

import React from "react";
import { Card } from "@/components";
import { buildBehaviorObservations } from "@/lib/ai/personaInsights";
import type { WrappedReportData } from "@/types";

export function InsightsSection({ data }: { data: WrappedReportData }) {
  const { hashtags, observations } = buildBehaviorObservations(data);

  if (observations.length === 0 && hashtags.length === 0) {
    return null;
  }

  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-[#262626] dark:text-[#f5f5f5]">
            Patterns Noticed
          </h3>
          <p className="text-xs text-[#737373] dark:text-[#a8a8a8]">
            Habits and traits spotted from your activity rhythm.
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {hashtags.map((tag) => (
            <span
              key={tag}
              className="rounded-lg bg-[#efefef] dark:bg-[#262626] px-2.5 py-1 text-[11px] font-semibold text-[#0095f6]"
            >
              {tag}
            </span>
          ))}
        </div>
      </div>

      {observations.length > 0 && (
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {observations.map((obs) => (
            <div
              key={obs.label}
              className="rounded-xl bg-[#fafafa] dark:bg-[#121212] px-3.5 py-3 space-y-1"
            >
              <p className="text-xs font-bold text-[#262626] dark:text-[#f5f5f5]">
                {obs.label}
              </p>
              <p className="text-xs text-[#737373] dark:text-[#a8a8a8]">
                {obs.detail}
              </p>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
