"use client";

import React from "react";
import { useRouter } from "next/navigation";
import {
  AppShell,
  PostFrame,
  PrivacyNotice,
  StoryHighlights,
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

  const handleStorySelect = () => {
    if (!wrappedReport) {
      setPublicProfile(null);
      setWrappedReport(createDemoWrappedData());
    }
    router.push("/report");
  };

  return (
    <AppShell>
      <StoryHighlights onSelect={handleStorySelect} />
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
