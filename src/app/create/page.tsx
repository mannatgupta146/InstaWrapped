"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { AppShell, Card } from "@/components";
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
          video reels and Top 10 posters.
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

      <Card className="space-y-3">
        <h2 className="text-base font-bold text-[#262626] dark:text-[#f5f5f5]">
          Before You Upload: Export Checklist
        </h2>
        <ul className="space-y-2 text-xs sm:text-sm text-[#525252] dark:text-[#a8a8a8] list-disc pl-5">
          <li>
            Choose <strong className="text-[#262626] dark:text-[#f5f5f5]">JSON</strong> format in Instagram Accounts Center for the most accurate creator, DM and search counts (HTML exports are also supported).
          </li>
          <li>
            Untick <strong className="text-[#262626] dark:text-[#f5f5f5]">Media</strong> when requesting your download so Instagram prepares your file faster. Even if media is included, our parser skips photos and videos automatically.
          </li>
          <li>
            Upload the <strong className="text-[#262626] dark:text-[#f5f5f5]">.zip</strong> file directly without unzipping. Everything is parsed locally in your browser with no password required.
          </li>
          <li>
            Export your report as a 9:16 Story, 4:5 Reel, 1:1 Square or Wide video across 5 themes (Universe, Journey, Mercury, Abyss and Velocity) or customize Top 10 PNG posters.
          </li>
        </ul>
      </Card>
    </AppShell>
  );
}
