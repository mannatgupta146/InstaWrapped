"use client";

import React, { useState } from "react";
import { Download, Share2 } from "lucide-react";
import { Card } from "@/components";
import { buildBehaviorObservations } from "@/lib/ai/personaInsights";
import type { CardRatio } from "@/lib/export/mediaExport";
import { formatCount } from "@/lib/formatters";
import type { WrappedReportData } from "@/types";

const RATIO_OPTIONS: Array<{
  id: CardRatio;
  label: string;
  width: number;
  height: number;
}> = [
  { id: "4:5", label: "Post 4:5", width: 1080, height: 1350 },
  { id: "9:16", label: "Story 9:16", width: 1080, height: 1920 },
  { id: "1:1", label: "Square 1:1", width: 1080, height: 1080 },
  { id: "wide", label: "Wide", width: 1920, height: 1080 },
];

async function downloadSummaryReceiptPng(
  data: WrappedReportData,
  rows: Array<{ label: string; headline: string; detail: string }>,
  ratio: CardRatio
) {
  const dim = RATIO_OPTIONS.find((r) => r.id === ratio) ?? RATIO_OPTIONS[0];
  const { width, height } = dim;
  const base = Math.min(width, height);

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const grad = ctx.createLinearGradient(0, 0, width, height);
  grad.addColorStop(0, "#120822");
  grad.addColorStop(0.5, "#831843");
  grad.addColorStop(1, "#ea580c");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  const pad = Math.round(width * 0.065);
  let y = Math.round(height * 0.08);

  ctx.fillStyle = "rgba(255,255,255,0.78)";
  ctx.font = `700 ${Math.round(base * 0.022)}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
  ctx.fillText(`@${data.username} • Insta Wrapped`, pad, y);

  y += Math.round(base * 0.058);
  ctx.fillStyle = "#ffffff";
  ctx.font = `900 ${Math.round(base * 0.05)}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
  ctx.fillText("My Export Summary", pad, y);

  y += Math.round(base * 0.036);
  ctx.fillStyle = "rgba(255,255,255,0.78)";
  ctx.font = `600 ${Math.round(base * 0.022)}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
  ctx.fillText(data.persona.title, pad, y);

  const startY = y + Math.round(base * 0.042);
  const footerH = Math.round(height * 0.065);
  const availableH = height - startY - footerH;

  const isWide = ratio === "wide";
  const cols = isWide ? 5 : 2;
  const rowsCount = Math.ceil(rows.length / cols);
  const gap = Math.round(base * 0.02);
  const cardW = (width - pad * 2 - gap * (cols - 1)) / cols;
  const cardH = Math.floor((availableH - gap * (rowsCount - 1)) / rowsCount);

  rows.slice(0, 10).forEach((row, idx) => {
    const col = idx % cols;
    const r = Math.floor(idx / cols);
    const x = pad + col * (cardW + gap);
    const cy = startY + r * (cardH + gap);

    ctx.fillStyle = "rgba(255,255,255,0.1)";
    ctx.beginPath();
    ctx.roundRect(x, cy, cardW, cardH, 22);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.22)";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    const innerPad = Math.round(cardW * 0.065);
    const maxW = cardW - innerPad * 2;

    ctx.fillStyle = "rgba(255,255,255,0.75)";
    ctx.font = `700 ${Math.round(Math.min(cardH * 0.14, base * 0.018))}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
    ctx.fillText(row.label.toUpperCase(), x + innerPad, cy + Math.round(cardH * 0.27));

    ctx.fillStyle = "#ffffff";
    ctx.font = `900 ${Math.round(Math.min(cardH * 0.26, base * 0.036))}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
    ctx.fillText(row.headline, x + innerPad, cy + Math.round(cardH * 0.58));

    ctx.fillStyle = "rgba(255,255,255,0.75)";
    ctx.font = `500 ${Math.round(Math.min(cardH * 0.125, base * 0.016))}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
    let sub = row.detail;
    while (ctx.measureText(sub).width > maxW && sub.length > 4) {
      sub = `${sub.slice(0, -2)}...`;
    }
    ctx.fillText(sub, x + innerPad, cy + Math.round(cardH * 0.82));
  });

  ctx.fillStyle = "rgba(255,255,255,0.65)";
  ctx.font = `600 ${Math.round(base * 0.018)}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
  ctx.fillText(
    `${formatCount(data.filesScanned ?? data.filesParsed)} files scanned locally`,
    pad,
    height - Math.round(height * 0.032)
  );

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/png")
  );
  if (!blob) return;
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `instawrapped-${data.username}-summary-${ratio}.png`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function InsightsSection({ data }: { data: WrappedReportData }) {
  const [ratio, setRatio] = useState<CardRatio>("4:5");
  const [isSaving, setIsSaving] = useState(false);
  const { hashtags, observations } = buildBehaviorObservations(data);
  const sb = data.storyBreakdown;

  const exportCards = [
    {
      label: "Followers",
      headline: formatCount(data.followersCount),
      detail: "Unique followers",
    },
    {
      label: "Following",
      headline: formatCount(data.followingCount),
      detail: `${formatCount(data.mutualsCount)} mutuals`,
    },
    {
      label: "Likes",
      headline: formatCount(data.likesCount),
      detail: `${formatCount(data.postLikesCount ?? data.likesCount)} posts, ${formatCount(data.commentLikesCount ?? 0)} comments`,
    },
    {
      label: "Saved",
      headline: formatCount(data.savedCount),
      detail: "Saved posts and reels",
    },
    {
      label: "Comments",
      headline: formatCount(data.commentsCount),
      detail: data.topCommentedCreators[0]
        ? `${formatCount(data.topCommentedCreators[0].count)} on #1 creator`
        : "Comments written",
    },
    {
      label: "Messages",
      headline: formatCount(data.messagesCount),
      detail: `${formatCount(data.conversationsCount ?? data.topConversations.length)} chats (${formatCount(data.messagesSent ?? 0)} sent, ${formatCount(data.messagesReceived ?? 0)} received)`,
    },
    {
      label: "Searches",
      headline: formatCount(data.searchesCount),
      detail: `${formatCount(data.accountSearchesCount ?? 0)} accounts, ${formatCount(data.keywordSearchesCount ?? data.searchesCount)} keywords`,
    },
    {
      label: "Story Interactions",
      headline: formatCount(data.storyInteractionsCount),
      detail: sb
        ? `${formatCount(sb.likes)} likes, ${formatCount(sb.polls)} polls, ${formatCount(sb.sliders)} sliders`
        : "Total story taps",
    },
    {
      label: "Content Created",
      headline: formatCount(
        (data.contentPostsCount ?? 0) +
          (data.contentReelsCount ?? 0) +
          (data.contentStoriesCount ?? 0)
      ),
      detail: `${formatCount(data.contentPostsCount ?? 0)} posts, ${formatCount(data.contentReelsCount ?? 0)} reels, ${formatCount(data.contentStoriesCount ?? 0)} stories`,
    },
    {
      label: "Login & Ads",
      headline: formatCount(data.loginActivityCount ?? 0),
      detail: `${formatCount(data.adsTopicsCount ?? 0)} ad topics, ${formatCount(data.adClicksCount ?? 0)} ad clicks`,
    },
  ];

  const shareText = [
    `@${data.username} Insta Wrapped (${data.persona.title})`,
    ...exportCards.map((c) => `${c.label}: ${c.headline} (${c.detail})`),
  ].join("\n");

  const handleShare = async () => {
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title: `@${data.username} Insta Wrapped`,
          text: shareText,
        });
        return;
      } catch {
        // User cancelled or share unsupported
      }
    }
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      await navigator.clipboard.writeText(shareText);
    }
  };

  const handleDownload = async () => {
    setIsSaving(true);
    try {
      await downloadSummaryReceiptPng(data, exportCards, ratio);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      {(observations.length > 0 || hashtags.length > 0) && (
        <Card className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-[#262626] dark:text-[#f5f5f5]">
                Patterns Noticed
              </h3>
              <p className="text-xs text-[#737373] dark:text-[#a8a8a8]">
                Habits and traits spotted from your activity rhythm.
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {hashtags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-lg bg-[#efefef] dark:bg-[#262626] px-2.5 py-1 text-[11px] font-semibold text-[#0095f6]"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>

          {observations.length > 0 && (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {observations.map((obs) => (
                <div
                  key={obs.label}
                  className="rounded-xl bg-[#fafafa] dark:bg-[#121212] px-3.5 py-3 space-y-1"
                >
                  <p className="text-xs font-bold text-[#262626] dark:text-[#f5f5f5]">
                    {obs.label}
                  </p>
                  <p className="text-xs text-[#737373] dark:text-[#a8a8a8]">
                    {obs.detail}
                  </p>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {RATIO_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setRatio(opt.id)}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                  ratio === opt.id
                    ? "bg-[#0095f6] text-white"
                    : "bg-[#efefef] dark:bg-[#262626] text-[#262626] dark:text-[#f5f5f5] hover:bg-[#e2e2e2] dark:hover:bg-[#363636]"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={handleShare}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#efefef] dark:bg-[#262626] px-3 py-1.5 text-xs font-semibold text-[#262626] dark:text-[#f5f5f5] hover:bg-[#e2e2e2] dark:hover:bg-[#363636] transition-colors cursor-pointer"
            >
              <Share2 className="h-3.5 w-3.5" />
              Share
            </button>
            <button
              type="button"
              disabled={isSaving}
              onClick={handleDownload}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0095f6] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1877f2] transition-colors cursor-pointer disabled:opacity-50"
            >
              <Download className="h-3.5 w-3.5" />
              {isSaving ? "Saving..." : `Download ${ratio}`}
            </button>
          </div>
        </div>

        <div
          className={`mx-auto flex flex-col justify-between rounded-3xl bg-linear-to-br from-[#120822] via-[#831843] to-[#ea580c] p-6 sm:p-8 text-white shadow-xl transition-all duration-200 ${
            ratio === "wide"
              ? "w-full min-h-104"
              : ratio === "9:16"
                ? "max-w-md min-h-180"
                : ratio === "1:1"
                  ? "max-w-xl min-h-136"
                  : "max-w-xl min-h-160"
          }`}
        >
          <div className="space-y-1">
            <p className="text-xs font-bold text-white/80">
              @{data.username} &bull; Insta Wrapped
            </p>
            <h2 className="text-2xl sm:text-3xl font-black tracking-tight">
              My Export Summary
            </h2>
            <p className="text-xs font-semibold text-white/80">
              {data.persona.title}
            </p>
          </div>

          <div
            className={`my-5 grid gap-3 ${
              ratio === "wide"
                ? "grid-cols-2 sm:grid-cols-5"
                : "grid-cols-1 sm:grid-cols-2"
            }`}
          >
            {exportCards.map((item) => (
              <div
                key={item.label}
                className="min-w-0 overflow-hidden rounded-2xl border border-white/20 bg-white/10 px-3.5 py-3 space-y-1"
              >
                <p className="text-[11px] font-bold uppercase tracking-wider text-white/75">
                  {item.label}
                </p>
                <p className="text-xl font-black tracking-tight tabular-nums">
                  {item.headline}
                </p>
                <p className="text-[11px] leading-snug text-white/75">{item.detail}</p>
              </div>
            ))}
          </div>

          <p className="text-xs font-medium text-white/70">
            {formatCount(data.filesScanned ?? data.filesParsed)} files scanned locally
          </p>
        </div>
      </div>
    </div>
  );
}
