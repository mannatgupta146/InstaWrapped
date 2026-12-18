"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { formatCount } from "@/lib/formatters";
import type { RankedItem } from "@/types";

interface RankedBarListProps {
  title: string;
  items: RankedItem[];
  emptyText: string;
  unit: string;
  limit?: number;
  posterHref?: string;
}

function formatUnit(count: number, pluralUnit: string): string {
  if (count === 1 && pluralUnit === "searches") return "search";
  if (count === 1 && pluralUnit.endsWith("s")) {
    return pluralUnit.slice(0, -1);
  }
  return pluralUnit;
}

export function RankedBarList({
  title,
  items,
  emptyText,
  unit,
  limit = 4,
  posterHref,
}: RankedBarListProps) {
  const max = items[0]?.count || 1;
  const visibleItems = items.slice(0, limit);

  return (
    <Card className="space-y-4 flex flex-col justify-between">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-bold text-[#262626] dark:text-[#f5f5f5]">
          {title}
        </h3>
        <div className="flex items-center gap-2">
          <span className="rounded-lg bg-[#efefef] dark:bg-[#262626] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#737373] dark:text-[#a8a8a8]">
            Top {visibleItems.length}
          </span>
          {posterHref && (
            <Link
              href={posterHref}
              className="inline-flex items-center gap-1 rounded-lg bg-[#0095f6] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#1877f2] transition-colors"
            >
              {items.length > limit ? "Create Poster (Top 10)" : "Create Poster"}
              <ArrowRight className="h-3 w-3" />
            </Link>
          )}
        </div>
      </div>

      {items.length === 0 ? (
        <p className="text-xs text-[#737373] dark:text-[#a8a8a8]">
          {emptyText}
        </p>
      ) : (
        <ul className="divide-y divide-[#efefef] dark:divide-[#262626]">
          {visibleItems.map((item, idx) => (
            <li
              key={`${item.label}-${idx}`}
              className={`py-2.5 space-y-2 ${
                idx === 0 ? "rounded-xl bg-[#fafafa] dark:bg-[#141414] px-3 mb-1" : "px-1"
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-[11px] font-bold ${
                      idx === 0
                        ? "ig-gradient text-white"
                        : "bg-[#efefef] dark:bg-[#262626] text-[#262626] dark:text-[#f5f5f5]"
                    }`}
                  >
                    {idx + 1}
                  </span>
                  <div className="min-w-0">
                    <p
                      className={`truncate text-xs sm:text-sm ${
                        idx === 0
                          ? "font-bold text-[#262626] dark:text-[#f5f5f5]"
                          : "font-semibold text-[#262626] dark:text-[#f5f5f5]"
                      }`}
                    >
                      {item.label}
                    </p>
                    {item.meta && (
                      <p className="text-[11px] text-[#737373] dark:text-[#a8a8a8]">
                        {item.meta}
                      </p>
                    )}
                  </div>
                </div>

                <span className="shrink-0 text-xs sm:text-sm font-bold text-[#262626] dark:text-[#f5f5f5]">
                  {formatCount(item.count)} {formatUnit(item.count, unit)}
                </span>
              </div>

              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#efefef] dark:bg-[#262626]">
                <div
                  className={`h-full rounded-full ${
                    idx === 0 ? "ig-gradient" : "bg-[#0095f6]"
                  }`}
                  style={{ width: `${Math.max(8, (item.count / max) * 100)}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
