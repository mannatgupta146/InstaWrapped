"use client";

import React, { useMemo, useState } from "react";
import { UserMinus } from "lucide-react";
import { Card, SectionHeader } from "@/components";
import { formatCount } from "@/lib/formatters";
import type { WrappedReportData } from "@/types";

export function ConnectionsSection({ data }: { data: WrappedReportData }) {
  const [filter, setFilter] = useState("");

  const filteredNotFollowingBack = useMemo(() => {
    const q = filter.trim().toLowerCase();
    if (!q) return data.notFollowingBack;
    return data.notFollowingBack.filter((u) => u.toLowerCase().includes(q));
  }, [data.notFollowingBack, filter]);

  return (
    <Card className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <SectionHeader
          title={`Not Following You Back (${formatCount(data.notFollowingBack.length)})`}
          subtitle="Accounts you follow that do not appear in your followers list."
        />
        <div className="relative w-full sm:w-56">
          <UserMinus className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-neutral-400" />
          <input
            type="text"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Filter usernames..."
            className="w-full rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 py-1.5 pl-8 pr-3 text-xs text-neutral-900 dark:text-white focus:border-[#0095f6] focus:outline-none"
          />
        </div>
      </div>

      {filteredNotFollowingBack.length === 0 ? (
        <p className="text-xs text-neutral-500 dark:text-neutral-400">
          {data.notFollowingBack.length === 0
            ? "Everyone you follow follows you back (or follower lists were not in the export)."
            : "No usernames match your filter."}
        </p>
      ) : (
        <div className="flex flex-wrap gap-2 max-h-60 overflow-y-auto pr-1">
          {filteredNotFollowingBack.map((u) => (
            <a
              key={u}
              href={`https://www.instagram.com/${u}/`}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 px-2.5 py-1 text-xs font-medium text-neutral-700 dark:text-neutral-300 hover:border-[#0095f6]/50 hover:text-[#0095f6] transition-colors"
            >
              @{u}
            </a>
          ))}
        </div>
      )}
    </Card>
  );
}
