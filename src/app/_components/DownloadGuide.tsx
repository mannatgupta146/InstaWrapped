import React from "react";
import { Card, SectionHeader } from "@/components";
import { DOWNLOAD_STEPS } from "@/constants";

export function DownloadGuide() {
  return (
    <Card className="space-y-4">
      <SectionHeader
        title="How to Get Your Instagram Export ZIP"
        subtitle="Follow these 4 quick steps in the Instagram app or web."
      />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {DOWNLOAD_STEPS.map((item) => (
          <div
            key={item.step}
            className="rounded-xl border border-[#dbdbdb] dark:border-[#262626] bg-[#fafafa] dark:bg-[#121212] p-4 space-y-1.5"
          >
            <div className="flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#0095f6] text-xs font-bold text-white">
                {item.step}
              </span>
              <h3 className="text-sm font-bold text-neutral-900 dark:text-white">
                {item.title}
              </h3>
            </div>
            <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
              {item.description}
            </p>
          </div>
        ))}
      </div>
    </Card>
  );
}
