"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  BarChart2,
  Bookmark,
  Heart,
  MessageCircle,
  Send,
  Trash2,
} from "lucide-react";
import { useWrapped } from "@/hooks/useWrapped";
import type { VideoDesignId } from "@/lib/export/mediaExport";
import { formatCompactCount } from "@/lib/formatters";
import type { WrappedReportData } from "@/types";
import { ScratchCard } from "./ScratchCard";
import { ShareToReelsCard } from "./ShareToReelsCard";
import { StoryDeck } from "./StoryDeck";

interface WrappedReportProps {
  data: WrappedReportData;
  onReset: () => void;
  isDemo?: boolean;
}

export function WrappedReport({
  data,
  onReset,
  isDemo = false,
}: WrappedReportProps) {
  const { characterRevealed, persistOnDevice, setPersistOnDevice } =
    useWrapped();
  const [designId, setDesignId] = useState<VideoDesignId>("editorial");
  const [liked, setLiked] = useState(true);
  const [saved, setSaved] = useState(false);

  if (!characterRevealed) {
    return <ScratchCard data={data} />;
  }

  return (
    <section className="space-y-6">
      {/* Scratch Card at the very top */}
      <ScratchCard data={data} />

      {/* Story Slides + Post Action Bar */}
      <div className="w-full space-y-3">
        <StoryDeck data={data} designId={designId} onDesignChange={setDesignId} />

        <div className="space-y-2 px-1">
          <div className="flex items-center justify-between text-[#262626] dark:text-[#f5f5f5]">
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => setLiked((v) => !v)}
                className="flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
              >
                <Heart
                  className={`h-6 w-6 transition-colors ${
                    liked ? "fill-red-500 text-red-500" : ""
                  }`}
                />
                <span>
                  {formatCompactCount(data.likesCount + (liked ? 1 : 0))}
                </span>
              </button>
              <Link
                href={isDemo ? "/demo/report/details" : "/my-wrap/details"}
                className="flex items-center gap-1.5 text-xs font-semibold"
              >
                <MessageCircle className="h-6 w-6" />
                <span>{formatCompactCount(data.commentsCount)}</span>
              </Link>
              <Link
                href={isDemo ? "/demo/report/details" : "/my-wrap/details"}
                className="flex items-center gap-1.5 text-xs font-semibold"
              >
                <Send className="h-6 w-6" />
                <span>{formatCompactCount(data.messagesCount)}</span>
              </Link>
            </div>

            <button
              type="button"
              onClick={() => setSaved((v) => !v)}
              aria-label="Save report"
              className="cursor-pointer"
            >
              <Bookmark className={`h-6 w-6 ${saved ? "fill-current" : ""}`} />
            </button>
          </div>

          <p className="text-sm leading-snug text-[#262626] dark:text-[#f5f5f5]">
            <span className="inline-flex items-center gap-1 font-semibold mr-1.5">
              {data.username}
              <BadgeCheck className="h-3.5 w-3.5 text-[#0095f6]" />
            </span>
            <span>
              {data.persona.title}, {data.persona.description}
            </span>
          </p>
        </div>
      </div>

      {/* Opt-in Anonymous Share to Reels (disabled on demo) */}
      {!isDemo && <ShareToReelsCard data={data} designId={designId} />}

      {/* Bottom Actions Card: Detailed Stats CTA + Local Data Controls */}
      <div className="rounded-2xl border border-[#dbdbdb] dark:border-[#262626] bg-white dark:bg-[#121212] px-4 py-3.5 sm:px-5 sm:py-4 space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="space-y-0.5">
            <p className="text-sm font-semibold text-[#262626] dark:text-[#f5f5f5]">
              Full Breakdown &amp; Rankings
            </p>
            <p className="text-[13px] text-[#525252] dark:text-[#b3b3b3]">
              Inspect every stat, creator ranking, and activity trend.
            </p>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <Link
              href={isDemo ? "/demo/report/details" : "/my-wrap/details"}
              className="inline-flex h-10 w-full sm:w-auto items-center justify-center gap-2 rounded-xl ig-gradient px-4 text-sm font-semibold text-white shadow-sm transition-opacity hover:opacity-95 whitespace-nowrap"
            >
              <BarChart2 className="h-4 w-4" />
              <span>Detailed Stats &amp; Rankings</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            {isDemo && (
              <button
                type="button"
                onClick={onReset}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-[#dbdbdb] dark:border-[#363636] bg-white dark:bg-[#1a1a1a] px-4 text-sm font-semibold text-[#262626] dark:text-[#f5f5f5] hover:bg-[#fafafa] dark:hover:bg-[#222222] transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>Exit Demo</span>
              </button>
            )}
          </div>
        </div>

        {!isDemo && (
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-t border-[#efefef] dark:border-[#262626] pt-3.5">
            <label className="flex items-center gap-3 cursor-pointer select-none">
              <button
                type="button"
                role="switch"
                aria-checked={persistOnDevice}
                onClick={() => setPersistOnDevice(!persistOnDevice)}
                className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                  persistOnDevice
                    ? "bg-[#0095f6]"
                    : "bg-[#d4d4d4] dark:bg-[#363636]"
                }`}
              >
                <span
                  className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-xs transition-transform ${
                    persistOnDevice ? "translate-x-4.5" : "translate-x-1"
                  }`}
                />
              </button>
              <span className="text-[13px] text-[#525252] dark:text-[#b3b3b3]">
                Remember on this device (auto-deletes after 7 days)
              </span>
            </label>

            <button
              type="button"
              onClick={onReset}
              className="inline-flex h-9 w-full sm:w-auto items-center justify-center gap-1.5 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50/50 dark:bg-red-950/20 px-3.5 text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-100/70 dark:hover:bg-red-950/40 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Delete My Data</span>
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
