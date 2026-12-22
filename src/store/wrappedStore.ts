"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import type { PublicProfileData, WrappedReportData } from "@/types";

const STORAGE_REPORT_KEY = "instawrapped-my-wrap-v1";
const STORAGE_REVEALED_KEY = "instawrapped-character-revealed-v1";
const STORAGE_PERSIST_PREF_KEY = "instawrapped-persist-pref-v1";
const STORAGE_TTL_MS = 7 * 24 * 60 * 60 * 1000; // Auto-expire saved report after 7 days

interface StoredReportEnvelope {
  expiresAt: number;
  report: WrappedReportData;
}

function wrapReportWithTtl(report: WrappedReportData): string {
  const payload: StoredReportEnvelope = {
    expiresAt: Date.now() + STORAGE_TTL_MS,
    report: minimizeReportForStorage(report),
  };
  return JSON.stringify(payload);
}

/** Strip raw comment snippets before persisting so only aggregated stats stay on disk. */
function minimizeReportForStorage(report: WrappedReportData): WrappedReportData {
  return {
    ...report,
    username: report.username.replace(/[\u0000-\u001f\u007f]/g, "").slice(0, 64),
    recentComments: undefined,
  };
}

function clearSavedReportStorage() {
  try {
    localStorage.removeItem(STORAGE_REPORT_KEY);
    localStorage.removeItem(STORAGE_REVEALED_KEY);
  } catch {
    // ignore storage errors
  }
}

export interface WrappedStoreValue {
  wrappedReport: WrappedReportData | null;
  setWrappedReport: (report: WrappedReportData | null) => void;
  publicProfile: PublicProfileData | null;
  setPublicProfile: (profile: PublicProfileData | null) => void;
  selectedYear: string;
  setSelectedYear: (year: string) => void;
  characterRevealed: boolean;
  setCharacterRevealed: (revealed: boolean) => void;
  persistOnDevice: boolean;
  setPersistOnDevice: (persist: boolean) => void;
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
  persistOnDevice: true,
  setPersistOnDevice: () => {},
});

export function useWrappedStoreProvider(): WrappedStoreValue {
  const [wrappedReport, setWrappedReportState] = useState<WrappedReportData | null>(null);
  const [publicProfile, setPublicProfile] = useState<PublicProfileData | null>(null);
  const [selectedYear, setSelectedYear] = useState<string>("2026");
  const [characterRevealed, setCharacterRevealedState] = useState<boolean>(false);
  const [persistOnDevice, setPersistOnDeviceState] = useState<boolean>(true);

  // Restore persistence preference and saved Wrap on mount (hydration-safe)
  useEffect(() => {
    try {
      const pref = localStorage.getItem(STORAGE_PERSIST_PREF_KEY);
      const shouldPersist = pref !== "0";
      setPersistOnDeviceState(shouldPersist);
      if (!shouldPersist) {
        clearSavedReportStorage();
        return;
      }

      const raw = localStorage.getItem(STORAGE_REPORT_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as
          | StoredReportEnvelope
          | WrappedReportData;
        if ("expiresAt" in parsed && "report" in parsed) {
          if (typeof parsed.expiresAt === "number" && Date.now() > parsed.expiresAt) {
            clearSavedReportStorage();
            return;
          }
          const r = parsed.report;
          if (r && typeof r.username === "string" && r.persona?.title) {
            setWrappedReportState(r);
            if (localStorage.getItem(STORAGE_REVEALED_KEY) === "1") {
              setCharacterRevealedState(true);
            }
          }
        } else if (
          parsed &&
          typeof parsed.username === "string" &&
          parsed.persona?.title
        ) {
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

  const setPersistOnDevice = (persist: boolean) => {
    setPersistOnDeviceState(persist);
    try {
      localStorage.setItem(STORAGE_PERSIST_PREF_KEY, persist ? "1" : "0");
      if (!persist) {
        clearSavedReportStorage();
      } else if (wrappedReport) {
        localStorage.setItem(STORAGE_REPORT_KEY, wrapReportWithTtl(wrappedReport));
        if (characterRevealed) {
          localStorage.setItem(STORAGE_REVEALED_KEY, "1");
        }
      }
    } catch {
      // ignore storage errors
    }
  };

  const setCharacterRevealed = (revealed: boolean) => {
    setCharacterRevealedState(revealed);
    try {
      if (revealed && persistOnDevice) {
        localStorage.setItem(STORAGE_REVEALED_KEY, "1");
      } else {
        localStorage.removeItem(STORAGE_REVEALED_KEY);
      }
    } catch {
      // ignore storage errors
    }
  };

  const setWrappedReport = (report: WrappedReportData | null) => {
    setWrappedReportState(report);
    setCharacterRevealedState(false);
    try {
      if (report && persistOnDevice) {
        localStorage.setItem(STORAGE_REPORT_KEY, wrapReportWithTtl(report));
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
    persistOnDevice,
    setPersistOnDevice,
  };
}

export function useWrappedStore() {
  return useContext(WrappedStoreContext);
}
