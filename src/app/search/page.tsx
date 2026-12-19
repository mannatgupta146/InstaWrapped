"use client";

import React from "react";
import { AppShell, PrivacyNotice } from "@/components";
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
        <PublicProfileReport
          profile={publicProfile}
          onReset={() => setPublicProfile(null)}
        />
      )}

      <PrivacyNotice />
    </AppShell>
  );
}
