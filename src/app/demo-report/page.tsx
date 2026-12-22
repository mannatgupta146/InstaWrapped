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
