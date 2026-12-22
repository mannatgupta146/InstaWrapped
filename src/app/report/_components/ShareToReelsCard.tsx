"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, ShieldCheck } from "lucide-react";
import { Button } from "@/components";
import { VIDEO_DESIGNS, type VideoDesignId } from "@/lib/export/mediaExport";
import type { WrappedReportData } from "@/types";

interface ShareToReelsCardProps {
  data: WrappedReportData;
  designId: VideoDesignId;
}

export function ShareToReelsCard({ data, designId }: ShareToReelsCardProps) {
  const [hideNamesInVideo, setHideNamesInVideo] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [shared, setShared] = useState(false);
  const [alreadyPublished, setAlreadyPublished] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const activeDesignLabel =
    VIDEO_DESIGNS.find((d) => d.id === designId)?.label ?? designId;

  useEffect(() => {
    let cancelled = false;
    if (!data.username) return;
    fetch(`/api/reels?checkUsername=${encodeURIComponent(data.username)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((json: { exists?: boolean } | null) => {
        if (!cancelled && json?.exists) {
          setAlreadyPublished(true);
        }
      })
      .catch(() => {
        // ignore precheck failure; POST also enforces uniqueness
      });
    return () => {
      cancelled = true;
    };
  }, [data.username]);

  const handleShare = async () => {
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/reels", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          designId,
          ratio: "9:16",
          hideNamesInVideo,
          report: data,
        }),
      });
      const payload = (await res.json().catch(() => ({}))) as {
        error?: string;
        code?: string;
      };
      if (res.status === 409 || payload.code === "ALREADY_PUBLISHED") {
        setAlreadyPublished(true);
        setErrorMsg(
          payload.error ??
            `A Wrapped Reel for @${data.username} is already published.`
        );
        return;
      }
      if (!res.ok) {
        throw new Error(payload.error || "Could not share Reel.");
      }
      setShared(true);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Unable to share right now. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const isDone = shared || alreadyPublished;

  return (
    <div className="rounded-2xl border border-[#dbdbdb] dark:border-[#262626] bg-white dark:bg-[#121212] px-4 py-3.5 sm:px-5 sm:py-4 space-y-3.5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="space-y-1">
          <p className="text-sm font-semibold text-[#262626] dark:text-[#f5f5f5]">
            Publish to Wrapped Reels?
          </p>
          <p className="text-[13px] leading-relaxed text-[#525252] dark:text-[#b3b3b3]">
            {shared ? (
              <>
                Published to Reels as{" "}
                <span className="font-semibold text-[#262626] dark:text-[#f5f5f5]">
                  @{data.username}
                </span>{" "}
                with{" "}
                <span className="font-semibold text-[#262626] dark:text-[#f5f5f5]">
                  {activeDesignLabel}
                </span>
                .
              </>
            ) : alreadyPublished ? (
              <>
                A Wrapped Reel for{" "}
                <span className="font-semibold text-[#262626] dark:text-[#f5f5f5]">
                  @{data.username}
                </span>{" "}
                is already published in Reels.
              </>
            ) : (
              <>
                Share publicly as{" "}
                <span className="font-semibold text-[#262626] dark:text-[#f5f5f5]">
                  @{data.username}
                </span>{" "}
                using{" "}
                <span className="font-semibold text-[#262626] dark:text-[#f5f5f5]">
                  {activeDesignLabel}
                </span>
              </>
            )}
          </p>
          {errorMsg && (
            <p className="text-[13px] font-medium text-amber-600 dark:text-amber-400">
              {errorMsg}
            </p>
          )}
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {!isDone ? (
            <Button
              type="button"
              size="sm"
              disabled={submitting}
              onClick={handleShare}
              className="h-10 w-full sm:w-auto rounded-xl px-4 text-sm font-semibold whitespace-nowrap"
            >
              {submitting ? "Publishing..." : "Publish to Reels"}
            </Button>
          ) : (
            <Link
              href="/reels"
              className="inline-flex h-10 w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-[#efefef] dark:bg-[#262626] px-4 text-sm font-semibold text-[#262626] dark:text-[#f5f5f5] hover:bg-[#e5e5e5] dark:hover:bg-[#333333] transition-colors whitespace-nowrap"
            >
              <Check className="h-4 w-4 text-emerald-500" />
              <span>
                {alreadyPublished && !shared ? "Already in Reels" : "View in Reels"}
              </span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          )}
        </div>
      </div>

      {!isDone && (
        <div className="border-t border-[#efefef] dark:border-[#262626] pt-3.5 select-none">
          <button
            type="button"
            role="switch"
            aria-checked={hideNamesInVideo}
            onClick={() => setHideNamesInVideo((v) => !v)}
            className="flex w-full min-w-0 min-h-6 items-center gap-2 text-left cursor-pointer select-none"
          >
            <span
              className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                hideNamesInVideo
                  ? "bg-[#0095f6]"
                  : "bg-[#d4d4d4] dark:bg-[#363636]"
              }`}
            >
              <span
                className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-xs transition-transform ${
                  hideNamesInVideo ? "translate-x-4.5" : "translate-x-1"
                }`}
              />
            </span>
            <span className="text-xs sm:text-[13px] text-[#525252] dark:text-[#b3b3b3] whitespace-nowrap">
              <span className="sm:hidden">Hide names</span>
              <span className="hidden sm:inline">Hide friend &amp; chat names in video</span>
            </span>
            {hideNamesInVideo && (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-emerald-500/10 px-1.5 py-0.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                <ShieldCheck className="h-3 w-3" />
                Recommended
              </span>
            )}
          </button>
        </div>
      )}
    </div>
  );
}
