"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft, Play, UploadCloud } from "lucide-react";
import { AppShell, Button, Card } from "@/components";
import { useWrapped } from "@/hooks/useWrapped";
import { ActivitySection } from "@/app/report/_components/details/ActivitySection";
import { DeepBreakdownSection } from "@/app/report/_components/details/DeepBreakdownSection";
import { InsightsSection } from "@/app/report/_components/details/InsightsSection";
import { OverviewCards } from "@/app/report/_components/details/OverviewCards";
import { TimeChartsSection } from "@/app/report/_components/details/TimeChartsSection";

export default function MyWrapDetailsPage() {
  const { wrappedReport } = useWrapped();

  return (
    <AppShell>
      {wrappedReport ? (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-xl font-bold text-[#262626] dark:text-[#f5f5f5]">
                @{wrappedReport.username}, Detailed Stats
              </h1>
              <p className="text-sm text-[#737373] dark:text-[#a8a8a8]">
                Full creator rankings, conversations, non-mutuals and export summary.
              </p>
            </div>
            <Link href="/my-wrap">
              <Button variant="secondary" size="sm">
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to Story Slides
              </Button>
            </Link>
          </div>

          <OverviewCards data={wrappedReport} />
          <TimeChartsSection data={wrappedReport} />
          <div id="creators" className="scroll-mt-6">
            <ActivitySection data={wrappedReport} basePath="/my-wrap" />
          </div>
          <DeepBreakdownSection data={wrappedReport} />
          <div id="interests" className="scroll-mt-6">
            <InsightsSection data={wrappedReport} />
          </div>
        </div>
      ) : (
        <Card className="space-y-4 text-center py-10">
          <h1 className="text-xl font-bold text-[#262626] dark:text-[#f5f5f5]">
            No Detailed Report Yet
          </h1>
          <p className="mx-auto max-w-md text-sm text-[#737373] dark:text-[#a8a8a8]">
            Upload your Instagram export ZIP or preview the demo stats.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link href="/create">
              <Button>
                <UploadCloud className="h-4 w-4" />
                Upload Export ZIP
              </Button>
            </Link>
            <Link href="/demo/report/details">
              <Button variant="secondary">
                <Play className="h-4 w-4 text-[#0095f6]" />
                View Demo Stats
              </Button>
            </Link>
          </div>
        </Card>
      )}
    </AppShell>
  );
}
