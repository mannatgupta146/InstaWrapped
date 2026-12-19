"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Heart,
  MessageCircle,
  UploadCloud,
  Users,
} from "lucide-react";
import { AppShell, Button, PrivacyNotice } from "@/components";
import { useWrapped } from "@/hooks/useWrapped";
import { PublicLookupForm } from "./_components/PublicLookupForm";
import { PublicProfileReport } from "./_components/PublicProfileReport";

export default function SearchPage() {
  const { publicProfile, setPublicProfile, setWrappedReport } = useWrapped();

  return (
    <AppShell>
      <PublicLookupForm
        hasResult={Boolean(publicProfile)}
        onSearchStart={() => setPublicProfile(null)}
        onReset={() => setPublicProfile(null)}
        onProfileReady={(profile) => {
          setWrappedReport(null);
          setPublicProfile(profile);
        }}
      />

      {publicProfile && (
        <div className="space-y-3">
          <PublicProfileReport profile={publicProfile} />

          {/* Detailed Overview CTA -> Upload Export ZIP */}
          <div className="rounded-2xl border border-[#dbdbdb] dark:border-[#262626] bg-white dark:bg-[#121212] p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="flex items-start gap-3.5">
                <div className="ig-gradient flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white">
                  <UploadCloud className="h-5 w-5" />
                </div>
                <div className="space-y-0.5">
                  <p className="text-sm font-bold text-[#262626] dark:text-[#e0e0e0]">
                    Unlock Your Full Instagram Wrapped
                  </p>
                  <p className="text-xs text-[#737373] dark:text-[#a8a8a8] leading-relaxed">
                    Public search only shows surface stats. Upload your export
                    ZIP to see your complete activity.
                  </p>
                </div>
              </div>

              <Link href="/create" className="shrink-0">
                <Button size="sm" className="w-full sm:w-auto whitespace-nowrap">
                  <span>Upload Export File</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 border-t border-[#efefef] dark:border-[#262626] pt-3.5 text-xs text-[#525252] dark:text-[#d4d4d8]">
              <div className="flex items-center gap-2">
                <Heart className="h-3.5 w-3.5 shrink-0 text-[#e1306c]" />
                <span>Top liked creators &amp; posts</span>
              </div>
              <div className="flex items-center gap-2">
                <MessageCircle className="h-3.5 w-3.5 shrink-0 text-[#0095f6]" />
                <span>DM &amp; comment activity</span>
              </div>
              <div className="flex items-center gap-2">
                <Users className="h-3.5 w-3.5 shrink-0 text-[#8b5cf6]" />
                <span>Mutuals &amp; unfollowers</span>
              </div>
            </div>
          </div>
        </div>
      )}

      <PrivacyNotice />
    </AppShell>
  );
}
