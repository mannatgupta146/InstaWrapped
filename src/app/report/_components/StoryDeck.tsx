"use client";

import React, { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { formatCompactCount, formatCount } from "@/lib/formatters";
import type { WrappedReportData } from "@/types";

interface StoryDeckProps {
  data: WrappedReportData;
}

export function StoryDeck({ data }: StoryDeckProps) {
  const [index, setIndex] = useState(0);

  const slides = [
    {
      gradient: "from-pink-600 via-rose-500 to-amber-500",
      eyebrow: "YOUR INSTAGRAM WRAPPED",
      title: `@${data.username}`,
      stat:
        data.earliestYear && data.latestYear
          ? data.earliestYear === data.latestYear
            ? `${data.latestYear}`
            : `${data.earliestYear} - ${data.latestYear}`
          : "All Time",
      subtitle: data.fullName
        ? `Welcome back, ${data.fullName}. Here is your year in numbers.`
        : "Your entire Instagram story, distilled into 6 slides.",
    },
    {
      gradient: "from-violet-600 via-fuchsia-600 to-pink-500",
      eyebrow: "YOUR CIRCLE",
      title: `${formatCompactCount(data.followersCount)} Followers`,
      stat: `${formatCompactCount(data.mutualsCount)} Mutuals`,
      subtitle: `You follow ${formatCount(data.followingCount)} accounts. ${formatCount(
        data.notFollowingBack.length
      )} don't follow you back.`,
    },
    {
      gradient: "from-orange-500 via-red-500 to-pink-600",
      eyebrow: "DOUBLE-TAPS & SAVES",
      title: `${formatCompactCount(data.likesCount)} Likes`,
      stat: `${formatCompactCount(data.savedCount)} Saved`,
      subtitle: `Plus ${formatCount(data.commentsCount)} comments and ${formatCount(
        data.storyInteractionsCount
      )} story interactions.`,
    },
    {
      gradient: "from-blue-600 via-indigo-600 to-purple-600",
      eyebrow: "IN THE DMS",
      title: `${formatCompactCount(data.messagesCount)} Messages`,
      stat: data.topConversations[0]?.label ?? "Quiet Inbox",
      subtitle: data.topConversations[0]
        ? `Your #1 chat with ${formatCount(data.topConversations[0].count)} messages.`
        : "No DM threads were included in this export.",
    },
    {
      gradient: "from-emerald-600 via-teal-600 to-cyan-600",
      eyebrow: "TOP OBSESSION",
      title: data.topLikedCreators[0]?.label ?? "Feed Explorer",
      stat: data.topLikedCreators[0]
        ? `${formatCount(data.topLikedCreators[0].count)} likes`
        : `${formatCount(data.searchesCount)} searches`,
      subtitle: data.topSearches[0]
        ? `Top search: "${data.topSearches[0].label}"`
        : "You kept your search history clean.",
    },
    {
      gradient: "from-neutral-900 via-pink-950 to-purple-950",
      eyebrow: "YOUR IG PERSONA",
      title: `${data.persona.emoji} ${data.persona.title}`,
      stat: "Wrapped Complete",
      subtitle: data.persona.description,
    },
  ];

  const current = slides[index];
  const prev = () => setIndex((i) => Math.max(0, i - 1));
  const next = () => setIndex((i) => Math.min(slides.length - 1, i + 1));

  return (
    <div className="w-full">
      <div
        className={`relative overflow-hidden rounded-2xl bg-linear-to-br ${current.gradient} p-6 sm:p-8 text-white shadow-xl min-h-130 sm:min-h-145 flex flex-col justify-between select-none`}
      >
        {/* Top story progress bars */}
        <div className="space-y-3">
          <div className="flex gap-1.5">
            {slides.map((_, i) => (
              <button
                key={i}
                type="button"
                aria-label={`Go to slide ${i + 1}`}
                onClick={() => setIndex(i)}
                className="h-1 flex-1 overflow-hidden rounded-full bg-white/30 cursor-pointer"
              >
                <div
                  className={`h-full rounded-full bg-white transition-all duration-300 ${
                    i <= index ? "w-full" : "w-0"
                  }`}
                />
              </button>
            ))}
          </div>
          <p className="text-[11px] font-bold tracking-[0.2em] uppercase text-white/80">
            {current.eyebrow}
          </p>
        </div>

        {/* Center hero stat */}
        <div className="space-y-3 my-auto">
          <h3 className="text-3xl sm:text-4xl font-black tracking-tight leading-tight wrap-break-word">
            {current.title}
          </h3>
          <div className="inline-block rounded-2xl bg-white/15 px-4 py-2 text-lg font-bold backdrop-blur-sm">
            {current.stat}
          </div>
          <p className="text-sm sm:text-base text-white/90 leading-relaxed">
            {current.subtitle}
          </p>
        </div>

        {/* Bottom controls */}
        <div className="flex items-center justify-between pt-4 border-t border-white/15">
          <button
            type="button"
            onClick={prev}
            disabled={index === 0}
            className="flex items-center gap-1 rounded-xl bg-white/15 px-3 py-1.5 text-xs font-semibold hover:bg-white/25 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
          >
            <ChevronLeft className="h-4 w-4" />
            Prev
          </button>
          <span className="text-xs font-medium text-white/75">
            {index + 1} / {slides.length}
          </span>
          <button
            type="button"
            onClick={next}
            disabled={index === slides.length - 1}
            className="flex items-center gap-1 rounded-xl bg-white/15 px-3 py-1.5 text-xs font-semibold hover:bg-white/25 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
          >
            Next
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
