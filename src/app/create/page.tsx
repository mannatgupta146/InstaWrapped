"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components";
import { useWrapped } from "@/hooks/useWrapped";
import { ExportUploadZone } from "./_components/ExportUploadZone";

export default function CreatePage() {
  const router = useRouter();
  const { setWrappedReport, setPublicProfile, selectedYear, setSelectedYear } =
    useWrapped();

  return (
    <AppShell>
      <section className="space-y-1.5">
        <h1 className="text-2xl font-bold tracking-tight text-[#262626] dark:text-[#f5f5f5]">
          Create Your Wrap
        </h1>
        <p className="text-sm text-[#737373] dark:text-[#a8a8a8]">
          Upload your Instagram export ZIP to generate your Wrapped report,
          video reels, and Top 10 posters.
        </p>
      </section>

      <ExportUploadZone
        yearFilter={selectedYear}
        onYearChange={setSelectedYear}
        onReportReady={(report) => {
          setPublicProfile(null);
          setWrappedReport(report);
          router.push("/my-wrap");
        }}
      />
    </AppShell>
  );
}
