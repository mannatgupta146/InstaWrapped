import React from "react";
import { Layers, Lock, Zap } from "lucide-react";
import { Card } from "@/components";

export function FeaturesSection() {
  const features = [
    {
      icon: Zap,
      title: "Instant ZIP Parsing",
      desc: "Media files are skipped automatically so even large Instagram export ZIPs finish in seconds right in your browser.",
    },
    {
      icon: Lock,
      title: "100% Local & Private",
      desc: "Your messages, likes, saves and searches stay on your device and are never uploaded to any server.",
    },
    {
      icon: Layers,
      title: "5 Video Themes & Posters",
      desc: "Export 9:16 Stories, 4:5 Reels, 1:1 Square or Wide videos plus custom high-resolution ranking posters.",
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
