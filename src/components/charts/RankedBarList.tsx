import React from "react";
import { Card } from "@/components/ui/Card";
import { formatCount } from "@/lib/formatters";
import type { RankedItem } from "@/types";

interface RankedBarListProps {
  title: string;
  items: RankedItem[];
  emptyText: string;
  unit: string;
}

export function RankedBarList({
  title,
  items,
  emptyText,
  unit,
}: RankedBarListProps) {
  const max = items[0]?.count || 1;
  return (
    <Card className="space-y-4 self-start">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold text-[#262626] dark:text-[#f5f5f5]">
          {title}
        </h3>
        {items[0] && (
          <span className="rounded-full bg-[#efefef] dark:bg-[#262626] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#737373] dark:text-[#a8a8a8]">
            Top {items.length}
          </span>
        )}
      </div>
      {items.length === 0 ? (
        <p className="text-xs text-[#737373] dark:text-[#a8a8a8]">
          {emptyText}
        </p>
      ) : (
        <ul className="space-y-3">
          {items.map((item, idx) => (
            <li key={`${item.label}-${idx}`} className="space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                      idx === 0
                        ? "ig-gradient text-white"
                        : "bg-[#efefef] dark:bg-[#262626] text-[#262626] dark:text-[#f5f5f5]"
                    }`}
                  >
                    {idx + 1}
                  </span>
                  <span
                    className={`truncate ${
                      idx === 0
                        ? "font-bold text-[#262626] dark:text-[#f5f5f5]"
                        : "font-medium text-[#262626] dark:text-[#f5f5f5]"
                    }`}
                  >
                    {item.label}
                  </span>
                </div>
                <span className="shrink-0 font-semibold text-[#737373] dark:text-[#a8a8a8]">
                  {formatCount(item.count)} {unit}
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
