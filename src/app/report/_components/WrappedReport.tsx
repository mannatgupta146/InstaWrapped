"use client";

import React, { useState } from "react";
import {
  BadgeCheck,
  Bookmark,
  Heart,
  Layers,
  LayoutGrid,
  MessageCircle,
  RotateCcw,
  Send,
} from "lucide-react";
import { Button } from "@/components";
import { formatCompactCount } from "@/lib/formatters";
import type { WrappedReportData } from "@/types";
import { ActivitySection } from "./ActivitySection";
import { ConnectionsSection } from "./ConnectionsSection";
import { EngagementSection } from "./EngagementSection";
import { InsightsSection } from "./InsightsSection";
import { InterestsSection } from "./InterestsSection";
import { OverviewCards } from "./OverviewCards";
import { StoryDeck } from "./StoryDeck";

interface WrappedReportProps {
  data: WrappedReportData;
  onReset: () => void;
}

export function WrappedReport({ data, onReset }: WrappedReportProps) {
  const [view, setView] = useState<"story" | "dashboard">("story");
  const [liked, setLiked] = useState(true);
  const [saved, setSaved] = useState(false);

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Button
            variant={view === "story" ? "primary" : "secondary"}
            size="sm"
            className="whitespace-nowrap"
            onClick={() => setView("story")}
          >
            <Layers className="h-3.5 w-3.5" />
            Story Slides
          </Button>
          <Button
            variant={view === "dashboard" ? "primary" : "secondary"}
            size="sm"
            className="whitespace-nowrap"
            onClick={() => setView("dashboard")}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            Full Breakdown
          </Button>
        </div>

        <Button
          variant="ghost"
          size="sm"
          className="whitespace-nowrap"
          onClick={onReset}
        >
          <RotateCcw className="h-3.5 w-3.5" />
          New Upload
        </Button>
      </div>

      {view === "story" ? (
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
                <button
                  type="button"
                  onClick={() => setView("dashboard")}
                  className="flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
                >
                  <MessageCircle className="h-6 w-6" />
                  <span>{formatCompactCount(data.commentsCount)}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setView("dashboard")}
                  className="flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
                >
                  <Send className="h-6 w-6" />
                  <span>{formatCompactCount(data.messagesCount)}</span>
                </button>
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
                {data.persona.emoji} {data.persona.title}:{" "}
                {data.persona.description}
              </span>
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          <OverviewCards data={data} />
          <ActivitySection data={data} />
          <EngagementSection data={data} />
          <InterestsSection data={data} />
          <ConnectionsSection data={data} />
          <InsightsSection data={data} />
        </div>
      )}
    </section>
  );
}
