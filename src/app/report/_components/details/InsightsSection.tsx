"use client";

import React from "react";
import { Calendar, Clock, Layers, MessageCircle, Moon, Zap } from "lucide-react";
import { Card } from "@/components";
import { buildBehaviorObservations } from "@/lib/ai/personaInsights";
import type { WrappedReportData } from "@/types";

function getObservationVisual(label: string) {
  const lower = label.toLowerCase();
  if (lower.includes("night")) {
    return {
      Icon: Moon,
      badgeClass: "bg-indigo-500/12 text-indigo-600 dark:text-indigo-400",
    };
  }
  if (lower.includes("weekday") || lower.includes("weekend")) {
    return {
      Icon: Calendar,
      badgeClass: "bg-sky-500/12 text-sky-600 dark:text-sky-400",
    };
  }
  if (lower.includes("sharer") || lower.includes("archive")) {
    return {
      Icon: Layers,
      badgeClass: "bg-pink-500/12 text-pink-600 dark:text-pink-400",
    };
  }
  if (lower.includes("inbox") || lower.includes("chat")) {
    return {
      Icon: MessageCircle,
      badgeClass: "bg-emerald-500/12 text-emerald-600 dark:text-emerald-400",
    };
  }
  if (lower.includes("tap")) {
    return {
      Icon: Zap,
      badgeClass: "bg-amber-500/12 text-amber-600 dark:text-amber-400",
    };
  }
  return {
    Icon: Clock,
    badgeClass: "bg-[#0095f6]/12 text-[#0095f6]",
  };
}

export function InsightsSection({ data }: { data: WrappedReportData }) {
  const { hashtags, observations } = buildBehaviorObservations(data);

  if (observations.length === 0 && hashtags.length === 0) {
    return null;
  }

  return (
    <Card className="space-y-4">
      <div className="space-y-2.5">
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
              className="rounded-lg bg-[#0095f6]/10 px-2.5 py-1 text-[11px] font-semibold text-[#0095f6]"
            >
              {tag}
            </span>
          ))}
        </div>
      </div>

      {observations.length > 0 && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {observations.map((obs) => {
            const { Icon, badgeClass } = getObservationVisual(obs.label);
            return (
              <div
                key={obs.label}
                className="rounded-2xl border border-[#efefef] dark:border-[#262626] bg-[#fafafa] dark:bg-[#121212] p-4 space-y-2"
              >
                <div className="flex items-center gap-2.5">
                  <div
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${badgeClass}`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                  </div>
                  <p className="text-xs font-bold text-[#262626] dark:text-[#f5f5f5]">
                    {obs.label}
                  </p>
                </div>
                <p className="text-xs leading-relaxed text-[#737373] dark:text-[#a8a8a8]">
                  {obs.detail}
                </p>
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}
