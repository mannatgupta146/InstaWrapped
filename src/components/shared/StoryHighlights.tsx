"use client";

import React from "react";
import { BarChart2, Heart, Plus, Sparkles, Trophy, Users } from "lucide-react";

export type StoryHighlightId = "year" | "creators" | "interests" | "best" | "summary";

interface StoryHighlightsProps {
  onSelect: (id: StoryHighlightId) => void;
}

export function StoryHighlights({ onSelect }: StoryHighlightsProps) {
  const highlights: Array<{
    id: StoryHighlightId;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    hasPlus?: boolean;
  }> = [
    { id: "year", label: "Your year", icon: Sparkles, hasPlus: true },
    { id: "creators", label: "Creators", icon: Users },
    { id: "interests", label: "Interests", icon: Heart },
    { id: "best", label: "Best post", icon: Trophy },
    { id: "summary", label: "Summary", icon: BarChart2 },
  ];

  return (
    <div className="flex items-center justify-start gap-5 sm:gap-7 overflow-x-auto py-2">
      {highlights.map((item) => {
        const Icon = item.icon;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelect(item.id)}
            className="group flex flex-col items-center gap-2 shrink-0 cursor-pointer"
          >
            <div className="relative">
              <div className="ig-gradient rounded-full p-[2.5px] transition-transform group-hover:scale-105">
                <div className="flex h-18 w-18 items-center justify-center rounded-full border-[3px] border-white dark:border-black bg-white dark:bg-[#121212] text-[#262626] dark:text-[#f5f5f5]">
                  <Icon className="h-6 w-6 stroke-[1.75]" />
                </div>
              </div>
              {item.hasPlus && (
                <span className="absolute bottom-0.5 right-0.5 flex h-5 w-5 items-center justify-center rounded-full border-2 border-white dark:border-black bg-[#0095f6] text-white">
                  <Plus className="h-3 w-3 stroke-3" />
                </span>
              )}
            </div>
            <span className="text-xs text-[#262626] dark:text-[#f5f5f5]">
              {item.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}
