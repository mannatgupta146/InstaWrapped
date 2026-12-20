"use client";

import { useEffect, useRef, useState } from "react";
import {
  buildWrappedSlides,
  drawSlideToCanvas,
  preloadCosmicAssets,
  type CardRatio,
} from "@/lib/export/mediaExport";
import type { WrappedReportData } from "@/types";

const SAMPLE_DATA: WrappedReportData = {
  mode: "export",
  username: "alex_creates",
  fullName: "Alex Rivera",
  topSavedCreators: [],
  topCommentedCreators: [],
  mediaSkipped: 0,
  followersCount: 1482,
  followingCount: 643,
  mutualsCount: 581,
  notFollowingBack: new Array(62).fill({ username: "user" }),
  fans: new Array(901).fill({ username: "fan" }),
  likesCount: 8420,
  postLikesCount: 7949,
  commentLikesCount: 471,
  savedCount: 1294,
  commentsCount: 312,
  storyInteractionsCount: 418,
  messagesCount: 4890,
  conversationsCount: 48,
  messagesSent: 2150,
  messagesReceived: 2740,
  searchesCount: 640,
  accountSearchesCount: 220,
  keywordSearchesCount: 420,
  topLikedCreators: [
    { label: "@mkbhd", count: 214 },
    { label: "@natgeo", count: 189 },
    { label: "@design.gems", count: 142 },
    { label: "@minimalsetups", count: 118 },
    { label: "@streetwear.archive", count: 95 },
  ],
  topConversations: [
    { label: "Weekend Squad", count: 1840 },
    { label: "Alex & Maya", count: 920 },
  ],
  topSearches: [
    { label: "minimal desk setup", count: 28 },
    { label: "kyoto cafes", count: 19 },
    { label: "nextjs animations", count: 15 },
    { label: "film photography", count: 12 },
  ],
  persona: {
    emoji: "🎨",
    title: "The Aesthetic Curator",
    description:
      "Your Saved folder is a museum of recipes, fits and ideas you swear you will revisit.",
  },
  filesParsed: 24,
  filesScanned: 24,
  latestYear: 2026,
};

export default function CosmicPreviewPage() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const ch = Number(params.get("chapter") ?? "0");
    const ratio = (params.get("ratio") ?? "wide") as CardRatio;
    const p = Number(params.get("p") ?? "0.58");

    const slides = buildWrappedSlides(SAMPLE_DATA);
    let cancelled = false;

    void preloadCosmicAssets().then(() => {
      if (cancelled || !canvasRef.current) return;
      drawSlideToCanvas(canvasRef.current, slides, ch, ratio, p, "editorial");
      setReady(true);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <main
      data-ready={ready ? "true" : "false"}
      style={{
        margin: 0,
        padding: 0,
        background: "#000",
        width: "100vw",
        height: "100vh",
        overflow: "hidden",
      }}
    >
      <canvas
        ref={canvasRef}
        style={{
          width: "100vw",
          height: "100vh",
          display: "block",
          objectFit: "contain",
        }}
      />
    </main>
  );
}
