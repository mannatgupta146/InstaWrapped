"use client";

import React from "react";
import { BadgeCheck, ExternalLink, Lock, RotateCcw } from "lucide-react";
import { Button, Card } from "@/components";
import { formatCount } from "@/lib/formatters";
import type { PublicProfileData } from "@/types";

interface PublicProfileReportProps {
  profile: PublicProfileData;
  onReset: () => void;
}

export function PublicProfileReport({
  profile,
  onReset,
}: PublicProfileReportProps) {
  return (
    <Card className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-extrabold text-neutral-900 dark:text-white">
              @{profile.username}
            </h2>
            {profile.isVerified && (
              <BadgeCheck className="h-5 w-5 text-blue-500" />
            )}
            {profile.isPrivate && (
              <span className="inline-flex items-center gap-1 rounded-full bg-neutral-100 dark:bg-neutral-900 px-2 py-0.5 text-[11px] font-medium text-neutral-600 dark:text-neutral-400">
                <Lock className="h-3 w-3" /> Private
              </span>
            )}
          </div>
          {profile.fullName && (
            <p className="text-sm font-medium text-neutral-700 dark:text-neutral-300">
              {profile.fullName}
            </p>
          )}
          {profile.bio && (
            <p className="text-xs text-neutral-600 dark:text-neutral-400 whitespace-pre-line max-w-xl">
              {profile.bio}
            </p>
          )}
          {profile.externalUrl && (
            <a
              href={profile.externalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-medium text-pink-600 dark:text-pink-400 hover:underline"
            >
              {profile.externalUrl}
              <ExternalLink className="h-3 w-3" />
            </a>
          )}
        </div>

        <div className="flex items-center gap-2">
          <span className="rounded-full bg-neutral-100 dark:bg-neutral-900 px-2.5 py-1 text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
            Source: {profile.source}
          </span>
          <Button variant="secondary" size="sm" onClick={onReset}>
            <RotateCcw className="h-3.5 w-3.5" />
            Clear
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3">
        {[
          { label: "Posts", value: profile.posts },
          { label: "Followers", value: profile.followers },
          { label: "Following", value: profile.following },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 p-3 text-center"
          >
            <p className="text-lg sm:text-xl font-extrabold text-neutral-900 dark:text-white">
              {formatCount(stat.value)}
            </p>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              {stat.label}
            </p>
          </div>
        ))}
      </div>

      {profile.postsAnalyzed.length > 0 && (
        <div className="space-y-2.5">
          <h3 className="text-sm font-bold text-neutral-900 dark:text-white">
            Recent Public Posts ({profile.postsAnalyzed.length})
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {profile.postsAnalyzed.slice(0, 6).map((post, i) => (
              <div
                key={`${post.ts}-${i}`}
                className="rounded-xl border border-neutral-200 dark:border-neutral-800 p-3 text-xs space-y-1"
              >
                <div className="flex items-center justify-between font-semibold text-neutral-700 dark:text-neutral-300">
                  <span>
                    {post.type} &bull; {post.date}
                  </span>
                  <span className="text-pink-600 dark:text-pink-400">
                    {formatCount(post.likes)} likes
                  </span>
                </div>
                {post.caption && (
                  <p className="text-neutral-500 dark:text-neutral-400 line-clamp-2">
                    {post.caption}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </Card>
  );
}
