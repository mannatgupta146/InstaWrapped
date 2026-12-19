"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  BadgeCheck,
  Calendar,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Heart,
  MapPin,
  MessageCircle,
  Play,
  Tag,
  TrendingUp,
  Users,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { formatCount } from "@/lib/formatters";
import type { MediaSlide, PostSummary, PublicProfileData } from "@/types";

interface PostDetailModalProps {
  profile: PublicProfileData;
  posts: PostSummary[];
  selectedIndex: number;
  avatarFailed: boolean;
  onClose: () => void;
  onSelectIndex: (index: number) => void;
}

function getInitials(username: string): string {
  const clean = username.replace(/^[_.\s]+/, "");
  return (clean.slice(0, 2) || username.slice(0, 2) || "IG").toUpperCase();
}

function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.round(seconds % 60);
  return mins > 0 ? `${mins}m ${secs}s` : `${secs}s`;
}

export function PostDetailModal({
  profile,
  posts,
  selectedIndex,
  avatarFailed,
  onClose,
  onSelectIndex,
}: PostDetailModalProps) {
  const [slideIndex, setSlideIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(true);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const post = posts[selectedIndex];

  useEffect(() => {
    setSlideIndex(0);
    setIsPlaying(true);
  }, [selectedIndex]);

  useEffect(() => {
    setIsPlaying(true);
  }, [slideIndex]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      } else if (e.key === "ArrowRight") {
        onSelectIndex((selectedIndex + 1) % posts.length);
      } else if (e.key === "ArrowLeft") {
        onSelectIndex((selectedIndex - 1 + posts.length) % posts.length);
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [selectedIndex, posts.length, onClose, onSelectIndex]);

  if (!post) return null;

  const slides: MediaSlide[] =
    post.slides && post.slides.length > 0
      ? post.slides
      : [
          {
            type: post.videoUrl ? "Video" : "Photo",
            displayUrl: post.thumbnailUrl,
            videoUrl: post.videoUrl,
            videoDuration: post.videoDuration,
          },
        ];

  const activeSlide = slides[slideIndex] ?? slides[0];
  const hasMultipleSlides = slides.length > 1;
  const activeMediaIsVideo =
    activeSlide?.type === "Video" && Boolean(activeSlide.videoUrl);

  const toggleVideoPlay = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      video.play().catch(() => {});
      setIsPlaying(true);
    } else {
      video.pause();
      setIsPlaying(false);
    }
  };

  const toggleVideoMute = (e: React.MouseEvent) => {
    e.stopPropagation();
    const video = videoRef.current;
    const nextMuted = !isMuted;
    if (video) {
      video.muted = nextMuted;
    }
    setIsMuted(nextMuted);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 sm:p-6 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="relative grid w-full max-w-4xl overflow-hidden rounded-2xl border border-[#262626] bg-white dark:bg-[#121212] shadow-2xl md:grid-cols-[1.2fr_1fr] h-[88vh] md:h-145"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Left: Fixed-Size Mixed-Media Viewer */}
        <div className="relative flex h-85 md:h-full w-full items-center justify-center overflow-hidden bg-[#0a0a0a]">
          {activeMediaIsVideo && activeSlide.videoUrl ? (
            <div
              onClick={toggleVideoPlay}
              className="relative flex h-full w-full cursor-pointer items-center justify-center"
            >
              <video
                ref={videoRef}
                key={activeSlide.videoUrl}
                src={`/api/image?url=${encodeURIComponent(activeSlide.videoUrl)}`}
                poster={
                  activeSlide.displayUrl
                    ? `/api/image?url=${encodeURIComponent(activeSlide.displayUrl)}`
                    : undefined
                }
                autoPlay
                loop
                muted={isMuted}
                playsInline
                onPlay={() => setIsPlaying(true)}
                onPause={() => setIsPlaying(false)}
                className="h-full w-full object-contain"
              />

              {/* Centered Instagram-style Play icon when paused */}
              {!isPlaying && (
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/15">
                  <Play className="h-16 w-16 fill-white/90 text-white/90 drop-shadow-lg" />
                </div>
              )}

              {/* Bottom-right Mute / Unmute button */}
              <button
                type="button"
                aria-label={isMuted ? "Unmute video" : "Mute video"}
                onClick={toggleVideoMute}
                className="absolute bottom-3 right-3 flex h-8 w-8 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur-xs transition-colors hover:bg-black/80 cursor-pointer"
              >
                {isMuted ? (
                  <VolumeX className="h-4 w-4" />
                ) : (
                  <Volume2 className="h-4 w-4" />
                )}
              </button>
            </div>
          ) : activeSlide?.displayUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={activeSlide.displayUrl}
              src={`/api/image?url=${encodeURIComponent(activeSlide.displayUrl)}`}
              alt={activeSlide.alt ?? `${post.type} on ${post.date}`}
              className="h-full w-full object-contain"
            />
          ) : (
            <div className="p-8 text-center text-sm text-[#a8a8a8]">
              No preview available
            </div>
          )}

          {/* Slide Counter / Duration Badge */}
          {(hasMultipleSlides || activeSlide?.videoDuration) && (
            <div className="pointer-events-none absolute top-3 left-3 rounded-full bg-black/65 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-xs">
              {hasMultipleSlides
                ? `${slideIndex + 1}/${slides.length} · ${activeSlide.type}`
                : post.type}
              {activeSlide?.videoDuration
                ? ` · ${formatDuration(activeSlide.videoDuration)}`
                : ""}
            </div>
          )}

          {/* Instagram-style Carousel Arrows & Floating Dots */}
          {hasMultipleSlides && (
            <>
              {slideIndex > 0 && (
                <button
                  type="button"
                  aria-label="Previous slide"
                  onClick={() => setSlideIndex((prev) => prev - 1)}
                  className="absolute left-3 top-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-full bg-white/85 text-[#262626] shadow-md transition-transform hover:scale-105 hover:bg-white cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
              )}
              {slideIndex < slides.length - 1 && (
                <button
                  type="button"
                  aria-label="Next slide"
                  onClick={() => setSlideIndex((prev) => prev + 1)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-full bg-white/85 text-[#262626] shadow-md transition-transform hover:scale-105 hover:bg-white cursor-pointer"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              )}
              <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5">
                {slides.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    aria-label={`Go to slide ${idx + 1}`}
                    onClick={() => setSlideIndex(idx)}
                    className={`h-1.5 w-1.5 rounded-full transition-all cursor-pointer ${
                      idx === slideIndex
                        ? "bg-white scale-110"
                        : "bg-white/45 hover:bg-white/75"
                    }`}
                  />
                ))}
              </div>
            </>
          )}
        </div>

        {/* Right: Smart Available Details (no fake comments) */}
        <div className="flex h-full min-h-0 flex-col justify-between overflow-y-auto p-4 sm:p-5 space-y-4">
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
                    {post.type} &bull; {post.date}
                    {post.isPaidPartnership ? " · Paid Partnership" : ""}
                  </p>
                </div>
              </div>

              <button
                type="button"
                aria-label="Close post details"
                onClick={onClose}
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
              {post.caption ? (
                <p className="text-xs sm:text-sm text-[#262626] dark:text-[#d4d4d8] whitespace-pre-line leading-relaxed max-h-36 overflow-y-auto">
                  {post.caption}
                </p>
              ) : (
                <p className="text-xs text-[#a3a3a3] dark:text-[#525252] italic">
                  No caption provided
                </p>
              )}
            </div>

            {/* Available Post Metrics */}
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-xl border border-[#efefef] dark:border-[#262626] bg-[#fafafa] dark:bg-[#1a1a1a] p-2.5">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#737373] dark:text-[#a8a8a8]">
                  <Heart className="h-3.5 w-3.5 text-[#e1306c]" />
                  <span>Likes</span>
                </div>
                <p className="mt-0.5 text-sm font-bold text-[#262626] dark:text-[#e0e0e0] tabular-nums">
                  {post.likesHidden ? "Hidden" : formatCount(post.likes)}
                </p>
              </div>

              <div className="rounded-xl border border-[#efefef] dark:border-[#262626] bg-[#fafafa] dark:bg-[#1a1a1a] p-2.5">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#737373] dark:text-[#a8a8a8]">
                  <MessageCircle className="h-3.5 w-3.5 text-[#0095f6]" />
                  <span>Comments</span>
                </div>
                <p className="mt-0.5 text-sm font-bold text-[#262626] dark:text-[#e0e0e0] tabular-nums">
                  {post.isCommentsDisabled
                    ? "Disabled"
                    : formatCount(post.comments)}
                </p>
              </div>

              {typeof post.videoPlayCount === "number" ? (
                <div className="rounded-xl border border-[#efefef] dark:border-[#262626] bg-[#fafafa] dark:bg-[#1a1a1a] p-2.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#737373] dark:text-[#a8a8a8]">
                    <Play className="h-3.5 w-3.5 text-[#8b5cf6]" />
                    <span>Plays</span>
                  </div>
                  <p className="mt-0.5 text-sm font-bold text-[#262626] dark:text-[#e0e0e0] tabular-nums">
                    {formatCount(post.videoPlayCount)}
                  </p>
                </div>
              ) : (
                <div className="rounded-xl border border-[#efefef] dark:border-[#262626] bg-[#fafafa] dark:bg-[#1a1a1a] p-2.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#737373] dark:text-[#a8a8a8]">
                    <TrendingUp className="h-3.5 w-3.5 text-[#10b981]" />
                    <span>Engagement</span>
                  </div>
                  <p className="mt-0.5 text-sm font-bold text-[#262626] dark:text-[#e0e0e0] tabular-nums">
                    {profile.followers && profile.followers > 0 && !post.likesHidden
                      ? `${(
                          ((post.likes + post.comments) / profile.followers) *
                          100
                        ).toFixed(2)}%`
                      : "N/A"}
                  </p>
                </div>
              )}

              <div className="rounded-xl border border-[#efefef] dark:border-[#262626] bg-[#fafafa] dark:bg-[#1a1a1a] p-2.5">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#737373] dark:text-[#a8a8a8]">
                  <Calendar className="h-3.5 w-3.5 text-[#f59e0b]" />
                  <span>Posted</span>
                </div>
                <p className="mt-0.5 text-xs font-bold text-[#262626] dark:text-[#e0e0e0]">
                  {post.date}
                </p>
              </div>
            </div>

            {/* Extra Metadata (Location, Collaborators, Tagged, Hashtags) */}
            {(post.locationName ||
              (post.collaborators && post.collaborators.length > 0) ||
              (post.taggedUsers && post.taggedUsers.length > 0) ||
              (post.hashtags && post.hashtags.length > 0)) && (
              <div className="space-y-2 border-t border-[#efefef] dark:border-[#262626] pt-3 text-xs">
                {post.locationName && (
                  <div className="flex items-center gap-1.5 text-[#525252] dark:text-[#d4d4d8]">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-[#e1306c]" />
                    <span className="truncate">{post.locationName}</span>
                  </div>
                )}

                {post.collaborators && post.collaborators.length > 0 && (
                  <div className="flex items-center gap-1.5 text-[#525252] dark:text-[#d4d4d8]">
                    <Users className="h-3.5 w-3.5 shrink-0 text-[#0095f6]" />
                    <span className="truncate">
                      With {post.collaborators.map((u) => `@${u}`).join(", ")}
                    </span>
                  </div>
                )}

                {post.taggedUsers && post.taggedUsers.length > 0 && (
                  <div className="flex items-center gap-1.5 text-[#525252] dark:text-[#d4d4d8]">
                    <Tag className="h-3.5 w-3.5 shrink-0 text-[#8b5cf6]" />
                    <span className="truncate">
                      Tagged:{" "}
                      {post.taggedUsers
                        .slice(0, 4)
                        .map((u) => `@${u}`)
                        .join(", ")}
                      {post.taggedUsers.length > 4
                        ? ` +${post.taggedUsers.length - 4}`
                        : ""}
                    </span>
                  </div>
                )}

                {post.hashtags && post.hashtags.length > 0 && (
                  <div className="flex flex-wrap gap-1 pt-0.5">
                    {post.hashtags.slice(0, 8).map((tag) => (
                      <span
                        key={tag}
                        className="rounded-md bg-[#efefef] dark:bg-[#1a1a1a] px-2 py-0.5 text-[11px] font-medium text-[#525252] dark:text-[#a8a8a8]"
                      >
                        #{tag.replace(/^#/, "")}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Modal Footer */}
          <div className="flex items-center justify-between gap-2 border-t border-[#efefef] dark:border-[#262626] pt-3">
            <div className="flex items-center gap-1.5">
              {posts.length > 1 && (
                <>
                  <button
                    type="button"
                    aria-label="Previous post"
                    onClick={() =>
                      onSelectIndex(
                        (selectedIndex - 1 + posts.length) % posts.length
                      )
                    }
                    className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#dbdbdb] dark:border-[#262626] text-[#525252] dark:text-[#d4d4d8] hover:bg-[#fafafa] dark:hover:bg-[#1a1a1a] cursor-pointer"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next post"
                    onClick={() =>
                      onSelectIndex((selectedIndex + 1) % posts.length)
                    }
                    className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#dbdbdb] dark:border-[#262626] text-[#525252] dark:text-[#d4d4d8] hover:bg-[#fafafa] dark:hover:bg-[#1a1a1a] cursor-pointer"
                  >
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </>
              )}
              <span className="text-[11px] text-[#737373] dark:text-[#a8a8a8] ml-1">
                {selectedIndex + 1} / {posts.length}
              </span>
            </div>

            {post.postUrl && (
              <a
                href={post.postUrl}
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
  );
}
