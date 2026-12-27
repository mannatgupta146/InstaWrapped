"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Loader2, RotateCcw, Search, X } from "lucide-react";
import { Button } from "@/components";
import { normalizeUsername } from "@/lib/formatters";
import { lookupPublicProfile } from "@/lib/instagram/profile";
import type { PublicProfileData } from "@/types";

interface PublicLookupFormProps {
  hasResult?: boolean;
  onSearchStart?: () => void;
  onReset?: () => void;
  onProfileReady: (profile: PublicProfileData) => void;
}

export function PublicLookupForm({
  hasResult = false,
  onSearchStart,
  onReset,
  onProfileReady,
}: PublicLookupFormProps) {
  const [username, setUsername] = useState("");
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!loading) return;
    const clean = normalizeUsername(username) || username.trim();
    const t1 = setTimeout(
      () => setStatus(`Fetching @${clean}'s public profile...`),
      2200
    );
    const t2 = setTimeout(
      () => setStatus("Loading recent posts & engagement stats..."),
      5500
    );
    const t3 = setTimeout(
      () => setStatus("Almost there, wrapping up details..."),
      11000
    );
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [loading, username]);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim()) return;

    onSearchStart?.();
    setLoading(true);
    setError(null);
    const clean = normalizeUsername(username) || username.trim();
    setStatus(`Searching for @${clean}...`);

    try {
      const profile = await lookupPublicProfile(username, setStatus);
      onProfileReady(profile);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Lookup failed.");
    } finally {
      setLoading(false);
      setStatus(null);
    }
  };

  return (
    <section className="space-y-4">
      <div className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight text-[#262626] dark:text-[#e0e0e0]">
          Search a public Instagram username
        </h1>
        <p className="text-sm leading-relaxed text-[#737373] dark:text-[#a8a8a8]">
          Enter any public Instagram username to preview profile stats. No
          password needed. Private accounts only show basic public info.
        </p>
      </div>

      <form
        onSubmit={handleSearch}
        className="flex flex-col sm:flex-row gap-2.5 max-w-xl"
      >
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#737373] dark:text-[#a8a8a8]" />
          <input
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Search username"
            className="w-full rounded-lg bg-[#efefef] dark:bg-[#262626] py-2.5 pl-10 pr-9 text-sm text-[#262626] dark:text-[#f5f5f5] placeholder:text-[#737373] dark:placeholder:text-[#a8a8a8] focus:outline-none focus:ring-2 focus:ring-[#0095f6]/40"
          />
          {username && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => {
                setUsername("");
                setError(null);
              }}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-[#737373] hover:bg-black/10 dark:text-[#a8a8a8] dark:hover:bg-white/10 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <Button
          type="submit"
          disabled={loading || !username.trim()}
          className="shrink-0 whitespace-nowrap sm:w-28 justify-center"
        >
          {loading ? "Searching..." : "Search"}
        </Button>

        {(hasResult || error) && !loading && (
          <Button
            type="button"
            variant="secondary"
            onClick={() => {
              setUsername("");
              setError(null);
              setStatus(null);
              onReset?.();
            }}
            className="shrink-0 whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </Button>
        )}
      </form>

      <p className="text-xs text-[#525252] dark:text-[#a8a8a8]">
        The @ sign is optional. For your full Wrapped,{" "}
        <Link
          href="/create"
          className="font-semibold text-[#0066cc] dark:text-[#4da6ff] hover:underline"
        >
          upload your export ZIP
        </Link>
        .
      </p>

      {loading && status && (
        <div className="flex items-center gap-3 rounded-xl border border-[#efefef] dark:border-[#262626] bg-[#fafafa] dark:bg-[#121212] px-4 py-3 text-xs sm:text-sm text-[#525252] dark:text-[#d4d4d8]">
          <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[#0095f6]" />
          <span className="font-medium">{status}</span>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-500/20 bg-red-500/5 dark:border-red-500/25 dark:bg-red-950/20 px-4 py-3 text-xs sm:text-sm text-red-700 dark:text-red-300">
          {error}
        </div>
      )}
    </section>
  );
}
