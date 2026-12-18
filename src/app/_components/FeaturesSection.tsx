import React from "react";
import { Lock, Sparkles, Zap } from "lucide-react";
import { Card } from "@/components";

export function FeaturesSection() {
  const features = [
    {
      icon: Zap,
      title: "Instant ZIP Parsing",
      desc: "Media files are skipped automatically so even large exports finish in seconds.",
    },
    {
      icon: Lock,
      title: "100% Local & Private",
      desc: "Your messages, likes, and searches never leave your browser.",
    },
    {
      icon: Sparkles,
      title: "Story Slides & Breakdown",
      desc: "Swipe through 6 Wrapped slides or inspect every creator and DM ranking.",
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
      {features.map((item) => {
        const Icon = item.icon;
        return (
          <Card key={item.title} className="p-4! space-y-1.5">
            <Icon className="h-4 w-4 text-[#0095f6]" />
            <h3 className="text-sm font-semibold text-[#262626] dark:text-[#f5f5f5]">
              {item.title}
            </h3>
            <p className="text-xs text-[#737373] dark:text-[#a8a8a8]">
              {item.desc}
            </p>
          </Card>
        );
      })}
    </div>
  );
}
