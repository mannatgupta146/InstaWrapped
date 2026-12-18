"use client";

import React, { useState } from "react";
import { Loader2, Search } from "lucide-react";
import { Button } from "@/components";
import type { PublicProfileData } from "@/types";
import { lookupPublicProfile } from "@/lib/instagram/profile";
import { PasteFallbackModal } from "./PasteFallbackModal";

interface PublicLookupFormProps {
  onProfileReady: (profile: PublicProfileData) => void;
}

export function PublicLookupForm({ onProfileReady }: PublicLookupFormProps) {
  const [username, setUsername] = useState("");
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pasteOpen, setPasteOpen] = useState(false);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim()) return;

    setLoading(true);
    setError(null);
    setStatus("Starting lookup...");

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
    <>
      <section className="space-y-4">
        <div className="space-y-2">
          <h1 className="text-2xl font-bold tracking-tight text-[#262626] dark:text-[#f5f5f5]">
            Your Instagram Wrapped
          </h1>
          <p className="text-sm leading-relaxed text-[#737373] dark:text-[#a8a8a8]">
            Search a username and this page tries real fetch routes in order.
            The first route that returns real public data builds your report.
            No password, and no invented stats. Private accounts show basic
            public info only.
          </p>
        </div>

        <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-2.5 max-w-xl">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#737373] dark:text-[#a8a8a8]" />
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Search"
              className="w-full rounded-lg bg-[#efefef] dark:bg-[#262626] py-2.5 pl-10 pr-4 text-sm text-[#262626] dark:text-[#f5f5f5] placeholder:text-[#737373] dark:placeholder:text-[#a8a8a8] focus:outline-none focus:ring-2 focus:ring-[#0095f6]/40"
            />
          </div>

          <Button
            type="submit"
            disabled={loading || !username.trim()}
            className="shrink-0 whitespace-nowrap"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Searching...
              </>
            ) : (
              "Search this username"
            )}
          </Button>
        </form>

        <p className="text-xs text-[#737373] dark:text-[#a8a8a8]">
          The @ sign is optional. Each route gets 8 seconds.{" "}
          <button
            type="button"
            onClick={() => setPasteOpen(true)}
            className="font-semibold text-[#0095f6] hover:underline cursor-pointer"
          >
            Paste fallback
          </button>
        </p>

        {status && (
          <p className="text-center text-xs text-[#737373] dark:text-[#a8a8a8]">
            {status}
          </p>
        )}

        {error && (
          <div className="rounded-lg border border-amber-500/20 bg-amber-500/10 px-4 py-3 text-xs text-amber-800 dark:text-amber-300">
            {error}
          </div>
        )}
      </section>

      <PasteFallbackModal
        open={pasteOpen}
        usernameHint={username}
        onClose={() => setPasteOpen(false)}
        onParsed={onProfileReady}
      />
    </>
  );
}
