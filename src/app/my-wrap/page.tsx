"use client";

import React from "react";
import Link from "next/link";
import { Search, UploadCloud } from "lucide-react";
import { AppShell, Button, Card, PostFrame } from "@/components";
import { useWrapped } from "@/hooks/useWrapped";
import { WrappedReport } from "@/app/report/_components/WrappedReport";

export default function MyWrapPage() {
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
            wrappedReport.latestYear ? `${wrappedReport.latestYear}` : "Wrapped"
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
            No Wrap Created Yet
          </h1>
          <p className="mx-auto max-w-md text-sm text-[#737373] dark:text-[#a8a8a8]">
            Create your Wrap by uploading your Instagram export ZIP, or search
            any public username.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link href="/create">
              <Button>
                <UploadCloud className="h-4 w-4" />
                Create Wrap
              </Button>
            </Link>
            <Link href="/search">
              <Button variant="secondary">
                <Search className="h-4 w-4" />
                Search Username
              </Button>
            </Link>
          </div>
        </Card>
      )}
    </AppShell>
  );
}
