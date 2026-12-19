"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Calendar,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Copy,
  ExternalLink,
  Heart,
  Layers,
  Lock,
  MessageCircle,
  Play,
  TrendingUp,
  UploadCloud,
  X,
} from "lucide-react";
import { Button, Card } from "@/components";
import { formatCount } from "@/lib/formatters";
import type { PublicProfileData } from "@/types";

interface PublicProfileReportProps {
  profile: PublicProfileData;
  onReset: () => void;
}

function getInitials(username: string): string {
  const clean = username.replace(/^[_.\s]+/, "");
  return (clean.slice(0, 2) || username.slice(0, 2) || "IG").toUpperCase();
}

export function PublicProfileReport({
  profile,
  onReset,
}: PublicProfileReportProps) {
  const [showAllPosts, setShowAllPosts] = useState(false);
  const [sortBy, setSortBy] = useState<"latest" | "likes">("latest");
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  const postInsights = useMemo(() => {
    const posts = profile.postsAnalyzed;
    if (posts.length === 0) return null;

    const totalLikes = posts.reduce((sum, p) => sum + p.likes, 0);
    const totalComments = posts.reduce((sum, p) => sum + p.comments, 0);
    const avgLikes = Math.round(totalLikes / posts.length);
    const avgComments = Math.round(totalComments / posts.length);

    const engagementRate =
      profile.followers && profile.followers > 0
        ? (((avgLikes + avgComments) / profile.followers) * 100).toFixed(2)
        : null;

    const typeCounts = new Map<string, number>();
    let topPostTs = posts[0].ts;
    let topPostLikes = posts[0].likes;

    for (const p of posts) {
      typeCounts.set(p.type, (typeCounts.get(p.type) ?? 0) + 1);
      if (p.likes > topPostLikes) {
        topPostLikes = p.likes;
        topPostTs = p.ts;
      }
    }

    let topFormat = posts[0].type as string;
    let topFormatCount = 0;
    for (const [type, count] of typeCounts.entries()) {
      if (count > topFormatCount) {
        topFormatCount = count;
        topFormat = type;
      }
    }

    return {
      avgLikes,
      avgComments,
      engagementRate,
      topFormat,
      topPostTs,
      topPostLikes,
    };
  }, [profile.postsAnalyzed, profile.followers]);

  const sortedPosts = useMemo(() => {
    const list = [...profile.postsAnalyzed];
    if (sortBy === "likes") {
      list.sort((a, b) => b.likes - a.likes);
    }
    return list;
  }, [profile.postsAnalyzed, sortBy]);

  const visiblePosts = showAllPosts ? sortedPosts : sortedPosts.slice(0, 6);
  const selectedPost =
    selectedIndex !== null ? visiblePosts[selectedIndex] ?? null : null;

  useEffect(() => {
    if (selectedIndex === null) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSelectedIndex(null);
      } else if (e.key === "ArrowRight") {
        setSelectedIndex((prev) =>
          prev === null ? null : (prev + 1) % visiblePosts.length
        );
      } else if (e.key === "ArrowLeft") {
        setSelectedIndex((prev) =>
          prev === null
            ? null
            : (prev - 1 + visiblePosts.length) % visiblePosts.length
        );
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [selectedIndex, visiblePosts.length]);

  const displayUrl = profile.externalUrl
    ? profile.externalUrl.replace(/^https?:\/\/(www\.)?/i, "").replace(/\/$/, "")
    : "";

  return (
    <Card className="space-y-5">
      {/* Top Profile Header */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-3.5 min-w-0">
          <div className="ig-gradient h-14 w-14 shrink-0 rounded-full p-0.5">
            <div className="flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-white dark:bg-[#121212] text-sm font-bold text-[#262626] dark:text-[#e0e0e0]">
              {profile.profilePicUrl && !avatarFailed ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={`/api/image?url=${encodeURIComponent(profile.profilePicUrl)}`}
                  alt={`@${profile.username}`}
                  className="h-full w-full object-cover"
                  onError={() => setAvatarFailed(true)}
                />
              ) : (
                getInitials(profile.username)
              )}
            </div>
          </div>

          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg sm:text-xl font-bold text-[#262626] dark:text-[#e0e0e0] truncate">
                @{profile.username}
              </h2>
              {profile.isVerified && (
                <BadgeCheck className="h-4.5 w-4.5 shrink-0 text-[#0095f6]" />
              )}
              {profile.isPrivate && (
                <span className="inline-flex items-center gap-1 rounded-full border border-[#dbdbdb] dark:border-[#262626] bg-[#fafafa] dark:bg-[#121212] px-2.5 py-0.5 text-[11px] font-medium text-[#737373] dark:text-[#a8a8a8]">
                  <Lock className="h-3 w-3" />
                  Private
                </span>
              )}
            </div>

            {profile.fullName && (
              <p className="text-sm font-semibold text-[#262626] dark:text-[#d4d4d8]">
                {profile.fullName}
              </p>
            )}
            {profile.category && (
              <p className="text-xs text-[#737373] dark:text-[#a8a8a8]">
                {profile.category}
              </p>
            )}
          </div>
        </div>

        <Button
          variant="secondary"
          size="sm"
          onClick={onReset}
          className="shrink-0 whitespace-nowrap"
        >
          <X className="h-3.5 w-3.5" />
          Clear
        </Button>
      </div>

      {/* Bio & Link */}
      {(profile.bio || profile.externalUrl) && (
        <div className="space-y-1.5 border-t border-[#efefef] dark:border-[#262626] pt-3.5">
          {profile.bio && (
            <p className="text-xs sm:text-sm text-[#525252] dark:text-[#a8a8a8] whitespace-pre-line leading-relaxed max-w-xl">
              {profile.bio}
            </p>
          )}
          {profile.externalUrl && (
            <a
              href={profile.externalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#0095f6] hover:underline"
            >
              <span className="truncate max-w-xs sm:max-w-md">
                {displayUrl}
              </span>
              <ExternalLink className="h-3 w-3 shrink-0" />
            </a>
          )}
        </div>
      )}

      {/* Unified Account Overview Bar */}
      <div className="grid grid-cols-3 divide-x divide-[#efefef] dark:divide-[#262626] rounded-xl border border-[#efefef] dark:border-[#262626] bg-[#fafafa] dark:bg-[#121212]">
        {[
          { label: "Posts", value: profile.posts },
          { label: "Followers", value: profile.followers },
          { label: "Following", value: profile.following },
        ].map((stat) => (
          <div key={stat.label} className="px-3 py-3.5 text-center">
            <p className="text-base sm:text-xl font-bold text-[#262626] dark:text-[#e0e0e0] tabular-nums">
              {formatCount(stat.value)}
            </p>
            <p className="text-xs text-[#737373] dark:text-[#a8a8a8]">
              {stat.label}
            </p>
          </div>
        ))}
      </div>

      {/* Recent Public Activity & Posts (when public) */}
      {postInsights && profile.postsAnalyzed.length > 0 && (
        <div className="space-y-5 border-t border-[#efefef] dark:border-[#262626] pt-4">
          {/* Unified Engagement Summary */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#737373] dark:text-[#a8a8a8]">
                Recent Performance
              </h3>
              <span className="text-[11px] text-[#737373] dark:text-[#a8a8a8]">
                Last {profile.postsAnalyzed.length} posts
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#efefef] dark:divide-[#262626] rounded-xl border border-[#efefef] dark:border-[#262626] bg-[#fafafa] dark:bg-[#121212]">
              <div className="p-3.5">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#737373] dark:text-[#a8a8a8]">
                  <Heart className="h-3.5 w-3.5 text-[#e1306c]" />
                  <span>Avg. Likes</span>
                </div>
                <p className="mt-1 text-base font-bold text-[#262626] dark:text-[#e0e0e0] tabular-nums">
                  {formatCount(postInsights.avgLikes)}
                </p>
              </div>

              <div className="p-3.5">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#737373] dark:text-[#a8a8a8]">
                  <MessageCircle className="h-3.5 w-3.5 text-[#0095f6]" />
                  <span>Avg. Comments</span>
                </div>
                <p className="mt-1 text-base font-bold text-[#262626] dark:text-[#e0e0e0] tabular-nums">
                  {formatCount(postInsights.avgComments)}
                </p>
              </div>

              <div className="p-3.5">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#737373] dark:text-[#a8a8a8]">
                  <TrendingUp className="h-3.5 w-3.5 text-[#10b981]" />
                  <span>Engagement</span>
                </div>
                <p className="mt-1 text-base font-bold text-[#262626] dark:text-[#e0e0e0] tabular-nums">
                  {postInsights.engagementRate
                    ? `${postInsights.engagementRate}%`
                    : "N/A"}
                </p>
              </div>

              <div className="p-3.5">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#737373] dark:text-[#a8a8a8]">
                  <Layers className="h-3.5 w-3.5 text-[#8b5cf6]" />
                  <span>Top Format</span>
                </div>
                <p className="mt-1 text-base font-bold text-[#262626] dark:text-[#e0e0e0]">
                  {postInsights.topFormat}
                </p>
              </div>
            </div>
          </div>

          {/* Recent Posts List */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[#262626] dark:text-[#e0e0e0]">
                Recent Public Posts ({profile.postsAnalyzed.length})
              </h3>

              <div className="inline-flex rounded-lg border border-[#dbdbdb] dark:border-[#262626] bg-[#fafafa] dark:bg-[#121212] p-0.5 text-[11px] font-semibold">
                <button
                  type="button"
                  onClick={() => setSortBy("latest")}
                  className={`rounded-md px-2.5 py-1 transition-colors cursor-pointer ${
                    sortBy === "latest"
                      ? "bg-white dark:bg-[#262626] text-[#262626] dark:text-[#e0e0e0] shadow-xs"
                      : "text-[#737373] dark:text-[#a8a8a8] hover:text-[#262626] dark:hover:text-[#e0e0e0]"
                  }`}
                >
                  Latest
                </button>
                <button
                  type="button"
                  onClick={() => setSortBy("likes")}
                  className={`rounded-md px-2.5 py-1 transition-colors cursor-pointer ${
                    sortBy === "likes"
                      ? "bg-white dark:bg-[#262626] text-[#262626] dark:text-[#e0e0e0] shadow-xs"
                      : "text-[#737373] dark:text-[#a8a8a8] hover:text-[#262626] dark:hover:text-[#e0e0e0]"
                  }`}
                >
                  Top Liked
                </button>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-1 sm:gap-1.5 overflow-hidden rounded-xl">
              {visiblePosts.map((post, i) => {
                const isTopPost =
                  post.ts === postInsights.topPostTs &&
                  post.likes === postInsights.topPostLikes;
                return (
                  <button
                    key={`${post.ts}-${i}`}
                    type="button"
                    onClick={() => setSelectedIndex(i)}
                    className="group relative aspect-4/5 w-full overflow-hidden bg-[#f4f4f5] dark:bg-[#0a0a0a] text-left cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0095f6]"
                  >
                    {post.thumbnailUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={`/api/image?url=${encodeURIComponent(post.thumbnailUrl)}`}
                        alt={`${post.type} on ${post.date}`}
                        className="h-full w-full object-cover object-[center_20%] transition-transform duration-300 group-hover:scale-[1.03]"
                        loading="lazy"
                      />
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center p-2 text-center text-[11px] text-[#737373] dark:text-[#a8a8a8]">
                        <span className="font-semibold">{post.type}</span>
                        <span className="text-[10px]">{post.date}</span>
                      </div>
                    )}

                    {/* Subtle format icon (top-right) */}
                    {post.type === "Carousel" && (
                      <span className="absolute top-2 right-2 drop-shadow-sm text-white">
                        <Copy className="h-4 w-4" />
                      </span>
                    )}
                    {post.type === "Video" && (
                      <span className="absolute top-2 right-2 drop-shadow-sm text-white">
                        <Play className="h-4 w-4 fill-white" />
                      </span>
                    )}

                    {/* Top Post pill (top-left) */}
                    {isTopPost && (
                      <span className="absolute top-2 left-2 rounded-full bg-[#e1306c] px-2 py-0.5 text-[10px] font-semibold text-white shadow-xs">
                        Top Post
                      </span>
                    )}

                    {/* Hover Overlay: Likes & Comments */}
                    <div className="absolute inset-0 flex items-center justify-center gap-4 bg-black/55 opacity-0 transition-opacity duration-200 group-hover:opacity-100">
                      <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-white tabular-nums">
                        <Heart className="h-4 w-4 fill-white" />
                        {formatCount(post.likes)}
                      </span>
                      <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-white tabular-nums">
                        <MessageCircle className="h-4 w-4 fill-white" />
                        {formatCount(post.comments)}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {profile.postsAnalyzed.length > 6 && (
              <div className="flex justify-center pt-1">
                <button
                  type="button"
                  onClick={() => setShowAllPosts((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#dbdbdb] dark:border-[#262626] bg-[#fafafa] dark:bg-[#121212] px-4 py-2 text-xs font-semibold text-[#262626] dark:text-[#e0e0e0] hover:bg-[#efefef] dark:hover:bg-[#1a1a1a] transition-colors cursor-pointer"
                >
                  {showAllPosts ? (
                    <>
                      <span>Show less</span>
                      <ChevronUp className="h-3.5 w-3.5" />
                    </>
                  ) : (
                    <>
                      <span>Show all {profile.postsAnalyzed.length} posts</span>
                      <ChevronDown className="h-3.5 w-3.5" />
                    </>
                  )}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Instagram-style Post Detail Modal */}
      {selectedPost && selectedIndex !== null && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 sm:p-6 backdrop-blur-xs"
          onClick={() => setSelectedIndex(null)}
        >
          <div
            className="relative grid w-full max-w-4xl overflow-hidden rounded-2xl border border-[#262626] bg-white dark:bg-[#121212] shadow-2xl md:grid-cols-[1.2fr_1fr] max-h-[90vh]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Left: Full Uncropped Image */}
            <div className="relative flex items-center justify-center bg-[#0a0a0a] min-h-65 max-h-[50vh] md:max-h-[85vh]">
              {selectedPost.thumbnailUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={`/api/image?url=${encodeURIComponent(selectedPost.thumbnailUrl)}`}
                  alt={`${selectedPost.type} on ${selectedPost.date}`}
                  className="max-h-[50vh] md:max-h-[85vh] w-full object-contain"
                />
              ) : (
                <div className="p-8 text-center text-sm text-[#a8a8a8]">
                  No preview available
                </div>
              )}

              {visiblePosts.length > 1 && (
                <>
                  <button
                    type="button"
                    aria-label="Previous post"
                    onClick={() =>
                      setSelectedIndex(
                        (selectedIndex - 1 + visiblePosts.length) %
                          visiblePosts.length
                      )
                    }
                    className="absolute left-2.5 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80 cursor-pointer"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next post"
                    onClick={() =>
                      setSelectedIndex((selectedIndex + 1) % visiblePosts.length)
                    }
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80 cursor-pointer"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </>
              )}
            </div>

            {/* Right: Smart Available Details (no fake comments) */}
            <div className="flex flex-col justify-between overflow-y-auto p-4 sm:p-5 space-y-4">
              <div className="space-y-4">
                {/* Modal Header */}
                <div className="flex items-center justify-between gap-3 border-b border-[#efefef] dark:border-[#262626] pb-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="ig-gradient h-9 w-9 shrink-0 rounded-full p-0.5">
                      <div className="flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-white dark:bg-[#121212] text-xs font-bold text-[#262626] dark:text-[#e0e0e0]">
                        {profile.profilePicUrl && !avatarFailed ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={`/api/image?url=${encodeURIComponent(profile.profilePicUrl)}`}
                            alt={`@${profile.username}`}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          getInitials(profile.username)
                        )}
                      </div>
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-sm font-bold text-[#262626] dark:text-[#e0e0e0] truncate">
                          @{profile.username}
                        </span>
                        {profile.isVerified && (
                          <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-[#0095f6]" />
                        )}
                      </div>
                      <p className="text-[11px] text-[#737373] dark:text-[#a8a8a8]">
                        {selectedPost.type} &bull; {selectedPost.date}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    aria-label="Close post details"
                    onClick={() => setSelectedIndex(null)}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#737373] hover:bg-[#efefef] dark:hover:bg-[#262626] cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {/* Caption */}
                <div className="space-y-1.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#737373] dark:text-[#a8a8a8]">
                    Caption
                  </p>
                  {selectedPost.caption ? (
                    <p className="text-xs sm:text-sm text-[#262626] dark:text-[#d4d4d8] whitespace-pre-line leading-relaxed max-h-40 overflow-y-auto">
                      {selectedPost.caption}
                    </p>
                  ) : (
                    <p className="text-xs text-[#a3a3a3] dark:text-[#525252] italic">
                      No caption provided
                    </p>
                  )}
                </div>

                {/* Available Post Metrics */}
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-xl border border-[#efefef] dark:border-[#262626] bg-[#fafafa] dark:bg-[#1a1a1a] p-3">
                    <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#737373] dark:text-[#a8a8a8]">
                      <Heart className="h-3.5 w-3.5 text-[#e1306c]" />
                      <span>Likes</span>
                    </div>
                    <p className="mt-1 text-base font-bold text-[#262626] dark:text-[#e0e0e0] tabular-nums">
                      {formatCount(selectedPost.likes)}
                    </p>
                  </div>

                  <div className="rounded-xl border border-[#efefef] dark:border-[#262626] bg-[#fafafa] dark:bg-[#1a1a1a] p-3">
                    <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#737373] dark:text-[#a8a8a8]">
                      <MessageCircle className="h-3.5 w-3.5 text-[#0095f6]" />
                      <span>Comments</span>
                    </div>
                    <p className="mt-1 text-base font-bold text-[#262626] dark:text-[#e0e0e0] tabular-nums">
                      {formatCount(selectedPost.comments)}
                    </p>
                  </div>

                  <div className="rounded-xl border border-[#efefef] dark:border-[#262626] bg-[#fafafa] dark:bg-[#1a1a1a] p-3">
                    <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#737373] dark:text-[#a8a8a8]">
                      <TrendingUp className="h-3.5 w-3.5 text-[#10b981]" />
                      <span>Engagement</span>
                    </div>
                    <p className="mt-1 text-base font-bold text-[#262626] dark:text-[#e0e0e0] tabular-nums">
                      {profile.followers && profile.followers > 0
                        ? `${(
                            ((selectedPost.likes + selectedPost.comments) /
                              profile.followers) *
                            100
                          ).toFixed(2)}%`
                        : "N/A"}
                    </p>
                  </div>

                  <div className="rounded-xl border border-[#efefef] dark:border-[#262626] bg-[#fafafa] dark:bg-[#1a1a1a] p-3">
                    <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#737373] dark:text-[#a8a8a8]">
                      <Calendar className="h-3.5 w-3.5 text-[#8b5cf6]" />
                      <span>Posted</span>
                    </div>
                    <p className="mt-1 text-sm font-bold text-[#262626] dark:text-[#e0e0e0]">
                      {selectedPost.date}
                    </p>
                  </div>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="flex items-center justify-between gap-2 border-t border-[#efefef] dark:border-[#262626] pt-3">
                <span className="text-[11px] text-[#737373] dark:text-[#a8a8a8]">
                  Post {selectedIndex + 1} of {visiblePosts.length}
                </span>
                {selectedPost.postUrl && (
                  <a
                    href={selectedPost.postUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#0095f6] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0081d6]"
                  >
                    <span>Open on Instagram</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Detailed Overview CTA -> Upload Export ZIP */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-xl border border-[#dbdbdb] dark:border-[#262626] bg-[#fafafa] dark:bg-[#0d0d0d] p-4">
        <div className="space-y-0.5">
          <p className="text-sm font-semibold text-[#262626] dark:text-[#e0e0e0]">
            Want a detailed overview?
          </p>
          <p className="text-xs text-[#737373] dark:text-[#a8a8a8] leading-relaxed">
            Username lookup only shows public profile numbers. Upload your
            Instagram export file to unlock top liked creators, DMs, comments
            and mutuals.
          </p>
        </div>

        <Link href="/create" className="shrink-0">
          <Button size="sm" className="w-full sm:w-auto whitespace-nowrap">
            <UploadCloud className="h-3.5 w-3.5" />
            <span>Upload Export File</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </Link>
      </div>
    </Card>
  );
}
