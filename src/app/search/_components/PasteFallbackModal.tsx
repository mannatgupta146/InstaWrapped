"use client";

import React, { useState } from "react";
import { X } from "lucide-react";
import { Button } from "@/components";
import type { PublicProfileData } from "@/types";
import { parsePastedProfileText } from "@/lib/instagram/profile";

interface PasteFallbackModalProps {
  open: boolean;
  usernameHint: string;
  onClose: () => void;
  onParsed: (profile: PublicProfileData) => void;
}

export function PasteFallbackModal({
  open,
  usernameHint,
  onClose,
  onParsed,
}: PasteFallbackModalProps) {
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const profile = parsePastedProfileText(text, usernameHint);
      onParsed(profile);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to parse pasted content.");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 p-6 shadow-xl">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-neutral-900 dark:text-white">
            Paste Public Profile JSON or Page Text
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-900 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-2 text-xs text-neutral-600 dark:text-neutral-400">
          If public proxies are rate-limited, you can paste the Instagram profile
          page text (e.g. &ldquo;1.2M Followers, 300 Following, 140 Posts&rdquo;) or
          JSON response here.
        </p>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={6}
            placeholder="Paste profile JSON or text here..."
            className="w-full rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 p-3 text-xs text-neutral-900 dark:text-neutral-100 focus:border-pink-500 focus:outline-none"
          />

          {error && (
            <p className="text-xs text-red-600 dark:text-red-400">{error}</p>
          )}

          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" size="sm" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" size="sm">
              Generate Preview
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
