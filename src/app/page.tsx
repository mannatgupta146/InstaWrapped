"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AppShell,
  PostFrame,
  PrivacyNotice,
  StoryHighlightModal,
  StoryHighlights,
  type StoryHighlightId,
} from "@/components";
import { useWrapped } from "@/hooks/useWrapped";
import { createDemoWrappedData } from "@/lib/parsers/zipParser";
import { DownloadGuide } from "./_components/DownloadGuide";
import { FaqSection } from "./_components/FaqSection";
import { FeaturesSection } from "./_components/FeaturesSection";
import { HeroSection } from "./_components/HeroSection";
import { ExportUploadZone } from "./create/_components/ExportUploadZone";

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
  const storyData = useMemo(
    () => wrappedReport ?? createDemoWrappedData(),
    [wrappedReport]
  );

  const handleStorySelect = (id: StoryHighlightId) => {
    if (!wrappedReport) {
      setPublicProfile(null);
      setWrappedReport(storyData);
    }
    setActiveHighlight(id);
  };

  return (
    <AppShell>
      <StoryHighlights onSelect={handleStorySelect} />
      <StoryHighlightModal
        activeId={activeHighlight}
        data={storyData}
        onSelect={setActiveHighlight}
        onClose={() => setActiveHighlight(null)}
      />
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
            router.push("/report");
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
