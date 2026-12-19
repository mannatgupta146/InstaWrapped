"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Copy, Download, Palette, X } from "lucide-react";
import { Button } from "@/components";
import { formatCount } from "@/lib/formatters";
import type { PostSummary, PublicProfileData } from "@/types";
import {
  CARD_STYLES,
  RATIO_DIMENSIONS,
  drawBackgroundPattern,
  type CardRatio,
  type CardStyleId,
} from "./profileCardThemes";

interface ShareProfileCardModalProps {
  profile: PublicProfileData;
  onClose: () => void;
}

function formatCompact(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return "N/A";
  if (value >= 1_000_000) {
    return `${(value / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  }
  if (value >= 10_000) {
    return `${(value / 1_000).toFixed(1).replace(/\.0$/, "")}K`;
  }
  return formatCount(value);
}

function getInitials(username: string): string {
  const clean = username.replace(/^[_.\s]+/, "");
  return (clean.slice(0, 2) || username.slice(0, 2) || "IG").toUpperCase();
}

function loadProxiedImage(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = `/api/image?url=${encodeURIComponent(url)}`;
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.closePath();
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number
) {
  ctx.save();
  drawRoundedRect(ctx, x, y, w, h, radius);
  ctx.clip();

  const scale = Math.max(w / img.width, h / img.height);
  const dw = img.width * scale;
  const dh = img.height * scale;
  const dx = x + (w - dw) / 2;
  // Bias toward top (20%) so faces and top text stay framed
  const dy = y + (h - dh) * 0.2;
  ctx.drawImage(img, dx, dy, dw, dh);

  ctx.restore();
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.replace(/\s+/g, " ").trim().split(" ");
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  if (
    lines.length === maxLines &&
    words.join(" ").length > lines.join(" ").length
  ) {
    const last = lines[maxLines - 1];
    lines[maxLines - 1] =
      last.length > 3 ? `${last.slice(0, -3).trimEnd()}...` : `${last}...`;
  }
  return lines;
}

export function ShareProfileCardModal({
  profile,
  onClose,
}: ShareProfileCardModalProps) {
  const [ratio, setRatio] = useState<CardRatio>("9:16");
  const [styleId, setStyleId] = useState<CardStyleId>("noir");
  const [styleMenuOpen, setStyleMenuOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [rendering, setRendering] = useState(true);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const styleMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!styleMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (
        styleMenuRef.current &&
        !styleMenuRef.current.contains(e.target as Node)
      ) {
        setStyleMenuOpen(false);
      }
    };
    window.addEventListener("mousedown", handleOutside);
    return () => window.removeEventListener("mousedown", handleOutside);
  }, [styleMenuOpen]);

  const activeStyle =
    CARD_STYLES.find((s) => s.id === styleId) ?? CARD_STYLES[0];

  const publicAnalytics = useMemo(() => {
    const posts = profile.postsAnalyzed;
    if (profile.isPrivate || posts.length === 0) return null;

    const visibleLikes = posts.filter((p) => !p.likesHidden);
    const avgLikes =
      visibleLikes.length > 0
        ? Math.round(
          visibleLikes.reduce((s, p) => s + p.likes, 0) / visibleLikes.length
        )
        : null;
    const avgComments = Math.round(
      posts.reduce((s, p) => s + p.comments, 0) / posts.length
    );
    const engagement =
      profile.followers && profile.followers > 0 && avgLikes !== null
        ? `${(((avgLikes + avgComments) / profile.followers) * 100).toFixed(2)}%`
        : "N/A";

    const typeCounts = new Map<string, number>();
    const tagCounts = new Map<string, number>();
    const topRecent: PostSummary = posts[0];
    let topLiked: PostSummary = posts[0];

    for (const p of posts) {
      typeCounts.set(p.type, (typeCounts.get(p.type) ?? 0) + 1);
      if (!p.likesHidden && p.likes > topLiked.likes) {
        topLiked = p;
      }
      for (const rawTag of p.hashtags ?? []) {
        const tag = rawTag.replace(/^#/, "").toLowerCase();
        if (tag) tagCounts.set(tag, (tagCounts.get(tag) ?? 0) + 1);
      }
    }

    let topFormat = posts[0].type as string;
    let bestCount = 0;
    for (const [t, c] of typeCounts.entries()) {
      if (c > bestCount) {
        bestCount = c;
        topFormat = t;
      }
    }

    const topTags = Array.from(tagCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([t]) => `#${t}`);

    return {
      avgLikes,
      avgComments,
      engagement,
      topFormat,
      topRecent,
      topLiked,
      topTags,
    };
  }, [profile]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  useEffect(() => {
    let cancelled = false;

    async function drawCard() {
      setRendering(true);
      const canvas = canvasRef.current;
      if (!canvas) return;

      const { w, h } = RATIO_DIMENSIONS[ratio];
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const st = activeStyle;
      const [avatarImg, recentImg, likedImg] = await Promise.all([
        profile.profilePicUrl
          ? loadProxiedImage(profile.profilePicUrl)
          : Promise.resolve(null),
        publicAnalytics?.topRecent.thumbnailUrl
          ? loadProxiedImage(publicAnalytics.topRecent.thumbnailUrl)
          : Promise.resolve(null),
        publicAnalytics?.topLiked.thumbnailUrl
          ? loadProxiedImage(publicAnalytics.topLiked.thumbnailUrl)
          : Promise.resolve(null),
      ]);

      if (cancelled) return;

      // Gradient Background
      const bgGrad = ctx.createLinearGradient(0, 0, w, h);
      bgGrad.addColorStop(0, st.bgStart);
      bgGrad.addColorStop(1, st.bgEnd);
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      // Ambient Glows
      const g1 = ctx.createRadialGradient(w * 0.2, h * 0.1, 20, w * 0.2, h * 0.1, w * 0.85);
      g1.addColorStop(0, st.glow1);
      g1.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g1;
      ctx.fillRect(0, 0, w, h);

      const g2 = ctx.createRadialGradient(w * 0.85, h * 0.85, 20, w * 0.85, h * 0.85, w * 0.75);
      g2.addColorStop(0, st.glow2);
      g2.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g2;
      ctx.fillRect(0, 0, w, h);

      // Unique subtle line/wave background design per theme (no shapes)
      drawBackgroundPattern(ctx, w, h, st);

      const pad = 72;
      const contentW = w - pad * 2;
      const isStory = ratio === "9:16";
      const isSquare = ratio === "1:1";
      const headerLabelY = isStory ? 128 : isSquare ? 72 : 74;

      // Subtle section label pinned near top
      ctx.font = `700 ${isStory ? 36 : 26}px system-ui, -apple-system, sans-serif`;
      ctx.fillStyle = st.accent;
      ctx.textBaseline = "alphabetic";
      ctx.fillText(
        publicAnalytics ? "CREATOR SNAPSHOT" : "PROFILE CARD",
        pad,
        headerLabelY
      );

      let y = isStory ? 248 : isSquare ? 154 : 144;

      // Avatar + Identity
      const avatarSize = isStory ? 184 : isSquare ? 138 : 148;
      const cx = pad + avatarSize / 2;
      const cy = y + avatarSize / 2;

      const ringGrad = ctx.createLinearGradient(pad, y, pad + avatarSize, y + avatarSize);
      ringGrad.addColorStop(0, "#f58529");
      ringGrad.addColorStop(0.5, "#dd2a7b");
      ringGrad.addColorStop(1, "#8134af");
      ctx.beginPath();
      ctx.arc(cx, cy, avatarSize / 2 + 5, 0, Math.PI * 2);
      ctx.fillStyle = ringGrad;
      ctx.fill();

      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, avatarSize / 2, 0, Math.PI * 2);
      ctx.clip();
      if (avatarImg) {
        ctx.drawImage(avatarImg, pad, y, avatarSize, avatarSize);
      } else {
        ctx.fillStyle = st.cardBg;
        ctx.fillRect(pad, y, avatarSize, avatarSize);
        ctx.fillStyle = st.textMain;
        ctx.font = "700 42px system-ui, -apple-system, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(getInitials(profile.username), cx, cy);
        ctx.textAlign = "left";
      }
      ctx.restore();

      const infoX = pad + avatarSize + 36;
      ctx.textBaseline = "alphabetic";
      ctx.fillStyle = st.textMain;
      ctx.font = `800 ${isStory ? 56 : 48}px system-ui, -apple-system, sans-serif`;
      ctx.fillText(`@${profile.username}`, infoX, y + (isStory ? 50 : 46));

      if (profile.fullName) {
        ctx.fillStyle = st.textMuted;
        ctx.font = `600 ${isStory ? 34 : 30}px system-ui, -apple-system, sans-serif`;
        ctx.fillText(profile.fullName, infoX, y + (isStory ? 114 : 92));
      }

      // Inline stats inside header
      const inlineY = y + (profile.fullName ? (isStory ? 174 : 136) : (isStory ? 122 : 96));
      let statCursorX = infoX;
      const inlineStats = [
        { val: formatCompact(profile.posts), label: "posts" },
        { val: formatCompact(profile.followers), label: "followers" },
        { val: formatCompact(profile.following), label: "following" },
      ];
      inlineStats.forEach((s) => {
        ctx.fillStyle = st.textMain;
        ctx.font = `800 ${isStory ? 30 : 27}px system-ui, -apple-system, sans-serif`;
        ctx.fillText(s.val, statCursorX, inlineY);
        statCursorX += ctx.measureText(s.val).width + 8;

        ctx.fillStyle = st.textMuted;
        ctx.font = `500 ${isStory ? 27 : 25}px system-ui, -apple-system, sans-serif`;
        ctx.fillText(s.label, statCursorX, inlineY);
        statCursorX += ctx.measureText(s.label).width + 28;
      });

      const headerBlockH = Math.max(avatarSize, inlineY - y);
      y += headerBlockH + (isStory ? 56 : isSquare ? 40 : 34);

      // Clean borderless Bio text
      if (profile.bio) {
        ctx.font = `500 ${isStory ? 32 : isSquare ? 26 : 28}px system-ui, -apple-system, sans-serif`;
        const bioMaxLines = publicAnalytics
          ? isStory
            ? 3
            : isSquare
              ? 2
              : 2
          : isStory
            ? 6
            : 4;
        const bioLines = wrapTextLines(ctx, profile.bio, contentW, bioMaxLines);
        ctx.fillStyle = st.textMuted;
        bioLines.forEach((line, li) => {
          ctx.fillText(line, pad, y + 22 + li * 36);
        });
        y += bioLines.length * 36 + (isStory ? 60 : isSquare ? 36 : 24);
      }

      if (publicAnalytics) {
        // 4-Metric Snapshot Strip
        const stripH = isStory ? 162 : isSquare ? 128 : 114;
        drawRoundedRect(ctx, pad, y, contentW, stripH, 24);
        ctx.fillStyle = st.cardBg;
        ctx.fill();
        ctx.strokeStyle = st.border;
        ctx.lineWidth = 2;
        ctx.stroke();

        const metrics = [
          {
            label: "Avg. Likes",
            val:
              publicAnalytics.avgLikes !== null
                ? formatCompact(publicAnalytics.avgLikes)
                : "Hidden",
          },
          { label: "Avg. Comments", val: formatCompact(publicAnalytics.avgComments) },
          { label: "Engagement", val: publicAnalytics.engagement },
          { label: "Top Format", val: publicAnalytics.topFormat },
        ];

        const colW = contentW / 4;
        metrics.forEach((m, idx) => {
          const mx = pad + idx * colW + colW / 2;
          if (idx > 0) {
            ctx.beginPath();
            ctx.moveTo(pad + idx * colW, y + 24);
            ctx.lineTo(pad + idx * colW, y + stripH - 24);
            ctx.strokeStyle = st.border;
            ctx.lineWidth = 1.5;
            ctx.stroke();
          }
          ctx.textAlign = "center";
          ctx.fillStyle = st.textMuted;
          ctx.font = "600 21px system-ui, -apple-system, sans-serif";
          ctx.fillText(m.label, mx, y + 44);
          ctx.fillStyle = st.textMain;
          ctx.font = "800 36px system-ui, -apple-system, sans-serif";
          ctx.fillText(m.val, mx, y + stripH - 30);
        });
        ctx.textAlign = "left";
        y += stripH + (isStory ? 64 : isSquare ? 38 : 24);

        // Top Recent & Top Liked Post Cards
        const hasTags = publicAnalytics.topTags.length > 0;
        const postGap = 24;
        const postCardW = (contentW - postGap) / 2;

        const postCards = [
          {
            badge: "TOP RECENT",
            post: publicAnalytics.topRecent,
            img: recentImg,
          },
          {
            badge: "TOP LIKED",
            post: publicAnalytics.topLiked,
            img: likedImg,
          },
        ];

        if (isSquare) {
          // Horizontal side-by-side cards with 4:5 portrait thumbnails in Square mode
          const postCardH = 264;
          const thumbW = 176;
          const thumbH = 220;
          postCards.forEach((item, idx) => {
            const px = pad + idx * (postCardW + postGap);
            drawRoundedRect(ctx, px, y, postCardW, postCardH, 24);
            ctx.fillStyle = st.cardBg;
            ctx.fill();
            ctx.strokeStyle = st.border;
            ctx.lineWidth = 2;
            ctx.stroke();

            const imgX = px + 22;
            const imgY = y + 22;
            if (item.img) {
              drawCoverImage(ctx, item.img, imgX, imgY, thumbW, thumbH, 16);
            } else {
              drawRoundedRect(ctx, imgX, imgY, thumbW, thumbH, 16);
              ctx.fillStyle = "rgba(255,255,255,0.04)";
              ctx.fill();
            }

            const tx = imgX + thumbW + 22;
            ctx.fillStyle = st.accent;
            ctx.font = "700 18px system-ui, -apple-system, sans-serif";
            ctx.fillText(item.badge, tx, y + 72);

            ctx.fillStyle = st.textMain;
            ctx.font = "800 30px system-ui, -apple-system, sans-serif";
            ctx.fillText(
              item.post.likesHidden
                ? item.post.type
                : `${formatCompact(item.post.likes)} likes`,
              tx,
              y + 126
            );

            ctx.fillStyle = st.textMuted;
            ctx.font = "500 20px system-ui, -apple-system, sans-serif";
            ctx.fillText(item.post.type, tx, y + 164);
            ctx.fillText(item.post.date, tx, y + 192);
          });
          y += postCardH + 42;
        } else {
          // 9:16 Story & 4:5 Feed (both use 4:5 portrait photo boxes so nothing trims)
          const imgPad = 18;
          const imgW = postCardW - imgPad * 2;
          const imgH = isStory ? Math.round(imgW * 1.25) : Math.round(imgW * 1.12);
          const postCardH = 54 + imgH + 84;

          postCards.forEach((item, idx) => {
            const px = pad + idx * (postCardW + postGap);
            drawRoundedRect(ctx, px, y, postCardW, postCardH, 26);
            ctx.fillStyle = st.cardBg;
            ctx.fill();
            ctx.strokeStyle = st.border;
            ctx.lineWidth = 2;
            ctx.stroke();

            ctx.font = "700 20px system-ui, -apple-system, sans-serif";
            ctx.fillStyle = st.accent;
            ctx.textBaseline = "alphabetic";
            ctx.fillText(item.badge, px + 22, y + 38);

            const imgTop = y + 54;
            if (item.img) {
              drawCoverImage(ctx, item.img, px + imgPad, imgTop, imgW, imgH, 16);
            } else {
              drawRoundedRect(ctx, px + imgPad, imgTop, imgW, imgH, 16);
              ctx.fillStyle = "rgba(255,255,255,0.04)";
              ctx.fill();
            }

            const infoY = imgTop + imgH + 36;
            ctx.fillStyle = st.textMain;
            ctx.font = "800 30px system-ui, -apple-system, sans-serif";
            ctx.fillText(
              item.post.likesHidden
                ? item.post.type
                : `${formatCompact(item.post.likes)} likes`,
              px + 22,
              infoY
            );

            ctx.fillStyle = st.textMuted;
            ctx.font = "500 21px system-ui, -apple-system, sans-serif";
            ctx.fillText(
              `${item.post.type} · ${item.post.date}`,
              px + 22,
              infoY + 28
            );
          });

          y += postCardH + (isStory ? 76 : 26);
        }

        // Visible Pill Hashtags
        if (hasTags) {
          ctx.font = "700 24px system-ui, -apple-system, sans-serif";
          const tagGap = 14;
          const tagWidths = publicAnalytics.topTags.map(
            (t) => ctx.measureText(t).width + 38
          );
          const totalTagsW =
            tagWidths.reduce((a, b) => a + b, 0) +
            tagGap * (publicAnalytics.topTags.length - 1);
          let tx = (w - totalTagsW) / 2;

          publicAnalytics.topTags.forEach((tag, idx) => {
            const tw = tagWidths[idx];
            drawRoundedRect(ctx, tx, y, tw, 46, 23);
            ctx.fillStyle = st.cardBg;
            ctx.fill();
            ctx.strokeStyle = st.border;
            ctx.lineWidth = 1.5;
            ctx.stroke();

            ctx.fillStyle = st.textMain;
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText(tag, tx + tw / 2, y + 24);
            tx += tw + tagGap;
          });
          ctx.textAlign = "left";
          ctx.textBaseline = "alphabetic";
        }
      }

      // Consistent Footer Branding across all cards
      ctx.fillStyle = st.textMuted;
      ctx.font = "600 24px system-ui, -apple-system, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("by InstaWrapped", w / 2, h - 40);
      ctx.textAlign = "left";

      setRendering(false);
    }

    drawCard();
    return () => {
      cancelled = true;
    };
  }, [profile, publicAnalytics, ratio, activeStyle]);

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement("a");
    link.download = `instawrapped-${profile.username}-${styleId}-${ratio.replace(":", "x")}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  };

  const handleCopy = async () => {
    const canvas = canvasRef.current;
    if (!canvas || typeof ClipboardItem === "undefined") return;
    canvas.toBlob(async (blob) => {
      if (!blob) return;
      try {
        await navigator.clipboard.write([
          new ClipboardItem({ "image/png": blob }),
        ]);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } catch {
        // Ignore if clipboard image copy is blocked
      }
    }, "image/png");
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-2xl border border-[#dbdbdb] dark:border-[#262626] bg-white dark:bg-[#121212] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-[#efefef] dark:border-[#262626] px-5 py-3.5">
          <div>
            <h3 className="text-base font-bold text-[#262626] dark:text-[#e0e0e0]">
              {publicAnalytics ? "Share Creator Snapshot" : "Share Profile Card"}
            </h3>
            <p className="text-xs sm:text-sm text-[#737373] dark:text-[#a8a8a8]">
              {publicAnalytics
                ? "Includes bio, stats, top recent and top liked posts"
                : "Public profile card with bio and stats"}
            </p>
          </div>
          <button
            type="button"
            aria-label="Close share card"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full text-[#737373] hover:bg-[#efefef] dark:hover:bg-[#262626] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Controls: Ratio + Aesthetic Style Presets */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[#efefef] dark:border-[#262626] px-5 py-2.5">
          <div className="inline-flex rounded-lg border border-[#dbdbdb] dark:border-[#262626] bg-[#fafafa] dark:bg-[#1a1a1a] p-0.5 text-xs font-semibold">
            {(Object.keys(RATIO_DIMENSIONS) as CardRatio[]).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRatio(r)}
                className={`rounded-md px-2.5 py-1 transition-colors cursor-pointer ${ratio === r
                    ? "bg-white dark:bg-[#262626] text-[#262626] dark:text-[#e0e0e0] shadow-xs"
                    : "text-[#737373] dark:text-[#a8a8a8] hover:text-[#262626] dark:hover:text-[#e0e0e0]"
                  }`}
              >
                {RATIO_DIMENSIONS[r].label}
              </button>
            ))}
          </div>

          <div className="relative" ref={styleMenuRef}>
            <button
              type="button"
              onClick={() => setStyleMenuOpen((prev) => !prev)}
              className="inline-flex items-center gap-2 rounded-lg border border-[#dbdbdb] dark:border-[#262626] bg-[#fafafa] dark:bg-[#1a1a1a] px-3 py-1.5 text-xs font-semibold text-[#262626] dark:text-[#e0e0e0] hover:bg-[#efefef] dark:hover:bg-[#222222] transition-colors cursor-pointer"
            >
              <Palette className="h-3.5 w-3.5 text-[#737373] dark:text-[#a8a8a8]" />
              <span>{activeStyle.name}</span>
              <ChevronDown
                className={`h-3.5 w-3.5 text-[#737373] transition-transform ${styleMenuOpen ? "rotate-180" : ""
                  }`}
              />
            </button>

            {styleMenuOpen && (
              <div className="absolute right-0 z-20 mt-1.5 max-h-64 w-40 overflow-y-auto rounded-xl border border-[#dbdbdb] dark:border-[#262626] bg-white dark:bg-[#1a1a1a] p-1 shadow-xl">
                {[...CARD_STYLES]
                  .sort((a, b) => a.name.localeCompare(b.name))
                  .map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      setStyleId(preset.id);
                      setStyleMenuOpen(false);
                    }}
                    className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${styleId === preset.id
                        ? "bg-[#efefef] dark:bg-[#262626] font-semibold text-[#262626] dark:text-[#e0e0e0]"
                        : "text-[#525252] dark:text-[#a8a8a8] hover:bg-[#fafafa] dark:hover:bg-[#222222]"
                      }`}
                  >
                    <span>{preset.name}</span>
                    {styleId === preset.id && (
                      <Check className="h-3.5 w-3.5 text-[#0095f6]" />
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Live Canvas Preview */}
        <div className="flex items-center justify-center bg-[#f4f4f5] dark:bg-[#080808] p-4 sm:p-6">
          <canvas
            ref={canvasRef}
            className={`max-h-[52vh] w-auto rounded-xl shadow-xl transition-opacity ${rendering ? "opacity-60" : "opacity-100"
              }`}
          />
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-2.5 border-t border-[#efefef] dark:border-[#262626] px-5 py-3.5">
          <Button
            variant="secondary"
            size="sm"
            onClick={handleCopy}
            disabled={rendering}
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-[#10b981]" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span>Copy PNG</span>
              </>
            )}
          </Button>
          <Button size="sm" onClick={handleDownload} disabled={rendering}>
            <Download className="h-3.5 w-3.5" />
            <span>Download PNG</span>
          </Button>
        </div>
      </div>
    </div>
  );
}
