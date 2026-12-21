"use client";

import React, { createContext, useContext, useState } from "react";
import type { PublicProfileData, WrappedReportData } from "@/types";

export interface WrappedStoreValue {
  wrappedReport: WrappedReportData | null;
  setWrappedReport: (report: WrappedReportData | null) => void;
  publicProfile: PublicProfileData | null;
  setPublicProfile: (profile: PublicProfileData | null) => void;
  selectedYear: string;
  setSelectedYear: (year: string) => void;
  characterRevealed: boolean;
  setCharacterRevealed: (revealed: boolean) => void;
}

export const WrappedStoreContext = createContext<WrappedStoreValue>({
  wrappedReport: null,
  setWrappedReport: () => {},
  publicProfile: null,
  setPublicProfile: () => {},
  selectedYear: "2026",
  setSelectedYear: () => {},
  characterRevealed: false,
  setCharacterRevealed: () => {},
});

export function useWrappedStoreProvider(): WrappedStoreValue {
  const [wrappedReport, setWrappedReportState] = useState<WrappedReportData | null>(null);
  const [publicProfile, setPublicProfile] = useState<PublicProfileData | null>(null);
  const [selectedYear, setSelectedYear] = useState<string>("2026");
  const [characterRevealed, setCharacterRevealed] = useState<boolean>(false);

  const setWrappedReport = (report: WrappedReportData | null) => {
    setWrappedReportState(report);
    setCharacterRevealed(false);
  };

  return {
    wrappedReport,
    setWrappedReport,
    publicProfile,
    setPublicProfile,
    selectedYear,
    setSelectedYear,
    characterRevealed,
    setCharacterRevealed,
  };
}

export function useWrappedStore() {
  return useContext(WrappedStoreContext);
}
