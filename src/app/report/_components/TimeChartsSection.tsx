"use client";

import React, { useState } from "react";
import { BarChartCard } from "@/components";
import { formatCount } from "@/lib/formatters";
import type { WrappedReportData } from "@/types";

const HOUR_LABELS = Array.from({ length: 24 }, (_, h) => {
  if (h === 0) return "12am";
  if (h < 12) return `${h}am`;
  if (h === 12) return "12pm";
  return `${h - 12}pm`;
});

export function TimeChartsSection({ data }: { data: WrappedReportData }) {
  const [index, setIndex] = useState(0);

  const activityHours = data.activityByHour ?? [];
  const messageHours = data.messagesByHour ?? [];

  const hasActivityHours = activityHours.some((v) => v > 0);
  const hasMessageHours = messageHours.some((v) => v > 0);
  const hasActivityMonths = (data.activityByMonth?.length ?? 0) > 0;
  const hasSavedMonths = (data.savedByMonth?.length ?? 0) > 0;

  if (!hasActivityMonths && !hasActivityHours && !hasMessageHours && !hasSavedMonths) {
    return null;
  }

  const activityHourPoints = activityHours.map((count, h) => ({
    label: HOUR_LABELS[h],
    count,
  }));
  const messageHourPoints = messageHours.map((count, h) => ({
    label: HOUR_LABELS[h],
    count,
  }));

  const busiestActivityHour = activityHours.reduce(
    (best, cur, idx, arr) => (cur > arr[best] ? idx : best),
    0
  );
  const busiestMessageHour = messageHours.reduce(
    (best, cur, idx, arr) => (cur > arr[best] ? idx : best),
    0
  );

  const charts: Array<{
    key: string;
    shortLabel: string;
    title: string;
    subtitle: string;
    points: Array<{ label: string; count: number }>;
    accentColor?: string;
    xLabels: string[];
    footerText?: string;
  }> = [];

  if (hasActivityMonths && data.activityByMonth) {
    charts.push({
      key: "activity-month",
      shortLabel: "Activity / Month",
      title: "Activity by Month",
      subtitle: "Likes, saves, comments, and messages combined",
      points: data.activityByMonth,
      accentColor: "#0095f6",
      xLabels: [
        data.activityByMonth[0]?.label ?? "",
        data.activityByMonth[Math.floor(data.activityByMonth.length / 2)]?.label ?? "",
        data.activityByMonth[data.activityByMonth.length - 1]?.label ?? "",
      ],
      footerText: [
        data.mostActiveMonth
          ? `Top month: ${data.mostActiveMonth.label} (${formatCount(data.mostActiveMonth.count)})`
          : null,
        data.mostActiveDay
          ? `Peak day: ${data.mostActiveDay.date} (${formatCount(data.mostActiveDay.count)})`
          : null,
        data.weekendActivityPct !== undefined && data.weekdayActivityPct !== undefined
          ? `Weekday ${data.weekdayActivityPct}% / Weekend ${data.weekendActivityPct}%`
          : null,
      ]
        .filter(Boolean)
        .join(" • "),
    });
  }

  if (hasActivityHours) {
    charts.push({
      key: "activity-hour",
      shortLabel: "Activity / Hour",
      title: "Activity by Hour",
      subtitle: "When you are most active on Instagram",
      points: activityHourPoints,
      accentColor: "#e1306c",
      xLabels: ["12am", "6am", "12pm", "6pm", "11pm"],
      footerText: `Busiest hour: ${HOUR_LABELS[busiestActivityHour]} (${formatCount(activityHours[busiestActivityHour])} actions)`,
    });
  }

  if (hasMessageHours) {
    charts.push({
      key: "messages-hour",
      shortLabel: "Messages / Hour",
      title: "Messages by Hour",
      subtitle: "24-hour DM rhythm",
      points: messageHourPoints,
      accentColor: "#833ab4",
      xLabels: ["12am", "6am", "12pm", "6pm", "11pm"],
      footerText: `Peak DM hour: ${HOUR_LABELS[busiestMessageHour]} (${formatCount(messageHours[busiestMessageHour])} msgs)`,
    });
  }

  if (hasSavedMonths && data.savedByMonth) {
    charts.push({
      key: "saved-month",
      shortLabel: "Saved / Month",
      title: "Saved by Month",
      subtitle: "Posts and reels bookmarked over time",
      points: data.savedByMonth,
      accentColor: "#10b981",
      xLabels: [
        data.savedByMonth[0]?.label ?? "",
        data.savedByMonth[Math.floor(data.savedByMonth.length / 2)]?.label ?? "",
        data.savedByMonth[data.savedByMonth.length - 1]?.label ?? "",
      ],
    });
  }

  const safeIndex = Math.min(index, Math.max(0, charts.length - 1));
  const current = charts[safeIndex];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-bold text-[#262626] dark:text-[#f5f5f5]">
          Activity &amp; Time Graphs
        </h2>
        {charts.length > 1 && (
          <div className="flex flex-wrap items-center gap-1.5">
            {charts.map((c, idx) => (
              <button
                key={c.key}
                type="button"
                onClick={() => setIndex(idx)}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                  idx === safeIndex
                    ? "bg-[#0095f6] text-white"
                    : "bg-[#efefef] dark:bg-[#262626] text-[#262626] dark:text-[#f5f5f5] hover:bg-[#e2e2e2] dark:hover:bg-[#363636]"
                }`}
              >
                {c.shortLabel}
              </button>
            ))}
          </div>
        )}
      </div>

      {current && (
        <BarChartCard
          key={current.key}
          title={current.title}
          subtitle={current.subtitle}
          points={current.points}
          accentColor={current.accentColor}
          xLabels={current.xLabels}
          footerText={current.footerText}
        />
      )}
    </div>
  );
}
