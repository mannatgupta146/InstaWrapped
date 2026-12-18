"use client";

import React from "react";
import { AppShell, PostFrame, PrivacyNotice } from "@/components";
import { useWrapped } from "@/hooks/useWrapped";
import { PublicLookupForm } from "./_components/PublicLookupForm";
import { PublicProfileReport } from "./_components/PublicProfileReport";

export default function SearchPage() {
  const { publicProfile, setPublicProfile, setWrappedReport } = useWrapped();

  return (
    <AppShell>
      <PublicLookupForm
        onProfileReady={(profile) => {
          setWrappedReport(null);
          setPublicProfile(profile);
        }}
      />

      {publicProfile && (
        <PostFrame username={publicProfile.username} initials="IG">
          <PublicProfileReport
            profile={publicProfile}
            onReset={() => setPublicProfile(null)}
          />
        </PostFrame>
      )}

      <PrivacyNotice />
    </AppShell>
  );
}
