"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { AppShell, PostFrame, PrivacyNotice } from "@/components";
import { useWrapped } from "@/hooks/useWrapped";
import { DownloadGuide } from "../_components/DownloadGuide";
import { ExportUploadZone } from "./_components/ExportUploadZone";
import { YearSelector } from "./_components/YearSelector";

export default function CreatePage() {
  const router = useRouter();
  const { setWrappedReport, setPublicProfile, selectedYear, setSelectedYear } =
    useWrapped();

  return (
    <AppShell>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-[#262626] dark:text-[#f5f5f5]">
            Create Your Wrapped
          </h1>
          <p className="text-sm text-[#737373] dark:text-[#a8a8a8]">
            Upload your Instagram export ZIP to generate your full interactive
            story slides and breakdown.
          </p>
        </div>
        <YearSelector value={selectedYear} onChange={setSelectedYear} />
      </div>

      <PostFrame username="wrapped" initials="WR">
        <ExportUploadZone
          onReportReady={(report) => {
            setPublicProfile(null);
            setWrappedReport(report);
            router.push("/report");
          }}
        />
      </PostFrame>

      <PrivacyNotice />

      <PostFrame username="wrapped.guide" initials="IG">
        <DownloadGuide />
      </PostFrame>
    </AppShell>
  );
}
