"use client";

import React from "react";
import { formatCount } from "@/lib/formatters";
import type { RankedItem } from "@/types";

interface RankedBarListProps {
  title: string;
  items: RankedItem[];
  emptyText: string;
  unit: string;
  limit?: number;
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
}: RankedBarListProps) {
  const visibleItems = items.slice(0, limit);

  return (
    <div className="relative overflow-hidden rounded-xl bg-linear-to-br from-[#1a0b2e] via-[#be185d] to-[#f97316] p-5 sm:p-6 text-white min-h-96 flex flex-col justify-between gap-3">
      {/* Subtle 3D Spheres matching Poster Studio */}
      <div className="pointer-events-none absolute -top-12 -right-10 h-36 w-36 rounded-full border border-white/20 bg-white/10 shadow-[inset_0_2px_12px_rgba(255,255,255,0.25)]" />
      <div className="pointer-events-none absolute -bottom-14 -left-10 h-32 w-32 rounded-full border border-white/20 bg-white/10 blur-xs" />

      <div className="relative z-10 flex items-center justify-between gap-2">
        <h3 className="text-lg sm:text-xl font-black tracking-tight text-white">
          {title}
        </h3>
        <span className="rounded-md border border-white/20 bg-white/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white/90">
          Top {visibleItems.length}
        </span>
      </div>

      {items.length === 0 ? (
        <p className="relative z-10 my-auto text-xs text-white/75">{emptyText}</p>
      ) : (
        <div className="relative z-10 my-auto space-y-2.5 py-2">
          {/* #1 Hero Winner */}
          {visibleItems[0] && (
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-white/25 bg-white/12 px-4 py-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="shrink-0 rounded-lg bg-white/15 px-2 py-0.5 text-[11px] font-black tracking-wide text-white">
                  #1
                </span>
                <span className="truncate text-sm font-black text-white">
                  {visibleItems[0].label}
                </span>
              </div>
              <span className="shrink-0 text-xs font-extrabold text-white tabular-nums">
                {formatCount(visibleItems[0].count)}{" "}
                {formatUnit(visibleItems[0].count, unit)}
              </span>
            </div>
          )}

          {/* #2..N Clean Unified List */}
          {visibleItems.length > 1 && (
            <ul className="rounded-2xl bg-white/8 px-4 py-1 divide-y divide-white/10">
              {visibleItems.slice(1).map((item, idx) => (
                <li
                  key={`${item.label}-${idx + 1}`}
                  className="flex items-center justify-between gap-3 py-2.5 text-xs"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-4 shrink-0 text-[11px] font-bold text-white/65 tabular-nums">
                      {idx + 2}
                    </span>
                    <span className="truncate font-semibold text-white">
                      {item.label}
                    </span>
                  </div>
                  <span className="shrink-0 font-bold text-white/85 tabular-nums">
                    {formatCount(item.count)} {formatUnit(item.count, unit)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
