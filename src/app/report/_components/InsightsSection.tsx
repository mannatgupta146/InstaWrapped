"use client";

import React, { useEffect, useRef, useState } from "react";
import { Crown, Eye, Heart, MessageCircle, RotateCcw, Search } from "lucide-react";
import { Button, Card, SectionHeader } from "@/components";
import { buildInsightHighlights, getPersonaReason } from "@/lib/ai/personaInsights";
import { formatCount } from "@/lib/formatters";
import type { WrappedReportData } from "@/types";

export function InsightsSection({ data }: { data: WrappedReportData }) {
  const highlights = buildInsightHighlights(data);
  const reason = getPersonaReason(data);
  const sb = data.storyBreakdown;

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [revealed, setRevealed] = useState(false);
  const isDrawingRef = useRef(false);

  const drawFoil = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    canvas.width = Math.max(300, Math.round(rect.width));
    canvas.height = Math.max(140, Math.round(rect.height));

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    grad.addColorStop(0, "#1a0b2e");
    grad.addColorStop(0.5, "#be185d");
    grad.addColorStop(1, "#f97316");
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = "rgba(255,255,255,0.9)";
    ctx.font = `700 14px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
    ctx.textAlign = "center";
    ctx.fillText(
      "Scratch here to reveal your IG Character",
      canvas.width / 2,
      canvas.height / 2 + 5
    );
  };

  useEffect(() => {
    if (!revealed) {
      drawFoil();
    }
  }, [revealed, data.persona.title]);

  const scratchAt = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas || revealed) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * canvas.width;
    const y = ((clientY - rect.top) / rect.height) * canvas.height;

    ctx.globalCompositeOperation = "destination-out";
    ctx.beginPath();
    ctx.arc(x, y, 26, 0, Math.PI * 2);
    ctx.fill();
  };

  const exportLines = [
    {
      label: "Followers",
      detail: `${formatCount(data.followersCount)} unique followers${
        data.newestFollower ? `. Newest: @${data.newestFollower}` : ""
      }.`,
    },
    {
      label: "Following",
      detail: `${formatCount(data.followingCount)} accounts you follow, ${formatCount(
        data.mutualsCount
      )} mutuals${data.newestFollowing ? `. Newest: @${data.newestFollowing}` : ""}.`,
    },
    {
      label: "Likes",
      detail: `${formatCount(data.postLikesCount ?? data.likesCount)} post likes and ${formatCount(
        data.commentLikesCount ?? 0
      )} comment likes.`,
    },
    {
      label: "Saved",
      detail: `${formatCount(data.savedCount)} saved posts.`,
    },
    {
      label: "Comments",
      detail: `${formatCount(data.commentsCount)} comments written${
        data.topCommentedCreators[0]
          ? `. Most commented on: ${data.topCommentedCreators[0].label} (${formatCount(
              data.topCommentedCreators[0].count
            )} times)`
          : ""
      }.`,
    },
    {
      label: "Messages",
      detail: `${formatCount(data.conversationsCount ?? data.topConversations.length)} conversations, ${formatCount(
        data.messagesCount
      )} messages (${formatCount(data.messagesSent ?? 0)} sent, ${formatCount(
        data.messagesReceived ?? 0
      )} received).`,
    },
    {
      label: "Searches",
      detail: `${formatCount(data.accountSearchesCount ?? 0)} account searches and ${formatCount(
        data.keywordSearchesCount ?? data.searchesCount
      )} keyword searches.`,
    },
    {
      label: "Story interactions",
      detail: sb
        ? `Story likes: ${formatCount(sb.likes)}, Polls: ${formatCount(
            sb.polls
          )}, Sliders: ${formatCount(sb.sliders)}, Questions: ${formatCount(
            sb.questions
          )}, Reactions: ${formatCount(sb.reactions)}, Other: ${formatCount(sb.other)}.`
        : `${formatCount(data.storyInteractionsCount)} total story interactions.`,
    },
    {
      label: "Content types",
      detail: `Posts: ${formatCount(data.contentPostsCount ?? 0)}, Reels: ${formatCount(
        data.contentReelsCount ?? 0
      )}, Stories: ${formatCount(data.contentStoriesCount ?? 0)}.`,
    },
    {
      label: "Login & Ads",
      detail: `${formatCount(data.loginActivityCount ?? 0)} login records${
        data.latestLoginDate ? ` (Latest: ${data.latestLoginDate})` : ""
      }; ${formatCount(data.adsTopicsCount ?? 0)} ad topics and ${formatCount(
        data.adClicksCount ?? 0
      )} ad clicks.`,
    },
  ];

  return (
    <div className="space-y-4">
      {/* Playful Scratch Card for IG Character */}
      <Card className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="ig-gradient flex h-8 w-8 items-center justify-center rounded-xl text-white shadow-xs">
              <Crown className="h-4 w-4" />
            </span>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#737373] dark:text-[#a8a8a8]">
                Playful Reveal
              </p>
              <h3 className="text-sm font-bold text-[#262626] dark:text-[#f5f5f5]">
                Your IG Character Scratch Card
              </h3>
            </div>
          </div>

          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => setRevealed((v) => !v)}
          >
            {revealed ? (
              <>
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </>
            ) : (
              <>
                <Eye className="h-3.5 w-3.5" />
                Reveal
              </>
            )}
          </Button>
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-[#dbdbdb] dark:border-[#262626] bg-[#fafafa] dark:bg-[#121212] p-5 min-h-36 flex flex-col justify-center space-y-2">
          <h4 className="text-xl font-extrabold text-[#262626] dark:text-[#f5f5f5]">
            {data.persona.title}
          </h4>
          <p className="text-xs sm:text-sm text-[#262626] dark:text-[#f5f5f5]">
            {data.persona.description}
          </p>
          <p className="text-xs font-medium text-[#0095f6]">
            Why: {reason}
          </p>

          {!revealed && (
            <canvas
              ref={canvasRef}
              onMouseDown={(e) => {
                isDrawingRef.current = true;
                scratchAt(e.clientX, e.clientY);
              }}
              onMouseMove={(e) => {
                if (isDrawingRef.current) scratchAt(e.clientX, e.clientY);
              }}
              onMouseUp={() => {
                isDrawingRef.current = false;
              }}
              onMouseLeave={() => {
                isDrawingRef.current = false;
              }}
              onTouchStart={(e) => {
                const t = e.touches[0];
                if (t) scratchAt(t.clientX, t.clientY);
              }}
              onTouchMove={(e) => {
                const t = e.touches[0];
                if (t) scratchAt(t.clientX, t.clientY);
              }}
              className="absolute inset-0 h-full w-full cursor-crosshair touch-none"
            />
          )}
        </div>

        {highlights.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {highlights.map((h, idx) => {
              const Icon = idx === 0 ? Heart : idx === 1 ? MessageCircle : Search;
              return (
                <div
                  key={h}
                  className="flex items-start gap-2 rounded-xl bg-[#fafafa] dark:bg-[#121212] border border-[#dbdbdb] dark:border-[#262626] px-3 py-2.5 text-xs text-[#262626] dark:text-[#f5f5f5]"
                >
                  <Icon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0095f6]" />
                  <span>{h}</span>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      <Card className="space-y-3">
        <SectionHeader
          title="Found in your export"
          subtitle={`${formatCount(data.filesScanned ?? data.filesParsed)} files scanned, ${formatCount(
            data.filesParsed
          )} data files parsed, ${formatCount(data.mediaSkipped)} media files skipped locally.`}
        />
        <div className="divide-y divide-[#dbdbdb] dark:divide-[#262626]">
          {exportLines.map((row) => (
            <div
              key={row.label}
              className="py-2 text-xs flex flex-col sm:flex-row sm:gap-3"
            >
              <span className="font-semibold text-[#262626] dark:text-[#f5f5f5] sm:w-36 shrink-0">
                {row.label}
              </span>
              <span className="text-[#737373] dark:text-[#a8a8a8]">
                {row.detail}
              </span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
