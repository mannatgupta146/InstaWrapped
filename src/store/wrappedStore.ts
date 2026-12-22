"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import type { PublicProfileData, WrappedReportData } from "@/types";

const STORAGE_REPORT_KEY = "instawrapped-my-wrap-v1";
const STORAGE_REVEALED_KEY = "instawrapped-character-revealed-v1";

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
  const [characterRevealed, setCharacterRevealedState] = useState<boolean>(false);

  // Restore saved Wrap from this device's browser storage (hydration-safe)
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_REPORT_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as WrappedReportData;
        if (parsed && typeof parsed.username === "string" && parsed.persona?.title) {
          setWrappedReportState(parsed);
          if (localStorage.getItem(STORAGE_REVEALED_KEY) === "1") {
            setCharacterRevealedState(true);
          }
        }
      }
    } catch {
      // ignore corrupted or unavailable localStorage
    }
  }, []);

  const setCharacterRevealed = (revealed: boolean) => {
    setCharacterRevealedState(revealed);
    try {
      if (revealed) localStorage.setItem(STORAGE_REVEALED_KEY, "1");
      else localStorage.removeItem(STORAGE_REVEALED_KEY);
    } catch {
      // ignore storage errors
    }
  };

  const setWrappedReport = (report: WrappedReportData | null) => {
    setWrappedReportState(report);
    setCharacterRevealedState(false);
    try {
      if (report) {
        localStorage.setItem(STORAGE_REPORT_KEY, JSON.stringify(report));
      } else {
        localStorage.removeItem(STORAGE_REPORT_KEY);
      }
      localStorage.removeItem(STORAGE_REVEALED_KEY);
    } catch {
      // ignore storage quota / privacy mode errors
    }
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
