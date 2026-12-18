"use client";

import React, { useMemo, useState } from "react";
import { Check, Copy, ExternalLink, Search } from "lucide-react";
import { Button, Card, SectionHeader } from "@/components";
import { formatCount } from "@/lib/formatters";
import type { ConnectionDetail, WrappedReportData } from "@/types";

export function ConnectionsSection({ data }: { data: WrappedReportData }) {
  const [filter, setFilter] = useState("");
  const [sortBy, setSortBy] = useState<"az" | "newest">("newest");
  const [copied, setCopied] = useState(false);

  const items: ConnectionDetail[] = useMemo(() => {
    if (data.notFollowingBackDetails && data.notFollowingBackDetails.length > 0) {
      return data.notFollowingBackDetails;
    }
    return data.notFollowingBack.map((username) => ({ username }));
  }, [data.notFollowingBack, data.notFollowingBackDetails]);

  const filtered = useMemo(() => {
    const q = filter.trim().toLowerCase();
    const list = q
      ? items.filter((item) => item.username.toLowerCase().includes(q))
      : [...items];

    if (sortBy === "newest") {
      list.sort((a, b) => (b.ts ?? 0) - (a.ts ?? 0));
    } else {
      list.sort((a, b) => a.username.localeCompare(b.username));
    }
    return list;
  }, [items, filter, sortBy]);

  const handleCopy = async () => {
    const text = filtered.map((i) => `@${i.username}`).join("\n");
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <Card className="space-y-4">
      <div className="flex flex-col gap-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <SectionHeader
            title={`Not Following You Back (${formatCount(items.length)})`}
            subtitle="Accounts in your export's following list that do not appear in your export's followers list (deleted accounts excluded)."
          />
          <div className="flex items-center gap-1.5 shrink-0">
            <Button
              type="button"
              variant={sortBy === "newest" ? "primary" : "secondary"}
              size="sm"
              onClick={() => setSortBy("newest")}
            >
              Newest
            </Button>
            <Button
              type="button"
              variant={sortBy === "az" ? "primary" : "secondary"}
              size="sm"
              onClick={() => setSortBy("az")}
            >
              A-Z
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={handleCopy}
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-500" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Copy
                </>
              )}
            </Button>
          </div>
        </div>

        <div className="relative w-full sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#737373] dark:text-[#a8a8a8]" />
          <input
            type="text"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Filter usernames..."
            className="w-full rounded-lg bg-[#efefef] dark:bg-[#262626] py-2 pl-8 pr-3 text-xs text-[#262626] dark:text-[#f5f5f5] placeholder:text-[#737373] dark:placeholder:text-[#a8a8a8] focus:outline-none focus:ring-2 focus:ring-[#0095f6]/40"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <p className="text-xs text-[#737373] dark:text-[#a8a8a8]">
          {items.length === 0
            ? "Everyone you follow follows you back (or follower lists were not in the export)."
            : "No usernames match your filter."}
        </p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-96 overflow-y-auto pr-1">
          {filtered.map((item) => {
            const initials = item.username.replace(/[^a-zA-Z0-9]/g, "").slice(0, 2).toUpperCase() || "IG";
            return (
              <a
                key={item.username}
                href={`https://www.instagram.com/${item.username}/`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between gap-3 rounded-xl border border-[#dbdbdb] dark:border-[#262626] bg-[#fafafa] dark:bg-[#121212] px-3 py-2.5 hover:border-[#0095f6]/60 transition-colors"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#efefef] dark:bg-[#262626] text-[11px] font-bold text-[#262626] dark:text-[#f5f5f5]">
                    {initials}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-[#262626] dark:text-[#f5f5f5]">
                      @{item.username}
                    </p>
                    <p className="truncate text-[11px] text-[#737373] dark:text-[#a8a8a8]">
                      {item.followedAt ? `Followed ${item.followedAt}` : "Instagram Account"}
                    </p>
                  </div>
                </div>
                <ExternalLink className="h-3.5 w-3.5 shrink-0 text-[#737373] dark:text-[#a8a8a8]" />
              </a>
            );
          })}
        </div>
      )}
    </Card>
  );
}
