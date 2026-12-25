"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  BarChart2,
  Bookmark,
  Heart,
  MessageCircle,
  Send,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useWrapped } from "@/hooks/useWrapped";
import type { VideoDesignId } from "@/lib/export/mediaExport";
import { formatCompactCount } from "@/lib/formatters";
import {
  checkUsernamePublishedCached,
  invalidateReelsClientCache,
  setUsernamePublishedCache,
} from "@/lib/reels/clientCache";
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
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [hasPublishedReel, setHasPublishedReel] = useState(false);
  const [deletingData, setDeletingData] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const tokenStorageKey = `instawrapped-reel-token:${data.username
    .trim()
    .replace(/^@+/, "")
    .toLowerCase()}`;

  useEffect(() => {
    if (!confirmDeleteOpen || isDemo) return;
    setDeleteError(null);
    let cancelled = false;
    let hasToken = false;
    try {
      hasToken = Boolean(localStorage.getItem(tokenStorageKey));
    } catch {
      hasToken = false;
    }
    setHasPublishedReel(hasToken);
    checkUsernamePublishedCached(data.username)
      .then((exists) => {
        if (!cancelled) setHasPublishedReel(exists && hasToken);
      })
      .catch(() => {
        if (!cancelled) setHasPublishedReel(hasToken);
      });
    return () => {
      cancelled = true;
    };
  }, [confirmDeleteOpen, data.username, isDemo, tokenStorageKey]);

  const handleConfirmDelete = async () => {
    setDeletingData(true);
    setDeleteError(null);
    try {
      let token: string | null = null;
      try {
        token = localStorage.getItem(tokenStorageKey);
      } catch {
        token = null;
      }
      if (token) {
        const res = await fetch("/api/reels", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            username: data.username,
            deleteToken: token,
          }),
        });
        if (!res.ok && res.status !== 404) {
          const payload = (await res.json().catch(() => ({}))) as {
            error?: string;
          };
          setDeleteError(
            payload.error ||
              "Could not unpublish your Reel right now. Please try again."
          );
          return;
        }
        invalidateReelsClientCache();
        setUsernamePublishedCache(data.username, false);
        try {
          localStorage.removeItem(tokenStorageKey);
        } catch {
          // ignore
        }
      }
      setConfirmDeleteOpen(false);
      onReset();
    } catch {
      setDeleteError(
        "Network error while unpublishing your Reel. Please try again."
      );
    } finally {
      setDeletingData(false);
    }
  };

  if (!characterRevealed) {
    return <ScratchCard data={data} />;
  }

  return (
    <section className="space-y-6">
      {/* Scratch Card at the very top */}
      <ScratchCard data={data} />

      {/* Overall Summary Poster CTA Card (before Wrapped Video) */}
      <div className="rounded-2xl border border-[#dbdbdb] dark:border-[#262626] bg-white dark:bg-[#121212] px-4 py-3.5 sm:px-5 sm:py-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="space-y-0.5">
            <p className="text-sm font-semibold text-[#262626] dark:text-[#f5f5f5]">
              Overall Summary Poster
            </p>
            <p className="text-xs text-[#737373] dark:text-[#a8a8a8]">
              Generate a full editorial Wrapped poster with your profile photo, key stats, and Instagram era.
            </p>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <Link
              href={
                isDemo
                  ? "/demo-report/summary"
                  : "/my-wrap/summary"
              }
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-[#dbdbdb] dark:border-[#363636] bg-[#fafafa] dark:bg-[#1a1a1a] px-4 text-sm font-semibold text-[#262626] dark:text-[#f5f5f5] hover:bg-[#efefef] dark:hover:bg-[#222222] transition-colors whitespace-nowrap"
            >
              <Sparkles className="h-4 w-4 text-[#0095f6]" />
              <span>Create Summary Poster</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>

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
                href={isDemo ? "/demo-report/details" : "/my-wrap/details"}
                className="flex items-center gap-1.5 text-xs font-semibold"
              >
                <MessageCircle className="h-6 w-6" />
                <span>{formatCompactCount(data.commentsCount)}</span>
              </Link>
              <Link
                href={isDemo ? "/demo-report/details" : "/my-wrap/details"}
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
              href={isDemo ? "/demo-report/details" : "/my-wrap/details"}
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
              onClick={() => setConfirmDeleteOpen(true)}
              className="inline-flex h-9 w-full sm:w-auto items-center justify-center gap-1.5 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50/50 dark:bg-red-950/20 px-3.5 text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-100/70 dark:hover:bg-red-950/40 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Delete My Data</span>
            </button>
          </div>
        )}
      </div>

      {/* Delete My Data Confirmation Modal */}
      {confirmDeleteOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-xs"
          onClick={() => !deletingData && setConfirmDeleteOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl border border-[#dbdbdb] dark:border-[#262626] bg-white dark:bg-[#1a1a1a] p-5 shadow-2xl space-y-4"
          >
            <div className="space-y-1.5">
              <h3 className="text-base font-bold text-[#262626] dark:text-[#f5f5f5]">
                {hasPublishedReel
                  ? "Delete Data & Unpublish Reel?"
                  : "Delete Your Local Data?"}
              </h3>
              <p className="text-xs leading-relaxed text-[#525252] dark:text-[#b3b3b3]">
                {hasPublishedReel
                  ? `This will remove your saved Wrap from this device and unpublish @${data.username}'s Reel from Wrapped Reels.`
                  : "This will permanently remove your saved Wrap from this device. You can re-upload your export anytime."}
              </p>
              {deleteError && (
                <p className="text-xs font-medium text-red-600 dark:text-red-400">
                  {deleteError}
                </p>
              )}
            </div>

            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={deletingData}
                onClick={() => setConfirmDeleteOpen(false)}
                className="inline-flex h-9 items-center justify-center rounded-xl border border-[#dbdbdb] dark:border-[#363636] bg-white dark:bg-[#222222] px-3.5 text-xs font-semibold text-[#262626] dark:text-[#f5f5f5] hover:bg-[#fafafa] dark:hover:bg-[#2a2a2a] transition-colors cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deletingData}
                onClick={handleConfirmDelete}
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-red-600 px-3.5 text-xs font-semibold text-white hover:bg-red-700 transition-colors cursor-pointer disabled:opacity-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>
                  {deletingData
                    ? "Deleting..."
                    : hasPublishedReel
                      ? "Delete & Unpublish"
                      : "Delete My Data"}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
