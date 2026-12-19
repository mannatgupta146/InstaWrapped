"use client";

import React, { useMemo, useState } from "react";
import {
  BadgeCheck,
  ChevronDown,
  ChevronUp,
  Copy,
  Heart,
  Layers,
  Lock,
  MessageCircle,
  Pin,
  Play,
  Share2,
  TrendingUp,
  X,
} from "lucide-react";
import { Button, Card } from "@/components";
import { formatCount } from "@/lib/formatters";
import type { PublicProfileData } from "@/types";
import { BrandLinkIcon } from "./BrandLinkIcon";
import { PostDetailModal } from "./PostDetailModal";
import { ShareProfileCardModal } from "./ShareProfileCardModal";

interface PublicProfileReportProps {
  profile: PublicProfileData;
}

function getInitials(username: string): string {
  const clean = username.replace(/^[_.\s]+/, "");
  return (clean.slice(0, 2) || username.slice(0, 2) || "IG").toUpperCase();
}

function formatCompactCount(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return "N/A";
  if (value >= 1_000_000) {
    return `${(value / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  }
  if (value >= 10_000) {
    return `${(value / 1_000).toFixed(1).replace(/\.0$/, "")}K`;
  }
  return formatCount(value);
}

export function PublicProfileReport({
  profile,
}: PublicProfileReportProps) {
  const [showAllPosts, setShowAllPosts] = useState(false);
  const [sortBy, setSortBy] = useState<"latest" | "likes">("latest");
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [showLinksModal, setShowLinksModal] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);

  const postInsights = useMemo(() => {
    const posts = profile.postsAnalyzed;
    if (posts.length === 0) return null;

    const likeVisiblePosts = posts.filter((p) => !p.likesHidden);
    const totalLikes = likeVisiblePosts.reduce((sum, p) => sum + p.likes, 0);
    const totalComments = posts.reduce((sum, p) => sum + p.comments, 0);
    const avgLikes =
      likeVisiblePosts.length > 0
        ? Math.round(totalLikes / likeVisiblePosts.length)
        : null;
    const avgComments = Math.round(totalComments / posts.length);

    const engagementRate =
      profile.followers && profile.followers > 0 && avgLikes !== null
        ? (((avgLikes + avgComments) / profile.followers) * 100).toFixed(2)
        : null;

    const typeCounts = new Map<string, number>();
    const hashtagCounts = new Map<string, number>();
    let topPostTs = posts[0].ts;
    let topPostLikes = posts[0].likes;

    for (const p of posts) {
      typeCounts.set(p.type, (typeCounts.get(p.type) ?? 0) + 1);
      if (!p.likesHidden && p.likes > topPostLikes) {
        topPostLikes = p.likes;
        topPostTs = p.ts;
      }
      for (const tag of p.hashtags ?? []) {
        const cleanTag = tag.replace(/^#/, "").toLowerCase();
        if (cleanTag) {
          hashtagCounts.set(cleanTag, (hashtagCounts.get(cleanTag) ?? 0) + 1);
        }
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

    const topHashtags = Array.from(hashtagCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);

    const formatColors: Record<string, string> = {
      Photo: "#0095f6",
      Carousel: "#8b5cf6",
      Reel: "#e1306c",
      Video: "#f59e0b",
      Post: "#10b981",
    };

    const formatSegments = Array.from(typeCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([type, count]) => ({
        type,
        count,
        pct: Math.round((count / posts.length) * 100),
        color: formatColors[type] ?? "#737373",
      }));

    return {
      avgLikes,
      avgComments,
      engagementRate,
      topFormat,
      topPostTs,
      topPostLikes,
      topHashtags,
      formatSegments,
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

  const bioLinks =
    profile.externalUrls && profile.externalUrls.length > 0
      ? profile.externalUrls
      : profile.externalUrl
        ? [{ url: profile.externalUrl }]
        : [];

  return (
    <Card className="space-y-5 rounded-2xl">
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
                <span className="inline-flex items-center gap-1 rounded-full border border-[#dbdbdb] dark:border-[#262626] bg-[#fafafa] dark:bg-[#121212] px-2.5 py-0.5 text-xs font-medium text-[#737373] dark:text-[#a8a8a8]">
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

            {/* Inline Instagram-style stats */}
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1 pt-0.5 text-sm">
              {[
                { label: "posts", value: profile.posts },
                { label: "followers", value: profile.followers },
                { label: "following", value: profile.following },
              ].map((stat) => (
                <span
                  key={stat.label}
                  title={stat.value !== null ? formatCount(stat.value) : undefined}
                  className="inline-flex items-baseline gap-1.5"
                >
                  <strong className="font-bold text-[#262626] dark:text-[#e0e0e0] tabular-nums">
                    {formatCompactCount(stat.value)}
                  </strong>
                  <span className="text-[#737373] dark:text-[#a8a8a8]">
                    {stat.label}
                  </span>
                </span>
              ))}
            </div>

            {(profile.category ||
              profile.isBusinessAccount ||
              typeof profile.highlightReelCount === "number") && (
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#737373] dark:text-[#a8a8a8]">
                  {profile.category && <span>{profile.category}</span>}
                  {profile.category &&
                    typeof profile.highlightReelCount === "number" && (
                      <span>&bull;</span>
                    )}
                  {typeof profile.highlightReelCount === "number" && (
                    <span>{profile.highlightReelCount} highlights</span>
                  )}
                </div>
              )}
          </div>
        </div>

        <Button
          variant="secondary"
          size="sm"
          onClick={() => setShowShareModal(true)}
          className="shrink-0 whitespace-nowrap"
        >
          <Share2 className="h-3.5 w-3.5" />
          <span>Share Card</span>
        </Button>
      </div>

      {/* Bio & Links */}
      {(profile.bio || bioLinks.length > 0) && (
        <div className="space-y-1.5 border-t border-[#efefef] dark:border-[#262626] pt-3.5">
          {profile.bio && (
            <p className="text-xs sm:text-sm text-[#525252] dark:text-[#a8a8a8] whitespace-pre-line leading-relaxed max-w-xl">
              {profile.bio}
            </p>
          )}
          {bioLinks.length > 0 && (
            <div className="pt-0.5 text-xs">
              {bioLinks.length > 1 ? (
                <button
                  type="button"
                  onClick={() => setShowLinksModal(true)}
                  className="inline-flex flex-wrap items-center gap-1.5 text-left font-semibold text-[#262626] dark:text-[#e0e0e0] hover:opacity-80 cursor-pointer"
                >
                  <BrandLinkIcon url={bioLinks[0].url} className="h-3.5 w-3.5 shrink-0" />
                  <span>
                    {bioLinks[0].title ||
                      bioLinks[0].url
                        .replace(/^https?:\/\/(www\.)?/i, "")
                        .replace(/\/$/, "")}
                  </span>
                  <span className="text-[#737373] dark:text-[#a8a8a8]">
                    and {bioLinks.length - 1} more
                  </span>
                </button>
              ) : (
                <a
                  href={bioLinks[0].url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 font-semibold text-[#262626] dark:text-[#e0e0e0] hover:opacity-80 break-all"
                >
                  <BrandLinkIcon url={bioLinks[0].url} className="h-3.5 w-3.5 shrink-0" />
                  <span>
                    {bioLinks[0].title ||
                      bioLinks[0].url
                        .replace(/^https?:\/\/(www\.)?/i, "")
                        .replace(/\/$/, "")}
                  </span>
                </a>
              )}
            </div>
          )}
        </div>
      )}

      {/* Recent Public Activity & Posts (when public) */}
      {postInsights && profile.postsAnalyzed.length > 0 && (
        <div className="space-y-5 border-t border-[#efefef] dark:border-[#262626] pt-4">
          {/* Unified Engagement & Content Mix Card */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[#262626] dark:text-[#e0e0e0]">
                Recent Performance
              </h3>
              <span className="text-xs text-[#737373] dark:text-[#a8a8a8]">
                Based on last {profile.postsAnalyzed.length} posts
              </span>
            </div>

            <div className="overflow-hidden rounded-xl border border-[#efefef] dark:border-[#262626] bg-[#fafafa] dark:bg-[#121212]">
              <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#efefef] dark:divide-[#262626]">
                <div className="p-3.5">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-[#737373] dark:text-[#a8a8a8]">
                    <Heart className="h-3.5 w-3.5 text-[#e1306c]" />
                    <span>Avg. Likes</span>
                  </div>
                  <p className="mt-1 text-base font-bold text-[#262626] dark:text-[#e0e0e0] tabular-nums">
                    {postInsights.avgLikes !== null
                      ? formatCount(postInsights.avgLikes)
                      : "Hidden"}
                  </p>
                </div>

                <div className="p-3.5">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-[#737373] dark:text-[#a8a8a8]">
                    <MessageCircle className="h-3.5 w-3.5 text-[#0095f6]" />
                    <span>Avg. Comments</span>
                  </div>
                  <p className="mt-1 text-base font-bold text-[#262626] dark:text-[#e0e0e0] tabular-nums">
                    {formatCount(postInsights.avgComments)}
                  </p>
                </div>

                <div className="p-3.5">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-[#737373] dark:text-[#a8a8a8]">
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
                  <div className="flex items-center gap-1.5 text-xs font-medium text-[#737373] dark:text-[#a8a8a8]">
                    <Layers className="h-3.5 w-3.5 text-[#8b5cf6]" />
                    <span>Top Format</span>
                  </div>
                  <p className="mt-1 text-base font-bold text-[#262626] dark:text-[#e0e0e0]">
                    {postInsights.topFormat}
                  </p>
                </div>
              </div>

              {/* Content Mix Bar + Legend */}
              <div className="space-y-2 border-t border-[#efefef] dark:border-[#262626] px-3.5 py-3">
                <div className="flex h-2 w-full overflow-hidden rounded-full bg-[#efefef] dark:bg-[#262626]">
                  {postInsights.formatSegments.map((seg) => (
                    <div
                      key={seg.type}
                      style={{
                        width: `${seg.pct}%`,
                        backgroundColor: seg.color,
                      }}
                      title={`${seg.count} ${seg.type}${seg.count > 1 ? "s" : ""} (${seg.pct}%)`}
                    />
                  ))}
                </div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#525252] dark:text-[#d4d4d8]">
                  {postInsights.formatSegments.map((seg) => (
                    <span
                      key={seg.type}
                      className="inline-flex items-center gap-1.5 font-medium"
                    >
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: seg.color }}
                      />
                      <span>
                        {seg.count} {seg.type}
                        {seg.count > 1 ? "s" : ""}
                      </span>
                    </span>
                  ))}
                </div>
              </div>

              {/* Top Hashtags */}
              {postInsights.topHashtags.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 border-t border-[#efefef] dark:border-[#262626] px-3.5 py-2.5">
                  <span className="text-xs font-medium text-[#737373] dark:text-[#a8a8a8] mr-1">
                    Top hashtags
                  </span>
                  {postInsights.topHashtags.map(([tag, count]) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1 rounded-full border border-[#e5e5e5] dark:border-[#2e2e2e] bg-white dark:bg-[#1a1a1a] px-2.5 py-0.5 text-xs font-medium text-[#262626] dark:text-[#e0e0e0]"
                    >
                      <span>#{tag}</span>
                      <span className="text-[#737373] dark:text-[#a8a8a8] tabular-nums">
                        {count}
                      </span>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Instagram-style 3-Column Post Grid */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[#262626] dark:text-[#e0e0e0]">
                Recent Public Posts ({profile.postsAnalyzed.length})
              </h3>

              <div className="inline-flex rounded-lg border border-[#dbdbdb] dark:border-[#262626] bg-[#fafafa] dark:bg-[#121212] p-0.5 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setSortBy("latest")}
                  className={`rounded-md px-2.5 py-1 transition-colors cursor-pointer ${sortBy === "latest"
                      ? "bg-white dark:bg-[#262626] text-[#262626] dark:text-[#e0e0e0] shadow-xs"
                      : "text-[#737373] dark:text-[#a8a8a8] hover:text-[#262626] dark:hover:text-[#e0e0e0]"
                    }`}
                >
                  Latest
                </button>
                <button
                  type="button"
                  onClick={() => setSortBy("likes")}
                  className={`rounded-md px-2.5 py-1 transition-colors cursor-pointer ${sortBy === "likes"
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
                  !post.likesHidden &&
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
                    {(post.type === "Video" || post.type === "Reel") && (
                      <span className="absolute top-2 right-2 drop-shadow-sm text-white">
                        <Play className="h-4 w-4 fill-white" />
                      </span>
                    )}

                    {/* Top Post / Pinned badge (top-left) */}
                    {post.isPinned ? (
                      <span className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-full bg-black/70 px-2 py-0.5 text-[10px] font-semibold text-white">
                        <Pin className="h-2.5 w-2.5" />
                        Pinned
                      </span>
                    ) : isTopPost ? (
                      <span className="absolute top-2 left-2 rounded-full bg-[#e1306c] px-2 py-0.5 text-[10px] font-semibold text-white shadow-xs">
                        Top Post
                      </span>
                    ) : null}

                    {/* Hover Overlay: Likes & Comments */}
                    <div className="absolute inset-0 flex items-center justify-center gap-4 bg-black/55 opacity-0 transition-opacity duration-200 group-hover:opacity-100">
                      {!post.likesHidden && (
                        <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-white tabular-nums">
                          <Heart className="h-4 w-4 fill-white" />
                          {formatCount(post.likes)}
                        </span>
                      )}
                      {!post.isCommentsDisabled && (
                        <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-white tabular-nums">
                          <MessageCircle className="h-4 w-4 fill-white" />
                          {formatCount(post.comments)}
                        </span>
                      )}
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

      {/* Related Profiles (when returned by provider) */}
      {profile.relatedProfiles && profile.relatedProfiles.length > 0 && (
        <div className="space-y-2 border-t border-[#efefef] dark:border-[#262626] pt-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#737373] dark:text-[#a8a8a8]">
            Similar Accounts
          </p>
          <div className="flex flex-wrap gap-2">
            {profile.relatedProfiles.slice(0, 6).map((rel) => (
              <a
                key={rel.username}
                href={`https://www.instagram.com/${rel.username}/`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#efefef] dark:border-[#262626] bg-[#fafafa] dark:bg-[#121212] px-3 py-1 text-xs font-medium text-[#262626] dark:text-[#e0e0e0] hover:border-[#0095f6]"
              >
                <span>@{rel.username}</span>
                {rel.isVerified && (
                  <BadgeCheck className="h-3 w-3 text-[#0095f6]" />
                )}
              </a>
            ))}
          </div>
        </div>
      )}

      {selectedIndex !== null && (
        <PostDetailModal
          profile={profile}
          posts={visiblePosts}
          selectedIndex={selectedIndex}
          avatarFailed={avatarFailed}
          onClose={() => setSelectedIndex(null)}
          onSelectIndex={setSelectedIndex}
        />
      )}

      {showShareModal && (
        <ShareProfileCardModal
          profile={profile}
          onClose={() => setShowShareModal(false)}
        />
      )}

      {showLinksModal && bioLinks.length > 0 && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
          onClick={() => setShowLinksModal(false)}
        >
          <div
            className="w-full max-w-md overflow-hidden rounded-2xl border border-[#dbdbdb] dark:border-[#262626] bg-white dark:bg-[#1a1a1a] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative flex items-center justify-center border-b border-[#efefef] dark:border-[#262626] px-4 py-3.5">
              <button
                type="button"
                aria-label="Close links"
                onClick={() => setShowLinksModal(false)}
                className="absolute left-3 flex h-8 w-8 items-center justify-center rounded-full text-[#525252] dark:text-[#d4d4d8] hover:bg-[#efefef] dark:hover:bg-[#262626] cursor-pointer"
              >
                <X className="h-4.5 w-4.5" />
              </button>
              <h3 className="text-sm font-bold text-[#262626] dark:text-[#e0e0e0]">
                Links
              </h3>
            </div>

            <div className="max-h-[65vh] divide-y divide-[#efefef] dark:divide-[#262626] overflow-y-auto">
              {bioLinks.map((link) => {
                const cleanUrl = link.url
                  .replace(/^https?:\/\//i, "")
                  .replace(/\/$/, "");
                return (
                  <a
                    key={link.url}
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-3.5 px-4 py-3.5 transition-colors hover:bg-[#fafafa] dark:hover:bg-[#222222]"
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#dbdbdb] dark:border-[#363636] bg-[#efefef] dark:bg-[#262626] text-[#262626] dark:text-[#e0e0e0]">
                      <BrandLinkIcon url={link.url} className="h-5 w-5" />
                    </div>
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <p className="text-sm font-semibold text-[#262626] dark:text-[#e0e0e0] wrap-break-word">
                        {link.title || cleanUrl.replace(/^www\./i, "")}
                      </p>
                      <p className="text-xs text-[#737373] dark:text-[#a8a8a8] break-all">
                        {cleanUrl}
                      </p>
                    </div>
                  </a>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </Card>
  );
}
