"use client";

import React, { useState } from "react";
import { Card } from "@/components/ui/Card";
import { formatCount } from "@/lib/formatters";

interface BarPoint {
  label: string;
  count: number;
}

interface BarChartCardProps {
  title: string;
  subtitle?: string;
  points: BarPoint[];
  accentColor?: string;
  footerText?: string;
  xLabels?: string[];
}

export function BarChartCard({
  title,
  subtitle,
  points,
  accentColor = "#0095f6",
  footerText,
  xLabels,
}: BarChartCardProps) {
  const [activeIdx, setActiveIdx] = useState<number | null>(null);

  if (points.length === 0) return null;

  const maxCount = Math.max(1, ...points.map((p) => p.count));
  const peakIdx = points.reduce(
    (best, cur, idx, arr) => (cur.count > arr[best].count ? idx : best),
    0
  );
  const inspected =
    activeIdx !== null && points[activeIdx] ? points[activeIdx] : points[peakIdx];

  return (
    <Card className="space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-[#262626] dark:text-[#f5f5f5]">
            {title}
          </h3>
          {subtitle && (
            <p className="text-xs text-[#737373] dark:text-[#a8a8a8]">
              {subtitle}
            </p>
          )}
        </div>
        {inspected && (
          <div className="rounded-lg bg-[#efefef] dark:bg-[#262626] px-2.5 py-1 text-right">
            <p className="text-[11px] font-semibold text-[#737373] dark:text-[#a8a8a8]">
              {activeIdx !== null ? inspected.label : `Peak: ${inspected.label}`}
            </p>
            <p className="text-xs font-bold text-[#262626] dark:text-[#f5f5f5] tabular-nums">
              {formatCount(inspected.count)}
            </p>
          </div>
        )}
      </div>

      <div
        className="flex h-36 items-end gap-1 pt-2"
        onMouseLeave={() => setActiveIdx(null)}
      >
        {points.map((point, idx) => {
          const heightPct =
            point.count > 0 ? Math.max(6, Math.round((point.count / maxCount) * 100)) : 2;
          const isHighlight = activeIdx === idx || (activeIdx === null && idx === peakIdx);
          return (
            <button
              key={`${point.label}-${idx}`}
              type="button"
              onMouseEnter={() => setActiveIdx(idx)}
              onClick={() => setActiveIdx(idx)}
              title={`${point.label}: ${formatCount(point.count)}`}
              className="group flex h-full flex-1 flex-col justify-end items-center focus:outline-none cursor-pointer"
            >
              <div
                className="w-full rounded-t-sm transition-all duration-150"
                style={{
                  height: `${heightPct}%`,
                  backgroundColor: isHighlight ? accentColor : undefined,
                }}
              >
                {!isHighlight && (
                  <div className="h-full w-full rounded-t-sm bg-[#dbdbdb] dark:bg-[#2e2e2e] group-hover:bg-[#a8a8a8] dark:group-hover:bg-[#525252]" />
                )}
              </div>
            </button>
          );
        })}
      </div>

      {xLabels && xLabels.length > 0 && (
        <div className="flex items-center justify-between text-[11px] text-[#737373] dark:text-[#a8a8a8]">
          {xLabels.map((lbl, idx) => (
            <span key={`${lbl}-${idx}`}>{lbl}</span>
          ))}
        </div>
      )}

      {footerText && (
        <p className="text-xs text-[#737373] dark:text-[#a8a8a8]">
          {footerText}
        </p>
      )}
    </Card>
  );
}
