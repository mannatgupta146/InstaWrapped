"use client";

import React, { useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import {
  AppShell,
  PostFrame,
  PrivacyNotice,
  StoryHighlights,
  type StoryHighlightId,
} from "@/components";
import { useWrapped } from "@/hooks/useWrapped";
import type { WrappedReportData } from "@/types";
import { DownloadGuide } from "./_components/DownloadGuide";
import { FaqSection } from "./_components/FaqSection";
import { FeaturesSection } from "./_components/FeaturesSection";
import { HeroSection } from "./_components/HeroSection";
import { ExportUploadZone } from "./create/_components/ExportUploadZone";

const StoryHighlightModal = dynamic(
  () =>
    import("@/components/shared/StoryHighlightModal").then(
      (m) => m.StoryHighlightModal
    ),
  { ssr: false }
);

export default function HomePage() {
  const router = useRouter();
  const {
    wrappedReport,
    setWrappedReport,
    setPublicProfile,
    selectedYear,
    setSelectedYear,
  } = useWrapped();

  const [activeHighlight, setActiveHighlight] = useState<StoryHighlightId | null>(null);
  const [demoStoryData, setDemoStoryData] = useState<WrappedReportData | null>(null);

  const handleStorySelect = async (id: StoryHighlightId) => {
    if (!wrappedReport && !demoStoryData) {
      const { createDemoWrappedData } = await import("@/lib/parsers/zipParser");
      setDemoStoryData(createDemoWrappedData());
    }
    setActiveHighlight(id);
  };

  const storyData = wrappedReport ?? demoStoryData;

  return (
    <AppShell>
      <StoryHighlights onSelect={handleStorySelect} />
      {activeHighlight && storyData && (
        <StoryHighlightModal
          activeId={activeHighlight}
          data={storyData}
          isDemo={!wrappedReport}
          onSelect={setActiveHighlight}
          onClose={() => setActiveHighlight(null)}
        />
      )}
      <HeroSection />

      <PostFrame username="wrapped.guide" initials="IG">
        <DownloadGuide />
      </PostFrame>

      <PostFrame username="wrapped" initials="WR">
        <ExportUploadZone
          yearFilter={selectedYear}
          onYearChange={setSelectedYear}
          onReportReady={(report) => {
            setPublicProfile(null);
            setWrappedReport(report);
            router.push("/my-wrap");
          }}
        />
      </PostFrame>

      <FeaturesSection />
      <PrivacyNotice />

      <PostFrame username="wrapped.faq" initials="IG">
        <FaqSection />
      </PostFrame>
    </AppShell>
  );
}
