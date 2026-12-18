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
  Plus,
  Send,
} from "lucide-react";
import { Button } from "@/components";
import { useWrapped } from "@/hooks/useWrapped";
import { formatCompactCount } from "@/lib/formatters";
import type { WrappedReportData } from "@/types";
import { ScratchCard } from "./ScratchCard";
import { StoryDeck } from "./StoryDeck";

interface WrappedReportProps {
  data: WrappedReportData;
  onReset: () => void;
}

export function WrappedReport({ data, onReset }: WrappedReportProps) {
  const { characterRevealed } = useWrapped();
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
        <StoryDeck data={data} />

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
                href="/report/details"
                className="flex items-center gap-1.5 text-xs font-semibold"
              >
                <MessageCircle className="h-6 w-6" />
                <span>{formatCompactCount(data.commentsCount)}</span>
              </Link>
              <Link
                href="/report/details"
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

      {/* Bottom Actions: Detailed Stats CTA + New Upload */}
      <div className="flex flex-col sm:flex-row gap-3 pt-2">
        <Link href="/report/details" className="flex-1">
          <Button size="lg" className="w-full">
            <BarChart2 className="h-5 w-5" />
            Detailed Stats &amp; Rankings
            <ArrowRight className="h-5 w-5" />
          </Button>
        </Link>
        <Button
          variant="secondary"
          size="lg"
          className="shrink-0 whitespace-nowrap"
          onClick={onReset}
        >
          <Plus className="h-5 w-5" />
          New Upload
        </Button>
      </div>
    </section>
  );
}
