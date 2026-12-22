"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { AppShell, Button } from "@/components";
import { createDemoWrappedData } from "@/lib/parsers/zipParser";
import { ActivitySection } from "@/app/report/_components/details/ActivitySection";
import { DeepBreakdownSection } from "@/app/report/_components/details/DeepBreakdownSection";
import { InsightsSection } from "@/app/report/_components/details/InsightsSection";
import { OverviewCards } from "@/app/report/_components/details/OverviewCards";
import { TimeChartsSection } from "@/app/report/_components/details/TimeChartsSection";

export default function DemoReportDetailsPage() {
  const demoData = useMemo(() => createDemoWrappedData(), []);

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-[#262626] dark:text-[#f5f5f5]">
              @{demoData.username}, Demo Detailed Stats
            </h1>
            <p className="text-sm text-[#737373] dark:text-[#a8a8a8]">
              Sample creator rankings, conversations, non-mutuals and export summary.
            </p>
          </div>
          <Link href="/demo-report">
            <Button variant="secondary" size="sm">
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Demo Wrap
            </Button>
          </Link>
        </div>

        <OverviewCards data={demoData} />
        <TimeChartsSection data={demoData} />
        <div id="creators" className="scroll-mt-6">
          <ActivitySection data={demoData} basePath="/demo-report" />
        </div>
        <DeepBreakdownSection data={demoData} />
        <div id="interests" className="scroll-mt-6">
          <InsightsSection data={demoData} />
        </div>
      </div>
    </AppShell>
  );
}
