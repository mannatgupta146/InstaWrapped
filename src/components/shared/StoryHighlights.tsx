"use client";

import React from "react";
import { BarChart2, Calendar, Heart, MessageCircle, Plus, Smile, Users } from "lucide-react";

export type StoryHighlightId = "year" | "creators" | "interests" | "best" | "emojis" | "summary";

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
    { id: "year", label: "Your year", icon: Calendar, hasPlus: true },
    { id: "creators", label: "Creators", icon: Users },
    { id: "interests", label: "Searches", icon: Heart },
    { id: "best", label: "Chats", icon: MessageCircle },
    { id: "emojis", label: "Emojis", icon: Smile },
    { id: "summary", label: "Summary", icon: BarChart2 },
  ];

  return (
    <div className="flex items-center justify-between sm:justify-start gap-2 sm:gap-7 overflow-x-auto scrollbar-none py-2">
      {highlights.map((item) => {
        const Icon = item.icon;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelect(item.id)}
            className="group flex flex-col items-center gap-1.5 sm:gap-2 shrink-0 cursor-pointer"
          >
            <div className="relative">
              <div className="ig-gradient rounded-full p-0.5 sm:p-[2.5px] transition-transform group-hover:scale-105">
                <div className="flex h-12 w-12 sm:h-18 sm:w-18 items-center justify-center rounded-full border-2 sm:border-[3px] border-white dark:border-black bg-white dark:bg-[#121212] text-[#262626] dark:text-[#f5f5f5]">
                  <Icon className="h-5 w-5 sm:h-6 sm:w-6 stroke-[1.75]" />
                </div>
              </div>
              {item.hasPlus && (
                <span className="absolute bottom-0 right-0 sm:bottom-0.5 sm:right-0.5 flex h-4 w-4 sm:h-5 sm:w-5 items-center justify-center rounded-full border-2 border-white dark:border-black bg-[#0095f6] text-white">
                  <Plus className="h-2.5 w-2.5 sm:h-3 sm:w-3 stroke-3" />
                </span>
              )}
            </div>
            <span className="text-[11px] sm:text-xs text-[#262626] dark:text-[#f5f5f5] whitespace-nowrap">
              {item.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}
