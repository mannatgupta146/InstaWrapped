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
    <Card className="space-y-4">
      <h3 className="text-sm font-bold text-neutral-900 dark:text-white">
        {title}
      </h3>
      {items.length === 0 ? (
        <p className="text-xs text-neutral-500 dark:text-neutral-400">
          {emptyText}
        </p>
      ) : (
        <ul className="space-y-2.5">
          {items.map((item, idx) => (
            <li key={`${item.label}-${idx}`} className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-neutral-800 dark:text-neutral-200 truncate pr-2">
                  {idx + 1}. {item.label}
                </span>
                <span className="shrink-0 font-semibold text-neutral-500 dark:text-neutral-400">
                  {formatCount(item.count)} {unit}
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#efefef] dark:bg-[#262626]">
                <div
                  className="h-full rounded-full bg-[#0095f6]"
                  style={{ width: `${Math.max(6, (item.count / max) * 100)}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
