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
}

export const WrappedStoreContext = createContext<WrappedStoreValue>({
  wrappedReport: null,
  setWrappedReport: () => {},
  publicProfile: null,
  setPublicProfile: () => {},
  selectedYear: "all",
  setSelectedYear: () => {},
});

export function useWrappedStoreProvider(): WrappedStoreValue {
  const [wrappedReport, setWrappedReport] = useState<WrappedReportData | null>(null);
  const [publicProfile, setPublicProfile] = useState<PublicProfileData | null>(null);
  const [selectedYear, setSelectedYear] = useState<string>("all");

  return {
    wrappedReport,
    setWrappedReport,
    publicProfile,
    setPublicProfile,
    selectedYear,
    setSelectedYear,
  };
}

export function useWrappedStore() {
  return useContext(WrappedStoreContext);
}
