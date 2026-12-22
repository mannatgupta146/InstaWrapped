"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Eye, EyeOff } from "lucide-react";
import { Button } from "@/components";
import { VIDEO_DESIGNS, type VideoDesignId } from "@/lib/export/mediaExport";
import type { WrappedReportData } from "@/types";

interface ShareToReelsCardProps {
  data: WrappedReportData;
}

export function ShareToReelsCard({ data }: ShareToReelsCardProps) {
  const [selectedDesign, setSelectedDesign] = useState<VideoDesignId>("abyss");
  const [hideNamesInVideo, setHideNamesInVideo] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [shared, setShared] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleShare = async () => {
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/reels", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          designId: selectedDesign,
          ratio: "9:16",
          hideNamesInVideo,
          report: data,
        }),
      });
      if (!res.ok) {
        throw new Error("Could not share Reel.");
      }
      setShared(true);
    } catch {
      setErrorMsg("Unable to share right now. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="rounded-2xl border border-[#dbdbdb] dark:border-[#262626] bg-white dark:bg-[#121212] px-4 py-3.5 sm:px-5 sm:py-4 space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="space-y-0.5">
          <p className="text-sm font-semibold text-[#262626] dark:text-[#f5f5f5]">
            Publish to Wrapped Reels?
          </p>
          <p className="text-xs text-[#737373] dark:text-[#a8a8a8]">
            {shared
              ? `Published to Reels as @${data.username}.`
              : `Optional: share your Wrapped video publicly as @${data.username} with your chosen template.`}
          </p>
          {errorMsg && (
            <p className="text-xs font-medium text-red-500">{errorMsg}</p>
          )}
        </div>

        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 shrink-0">
          {!shared ? (
            <>
              <select
                aria-label="Choose Reels template"
                value={selectedDesign}
                onChange={(e) =>
                  setSelectedDesign(e.target.value as VideoDesignId)
                }
                className="h-10 rounded-xl border border-[#dbdbdb] dark:border-[#262626] bg-[#fafafa] dark:bg-[#1a1a1a] px-3 text-xs font-semibold text-[#262626] dark:text-[#f5f5f5] focus:outline-none"
              >
                {VIDEO_DESIGNS.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => setHideNamesInVideo((v) => !v)}
                className={`inline-flex h-10 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  hideNamesInVideo
                    ? "border-[#0095f6] bg-[#0095f6]/10 text-[#0095f6]"
                    : "border-[#dbdbdb] dark:border-[#262626] bg-[#fafafa] dark:bg-[#1a1a1a] text-[#525252] dark:text-[#d4d4d4]"
                }`}
                title="Hide friend and chat names inside the video while keeping your @username"
              >
                {hideNamesInVideo ? (
                  <>
                    <EyeOff className="h-3.5 w-3.5" />
                    <span>Names Hidden in Video</span>
                  </>
                ) : (
                  <>
                    <Eye className="h-3.5 w-3.5" />
                    <span>Hide Names in Video</span>
                  </>
                )}
              </button>
              <Button
                type="button"
                size="sm"
                disabled={submitting}
                onClick={handleShare}
                className="h-10 rounded-xl px-4 text-sm font-semibold whitespace-nowrap"
              >
                {submitting ? "Publishing..." : "Publish to Reels"}
              </Button>
            </>
          ) : (
            <Link
              href="/reels"
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#efefef] dark:bg-[#262626] px-4 text-sm font-semibold text-[#262626] dark:text-[#f5f5f5] hover:bg-[#e5e5e5] dark:hover:bg-[#333333] transition-colors whitespace-nowrap"
            >
              <Check className="h-4 w-4 text-emerald-500" />
              <span>View in Reels</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
