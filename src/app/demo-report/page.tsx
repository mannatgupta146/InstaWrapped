"use client";

import React, { useMemo } from "react";
import { useRouter } from "next/navigation";
import { AppShell, PostFrame } from "@/components";
import { createDemoWrappedData } from "@/lib/parsers/zipParser";
import { WrappedReport } from "@/app/report/_components/WrappedReport";

export default function DemoReportPage() {
  const router = useRouter();
  const demoData = useMemo(() => createDemoWrappedData(), []);

  return (
    <AppShell>
      <section className="space-y-1">
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#262626] dark:text-[#f5f5f5]">
          Demo Instagram Wrapped 2026
        </h1>
        <p className="text-xs sm:text-sm text-[#737373] dark:text-[#a8a8a8]">
          Interactive sample report showcasing 24 IG Characters, 5 video themes
          (Universe, Journey, Mercury, Abyss and Velocity), top creator rankings
          and Poster Studio before you upload your own export ZIP.
        </p>
      </section>

      <PostFrame
        username={demoData.username}
        initials="IG"
        verified
        className="w-full"
        meta={demoData.latestYear ? `${demoData.latestYear} Demo` : "Demo"}
      >
        <WrappedReport
          data={demoData}
          isDemo
          onReset={() => router.push("/")}
        />
      </PostFrame>
    </AppShell>
  );
}
