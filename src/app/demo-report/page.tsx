"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AppShell, Card, PostFrame } from "@/components";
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

      <Card className="space-y-3">
        <h2 className="text-base font-bold text-[#262626] dark:text-[#f5f5f5]">
          What Is Included in Your Real Instagram Wrapped
        </h2>
        <p className="text-xs sm:text-sm leading-relaxed text-[#525252] dark:text-[#a8a8a8]">
          This demo previews the exact layout generated from your own Instagram
          data export ZIP. Every slide reads from your real activity: followers,
          following, mutuals, posts liked, saved posts, top liked creators, top
          DM conversations and search history. You can switch between 5 video
          themes, hide friend names with one toggle, inspect{" "}
          <Link
            href="/demo-report/details"
            className="text-[#0066cc] dark:text-[#4da6ff] underline"
          >
            detailed stats &amp; rankings
          </Link>{" "}
          or{" "}
          <Link
            href="/create"
            className="text-[#0066cc] dark:text-[#4da6ff] underline"
          >
            upload your export ZIP
          </Link>{" "}
          to generate your own private 2026 recap.
        </p>
      </Card>
    </AppShell>
  );
}
