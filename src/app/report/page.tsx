"use client";

import React from "react";
import Link from "next/link";
import { Search, Sparkles, UploadCloud } from "lucide-react";
import { AppShell, Button, Card, PostFrame } from "@/components";
import { useWrapped } from "@/hooks/useWrapped";
import { createDemoWrappedData } from "@/lib/parsers/zipParser";
import { WrappedReport } from "./_components/WrappedReport";

export default function ReportPage() {
  const { wrappedReport, setWrappedReport } = useWrapped();

  return (
    <AppShell>
      {wrappedReport ? (
        <PostFrame
          username={wrappedReport.username}
          initials="IG"
          verified
          className="w-full"
          meta={
            wrappedReport.earliestYear && wrappedReport.latestYear
              ? wrappedReport.earliestYear === wrappedReport.latestYear
                ? `${wrappedReport.latestYear}`
                : `${wrappedReport.earliestYear}-${wrappedReport.latestYear}`
              : "Wrapped"
          }
        >
          <WrappedReport
            data={wrappedReport}
            onReset={() => setWrappedReport(null)}
          />
        </PostFrame>
      ) : (
        <Card className="space-y-4 text-center py-10">
          <h1 className="text-xl font-bold text-[#262626] dark:text-[#f5f5f5]">
            No Wrapped Report Yet
          </h1>
          <p className="mx-auto max-w-md text-sm text-[#737373] dark:text-[#a8a8a8]">
            Upload your Instagram export ZIP on Create Wrapped, search a public
            username, or preview a sample report right now.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link href="/create">
              <Button>
                <UploadCloud className="h-4 w-4" />
                Upload Export ZIP
              </Button>
            </Link>
            <Link href="/search">
              <Button variant="secondary">
                <Search className="h-4 w-4" />
                Search Username
              </Button>
            </Link>
            <Button
              variant="secondary"
              onClick={() => setWrappedReport(createDemoWrappedData())}
            >
              <Sparkles className="h-4 w-4 text-[#0095f6]" />
              Try Demo Wrapped
            </Button>
          </div>
        </Card>
      )}
    </AppShell>
  );
}
