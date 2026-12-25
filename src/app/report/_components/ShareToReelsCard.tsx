"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, ShieldCheck, Trash2 } from "lucide-react";
import { Button } from "@/components";
import { VIDEO_DESIGNS, type VideoDesignId } from "@/lib/export/mediaExport";
import {
  checkUsernamePublishedCached,
  invalidateReelsClientCache,
  setUsernamePublishedCache,
} from "@/lib/reels/clientCache";
import type { WrappedReportData } from "@/types";

interface ShareToReelsCardProps {
  data: WrappedReportData;
  designId: VideoDesignId;
}

export function ShareToReelsCard({ data, designId }: ShareToReelsCardProps) {
  const [hideNamesInVideo, setHideNamesInVideo] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [unpublishing, setUnpublishing] = useState(false);
  const [shared, setShared] = useState(false);
  const [alreadyPublished, setAlreadyPublished] = useState(false);
  const [deleteToken, setDeleteToken] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const tokenStorageKey = `instawrapped-reel-token:${data.username
    .trim()
    .replace(/^@+/, "")
    .toLowerCase()}`;

  const activeDesignLabel =
    VIDEO_DESIGNS.find((d) => d.id === designId)?.label ?? designId;

  useEffect(() => {
    try {
      const savedToken = localStorage.getItem(tokenStorageKey);
      setDeleteToken(savedToken);
    } catch {
      setDeleteToken(null);
    }
  }, [tokenStorageKey]);

  useEffect(() => {
    let cancelled = false;
    if (!data.username) return;
    checkUsernamePublishedCached(data.username)
      .then((exists) => {
        if (!cancelled && exists) {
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
      const compactReport: WrappedReportData = {
        mode: "export",
        username: data.username,
        fullName: data.fullName,
        latestYear: data.latestYear,
        filesParsed: data.filesParsed,
        mediaSkipped: data.mediaSkipped,
        followersCount: data.followersCount,
        followingCount: data.followingCount,
        mutualsCount: data.mutualsCount,
        notFollowingBack: [],
        notFollowingBackCount:
          data.notFollowingBackCount ?? data.notFollowingBack.length,
        fans: [],
        fansCount: data.fansCount ?? data.fans.length,
        likesCount: data.likesCount,
        postLikesCount: data.postLikesCount,
        commentLikesCount: data.commentLikesCount,
        savedCount: data.savedCount,
        commentsCount: data.commentsCount,
        storyInteractionsCount: data.storyInteractionsCount,
        messagesCount: data.messagesCount,
        messagesSent: data.messagesSent,
        messagesReceived: data.messagesReceived,
        conversationsCount: data.conversationsCount,
        searchesCount: data.searchesCount,
        accountSearchesCount: data.accountSearchesCount,
        keywordSearchesCount: data.keywordSearchesCount,
        topLikedCreators: data.topLikedCreators.slice(0, 10),
        topCommentedCreators: data.topCommentedCreators.slice(0, 10),
        topSavedCreators: data.topSavedCreators.slice(0, 10),
        topConversations: data.topConversations.slice(0, 10),
        topSearches: data.topSearches.slice(0, 10),
        persona: data.persona,
      };

      const res = await fetch("/api/reels", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          designId,
          ratio: "9:16",
          hideNamesInVideo,
          report: compactReport,
        }),
      });
      const payload = (await res.json().catch(() => ({}))) as {
        error?: string;
        code?: string;
        deleteToken?: string;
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
      if (payload.deleteToken) {
        setDeleteToken(payload.deleteToken);
        try {
          localStorage.setItem(tokenStorageKey, payload.deleteToken);
        } catch {
          // ignore storage errors
        }
      }
      setShared(true);
      invalidateReelsClientCache();
      setUsernamePublishedCache(data.username, true);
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

  const handleUnpublish = async () => {
    if (!deleteToken) return;
    setUnpublishing(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/reels", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: data.username,
          deleteToken,
        }),
      });
      const payload = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok && res.status !== 404) {
        throw new Error(payload.error || "Could not unpublish Reel.");
      }
      setDeleteToken(null);
      setShared(false);
      setAlreadyPublished(false);
      invalidateReelsClientCache();
      setUsernamePublishedCache(data.username, false);
      try {
        localStorage.removeItem(tokenStorageKey);
      } catch {
        // ignore storage errors
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Could not unpublish right now."
      );
    } finally {
      setUnpublishing(false);
    }
  };

  const isDone = shared || alreadyPublished;

  return (
    <div className="rounded-2xl border border-[#dbdbdb] dark:border-[#262626] bg-white dark:bg-[#121212] px-4 py-3.5 sm:px-5 sm:py-4 space-y-3.5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="space-y-1">
          <p className="text-sm font-semibold text-[#262626] dark:text-[#f5f5f5]">
            {isDone ? "Published to Wrapped Reels" : "Publish to Wrapped Reels?"}
          </p>
          <p className="text-[13px] leading-relaxed text-[#525252] dark:text-[#b3b3b3]">
            {isDone ? (
              <>
                Live on Reels as{" "}
                <span className="font-semibold text-[#262626] dark:text-[#f5f5f5]">
                  @{data.username}
                </span>{" "}
                using{" "}
                <span className="font-semibold text-[#262626] dark:text-[#f5f5f5]">
                  {activeDesignLabel}
                </span>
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
              <span>View in Reels</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          )}
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-xl border border-red-500/20 bg-red-500/10 px-3.5 py-2.5 text-xs font-medium text-red-600 dark:text-red-400">
          {errorMsg}
        </div>
      )}

      <div className="border-t border-[#efefef] dark:border-[#262626] pt-3.5 select-none">
        {!isDone ? (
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
        ) : (
          <div className="flex min-h-6 items-center justify-between gap-3">
            <span className="inline-flex items-center gap-1.5 text-xs sm:text-[13px] text-[#525252] dark:text-[#b3b3b3]">
              <ShieldCheck className="h-4 w-4 text-emerald-500 shrink-0" />
              <span>
                {hideNamesInVideo
                  ? "Friend & chat names hidden"
                  : "Public creator names enabled"}
              </span>
            </span>
            {deleteToken && (
              <button
                type="button"
                disabled={unpublishing}
                onClick={handleUnpublish}
                className="inline-flex h-8 items-center justify-center gap-1.5 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50/60 dark:bg-red-950/20 px-3 text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-100/70 dark:hover:bg-red-950/40 transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>{unpublishing ? "Removing..." : "Unpublish"}</span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
