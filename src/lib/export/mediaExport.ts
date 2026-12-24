import JSZip from "jszip";
import type { WrappedReportData } from "@/types";
import { formatCompactCount, formatCount } from "@/lib/formatters";
import {
  getChapterAtMs,
  getTotalVideoMs,
} from "./cosmic/types";
import { drawParallaxStarfield } from "./cosmic/starfield";
import { drawCelestialStory } from "./cosmic/celestial";
import { drawInterstellarChapterLayout } from "./cosmic/chapterLayout";
import { preloadCosmicAssets } from "./cosmic/assets";
import { preloadCapturedAssets } from "./captured/assets";
import {
  startCapturedAudioTrack,
  type CapturedAudioHandle,
  type CapturedAudioOptions,
} from "./captured/audio";
import { CAPTURED_TOTAL_MS, getCapturedAtMs } from "./captured/timeline";
import { drawCapturedScene } from "./captured/scenes";
import {
  startMercuryAudioTrack,
  type MercuryAudioHandle,
  type MercuryAudioOptions,
} from "./mercury/audio";
import { drawMercuryScene } from "./mercury/layouts";
import { MERCURY_TOTAL_MS, getMercuryAtMs } from "./mercury/timeline";
import { preloadAbyssAssets } from "./abyss/assets";
import {
  startAbyssAudioTrack,
  type AbyssAudioHandle,
  type AbyssAudioOptions,
} from "./abyss/audio";
import { drawAbyssScene } from "./abyss/layouts";
import { ABYSS_TOTAL_MS, getAbyssAtMs } from "./abyss/timeline";
import {
  startVelocityAudioTrack,
  type VelocityAudioHandle,
  type VelocityAudioOptions,
} from "./velocity/audio";
import { drawVelocitySlide } from "./velocity/layouts";
import { preloadVelocityAssets } from "./velocity/renderer";
import { VELOCITY_SCENES, VELOCITY_TOTAL_MS, getVelocityAtMs } from "./velocity/timeline";

export {
  ABYSS_TOTAL_MS,
  CAPTURED_TOTAL_MS,
  MERCURY_TOTAL_MS,
  VELOCITY_TOTAL_MS,
  getAbyssAtMs,
  getCapturedAtMs,
  getChapterAtMs,
  getMercuryAtMs,
  getTotalVideoMs,
  getVelocityAtMs,
  preloadAbyssAssets,
  preloadCapturedAssets,
  preloadCosmicAssets,
  preloadVelocityAssets,
  startAbyssAudioTrack,
  startCapturedAudioTrack,
  startMercuryAudioTrack,
  startVelocityAudioTrack,
  type AbyssAudioHandle,
  type AbyssAudioOptions,
  type CapturedAudioHandle,
  type CapturedAudioOptions,
  type MercuryAudioHandle,
  type MercuryAudioOptions,
  type VelocityAudioHandle,
  type VelocityAudioOptions,
};

export type CardRatio = "wide" | "9:16" | "4:5" | "1:1";

export type VideoDesignId =
  | "editorial"
  | "captured"
  | "mercury"
  | "abyss"
  | "velocity";

export const VIDEO_DESIGNS: Array<{ id: VideoDesignId; label: string }> = [
  { id: "editorial", label: "Universe · Cosmic" },
  { id: "captured", label: "Journey · Unfolded" },
  { id: "mercury", label: "Mercury · Liquid" },
  { id: "abyss", label: "Abyss · Ocean" },
  { id: "velocity", label: "Velocity · Roadtrip" },
];

export interface StatCell {
  value: string;
  label: string;
}

export type SlideIconType =
  | "user"
  | "circle"
  | "heart"
  | "dm"
  | "trophy"
  | "search"
  | "persona"
  | "sparkles";

export interface WrappedSlide {
  eyebrow: string;
  badge: string;
  icon: SlideIconType;
  title: string;
  stat: string;
  subtitle: string;
  stats?: StatCell[];
  list?: string[];
  colors: [string, string, string];
}

export function buildWrappedSlides(
  data: WrappedReportData,
  options: { hideNames?: boolean } = {}
): WrappedSlide[] {
  const hideNames = Boolean(options.hideNames);
  const yearLabel = `${data.latestYear ?? new Date().getFullYear()}`;

  return [
    {
      eyebrow: `WRAPPED • ${yearLabel}`,
      badge: data.username.slice(0, 2).toUpperCase(),
      icon: "user",
      title: `@${data.username}`,
      stat: `${formatCompactCount(
        data.likesCount + data.savedCount + data.commentsCount + data.messagesCount
      )} Total Actions`,
      subtitle: data.fullName
        ? `${data.fullName}'s year on Instagram, distilled into numbers.`
        : "Your year on Instagram, distilled into numbers.",
      stats: [
        { value: formatCompactCount(data.followersCount), label: "Followers" },
        { value: formatCompactCount(data.likesCount), label: "Likes" },
        { value: formatCompactCount(data.messagesCount), label: "Messages" },
        { value: formatCompactCount(data.savedCount), label: "Saved" },
      ],
      colors: ["#1a0b2e", "#831843", "#f97316"],
    },
    {
      eyebrow: "YOUR CIRCLE • CONNECTIONS",
      badge: "02",
      icon: "circle",
      title: `${formatCompactCount(data.followersCount)} Followers`,
      stat: `${formatCompactCount(data.mutualsCount)} Mutuals`,
      subtitle: "How your Instagram network stacks up.",
      stats: [
        { value: formatCompactCount(data.followingCount), label: "Following" },
        { value: formatCompactCount(data.mutualsCount), label: "Mutuals" },
        {
          value: formatCompactCount(
            data.notFollowingBackCount ?? data.notFollowingBack.length
          ),
          label: "Non-Mutuals",
        },
        {
          value: formatCompactCount(data.fansCount ?? data.fans.length),
          label: "Fans",
        },
      ],
      colors: ["#0f0c29", "#5b21b6", "#ec4899"],
    },
    {
      eyebrow: "ENGAGEMENT • LIKES & SAVES",
      badge: "03",
      icon: "heart",
      title: `${formatCompactCount(data.likesCount)} Likes`,
      stat: `${formatCompactCount(data.savedCount)} Saved Posts`,
      subtitle: "Every tap and reaction across your feed.",
      stats: [
        { value: formatCompactCount(data.likesCount), label: "Likes Given" },
        { value: formatCompactCount(data.savedCount), label: "Saved" },
        { value: formatCompactCount(data.commentsCount), label: "Comments" },
        { value: formatCompactCount(data.storyInteractionsCount), label: "Stories" },
      ],
      colors: ["#2d0a18", "#dc2626", "#fb923c"],
    },
    {
      eyebrow: "IN THE DMS • MESSAGING",
      badge: "DM",
      icon: "dm",
      title: `${formatCompactCount(data.messagesCount)} Messages`,
      stat: hideNames
        ? `${formatCompactCount(data.conversationsCount ?? data.topConversations.length)} Chats`
        : data.topConversations[0]?.label
          ? `Top Chat: ${data.topConversations[0].label}`
          : "Quiet Inbox",
      subtitle: "Your messaging activity at a glance.",
      stats: [
        {
          value: formatCompactCount(data.conversationsCount ?? data.topConversations.length),
          label: "Chats",
        },
        {
          value: data.topConversations[0]
            ? formatCompactCount(data.topConversations[0].count)
            : "0",
          label: "Top Chat Msgs",
        },
        {
          value: formatCompactCount(data.messagesSent ?? 0),
          label: "Sent",
        },
        {
          value: formatCompactCount(data.messagesReceived ?? 0),
          label: "Received",
        },
      ],
      colors: ["#091540", "#1d4ed8", "#7c3aed"],
    },
    (() => {
      const hasTopCreator = Boolean(data.topLikedCreators[0]);
      const creatorLikesStats = [
        {
          value: formatCompactCount(data.postLikesCount ?? data.likesCount),
          label: "Post Likes",
        },
        {
          value: formatCompactCount(data.commentLikesCount ?? 0),
          label: "Comment Likes",
        },
        hasTopCreator
          ? {
              value: formatCompactCount(data.topLikedCreators[0].count),
              label: "#1 Creator",
            }
          : {
              value: formatCompactCount(data.commentsCount),
              label: "Comments",
            },
        {
          value: formatCompactCount(data.savedCount),
          label: "Saved Posts",
        },
      ];

      return {
        eyebrow: "TOP LIKED CREATORS",
        badge: "#1",
        icon: "trophy" as const,
        title: hideNames
          ? `${formatCompactCount(data.likesCount)} Likes`
          : data.topLikedCreators[0]?.label ?? `${formatCompactCount(data.likesCount)} Likes`,
        stat: hideNames
          ? hasTopCreator
            ? `${formatCompactCount(data.topLikedCreators[0].count)} on #1 Creator`
            : `${formatCompactCount(data.savedCount)} Saved Posts`
          : data.topLikedCreators[0]
            ? `${formatCompactCount(data.topLikedCreators[0].count)} likes`
            : `${formatCompactCount(data.savedCount)} Saved Posts`,
        subtitle: hideNames
          ? "Your total likes across posts and comments."
          : hasTopCreator
            ? "Accounts you double-tapped the most."
            : "Your total likes across posts and comments.",
        ...(hideNames || data.topLikedCreators.length <= 1
          ? {
              stats: creatorLikesStats,
            }
          : {
              list: data.topLikedCreators
                .slice(0, 5)
                .map((c, i) => `${i + 1}. ${c.label} (${formatCompactCount(c.count)})`),
            }),
        colors: ["#022c22", "#0d9488", "#06b6d4"] as [string, string, string],
      };
    })(),
    (() => {
      const hasSearches = data.searchesCount > 0 || data.topSearches.length > 0;
      if (hideNames) {
        return {
          eyebrow: "TOP CHATS & SEARCHES",
          badge: "06",
          icon: "search" as const,
          title: `${formatCompactCount(data.searchesCount)} Searches`,
          stat: `${formatCompactCount(data.conversationsCount ?? data.topConversations.length)} Active Chats`,
          subtitle: "Your search and inbox volume in numbers.",
          stats: [
            {
              value: formatCompactCount(data.accountSearchesCount ?? 0),
              label: "Account Searches",
            },
            {
              value: formatCompactCount(data.keywordSearchesCount ?? data.searchesCount),
              label: "Keyword Searches",
            },
            {
              value: formatCompactCount(data.topConversations[0]?.count ?? 0),
              label: "#1 Chat Msgs",
            },
            {
              value: formatCompactCount(data.messagesCount),
              label: "Total DMs",
            },
          ],
          colors: ["#0c1445", "#0284c7", "#4f46e5"] as [string, string, string],
        };
      }
      if (hasSearches) {
        return {
          eyebrow: "TOP CHATS & SEARCHES",
          badge: "06",
          icon: "search" as const,
          title: data.topSearches[0]?.label
            ? `"${data.topSearches[0].label}"`
            : `${formatCompactCount(data.searchesCount)} Searches`,
          stat: `${formatCompactCount(data.searchesCount)} Total Searches`,
          subtitle: "Your most searched topics.",
          ...(data.topSearches.length > 1
            ? {
                list: data.topSearches
                  .slice(0, 5)
                  .map((s, i) => `${i + 1}. ${s.label} (${formatCompactCount(s.count)}x)`),
              }
            : {
                stats: [
                  { value: formatCompactCount(data.accountSearchesCount ?? 0), label: "Accounts" },
                  { value: formatCompactCount(data.keywordSearchesCount ?? data.searchesCount), label: "Keywords" },
                  { value: formatCompactCount(data.conversationsCount ?? data.topConversations.length), label: "Active Chats" },
                  { value: formatCompactCount(data.messagesCount), label: "Total DMs" },
                ],
              }),
          colors: ["#0c1445", "#0284c7", "#4f46e5"] as [string, string, string],
        };
      }
      if (data.topCommentedCreators.length > 0) {
        return {
          eyebrow: "TOP COMMENTED CREATORS",
          badge: "06",
          icon: "sparkles" as const,
          title: data.topCommentedCreators[0].label,
          stat: `${formatCompactCount(data.topCommentedCreators[0].count)} comments`,
          subtitle: "Creators whose posts sparked your replies.",
          ...(data.topCommentedCreators.length > 1
            ? {
                list: data.topCommentedCreators
                  .slice(0, 5)
                  .map((c, i) => `${i + 1}. ${c.label} (${formatCompactCount(c.count)})`),
              }
            : {
                stats: [
                  { value: formatCompactCount(data.commentsCount), label: "Comments" },
                  { value: formatCompactCount(data.savedCount), label: "Saved Posts" },
                  { value: formatCompactCount(data.mutualsCount), label: "Mutuals" },
                  { value: formatCompactCount(data.storyInteractionsCount), label: "Story Taps" },
                ],
              }),
          colors: ["#0c1445", "#0284c7", "#4f46e5"] as [string, string, string],
        };
      }
      return {
        eyebrow: "YOUR INNER CIRCLE",
        badge: "06",
        icon: "sparkles" as const,
        title: `${formatCompactCount(data.mutualsCount)} Mutuals`,
        stat: `${formatCompactCount(data.followersCount)} Followers`,
        subtitle: "Your connections and story interactions.",
        stats: [
          { value: formatCompactCount(data.mutualsCount), label: "Mutuals" },
          { value: formatCompactCount(data.followersCount), label: "Followers" },
          { value: formatCompactCount(data.followingCount), label: "Following" },
          { value: formatCompactCount(data.storyInteractionsCount), label: "Story Taps" },
        ],
        colors: ["#0c1445", "#0284c7", "#4f46e5"] as [string, string, string],
      };
    })(),
    {
      eyebrow: "YOUR IG CHARACTER",
      badge: "ID",
      icon: "persona",
      title: data.persona.title,
      stat: "Persona Match",
      subtitle: data.persona.description,
      stats: hideNames
        ? [
          { value: formatCompactCount(data.likesCount), label: "Total Likes" },
          { value: formatCompactCount(data.messagesCount), label: "Total Messages" },
        ]
        : [
          data.topLikedCreators[0]?.label
            ? { value: data.topLikedCreators[0].label, label: "Top Creator" }
            : { value: formatCompactCount(data.likesCount), label: "Total Likes" },
          data.topConversations[0]?.label
            ? { value: data.topConversations[0].label, label: "Top Chat" }
            : { value: formatCompactCount(data.messagesCount), label: "Total Messages" },
        ],
      colors: ["#09090b", "#701a75", "#4c1d95"],
    },
    {
      eyebrow: `THAT'S A WRAP • ${yearLabel}`,
      badge: "IG",
      icon: "sparkles",
      title: "That's a Wrap",
      stat: data.fullName || `${yearLabel} Edition`,
      subtitle: "Share your Insta Wrapped with friends.",
      stats: [
        { value: formatCompactCount(data.commentsCount), label: "Comments" },
        { value: formatCompactCount(data.searchesCount), label: "Searches" },
        { value: formatCompactCount(data.storyInteractionsCount), label: "Stories" },
        { value: formatCompactCount(data.mutualsCount), label: "Mutuals" },
      ],
      colors: ["#1e1b4b", "#be185d", "#2563eb"],
    },
    {
      eyebrow: `MY EXPORT SUMMARY • ${yearLabel}`,
      badge: "ALL",
      icon: "trophy",
      title: "Export Summary",
      stat: data.persona.title,
      subtitle: `Your ${yearLabel} Instagram Wrapped.`,
      stats: [
        { value: formatCompactCount(data.followersCount), label: "Followers" },
        { value: formatCompactCount(data.followingCount), label: "Following" },
        { value: formatCompactCount(data.likesCount), label: "Likes" },
        { value: formatCompactCount(data.savedCount), label: "Saved" },
        { value: formatCount(data.commentsCount), label: "Comments" },
        { value: formatCount(data.messagesCount), label: "Messages" },
      ],
      colors: ["#120822", "#831843", "#ea580c"],
    },
  ];
}

function getCanvasDimensions(ratio: CardRatio): { width: number; height: number } {
  switch (ratio) {
    case "9:16":
      return { width: 1080, height: 1920 };
    case "4:5":
      return { width: 1080, height: 1350 };
    case "1:1":
      return { width: 1080, height: 1080 };
    case "wide":
    default:
      return { width: 1600, height: 1200 };
  }
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(" ");
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function easeOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - c, 3);
}

function easeOutBack(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(c - 1, 3) + c1 * Math.pow(c - 1, 2);
}

function segmentProgress(progress: number, start: number, end: number): number {
  if (progress >= 1) return 1;
  if (progress <= start) return 0;
  return Math.min(1, (progress - start) / Math.max(0.001, end - start));
}

export function animateNumericText(text: string, progress: number): string {
  if (progress >= 1) return text;
  const match = text.match(/^([\d,]+(?:\.\d+)?)([KMB]?)(\b.*)?$/i);
  if (!match) return text;
  const rawNum = parseFloat(match[1].replace(/,/g, ""));
  if (!Number.isFinite(rawNum) || rawNum === 0) return text;
  const suffixUnit = match[2] ?? "";
  const rest = match[3] ?? "";
  const current = rawNum * easeOutCubic(progress);
  const formatted = match[1].includes(".")
    ? current.toFixed(1)
    : Math.round(current).toLocaleString("en-US");
  return `${formatted}${suffixUnit}${rest}`;
}

function parseHex(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  const full =
    clean.length === 3
      ? clean
        .split("")
        .map((c) => c + c)
        .join("")
      : clean;
  const n = parseInt(full, 16);
  if (Number.isNaN(n)) return [20, 20, 40];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function lerpColorRgba(
  hexA: string,
  hexB: string,
  t: number,
  alpha: number
): string {
  const [r1, g1, b1] = parseHex(hexA);
  const [r2, g2, b2] = parseHex(hexB);
  const r = Math.round(r1 + (r2 - r1) * t);
  const g = Math.round(g1 + (g2 - g1) * t);
  const b = Math.round(b1 + (b2 - b1) * t);
  return `rgba(${r},${g},${b},${alpha})`;
}

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

interface Camera3D {
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  roll: number;
  fov: number;
}

function project3D(
  world: Vec3,
  cam: Camera3D,
  cx: number,
  cy: number
): { x: number; y: number; scale: number; z: number } | null {
  // Translate relative to camera
  const dx = world.x - cam.x;
  const dy = world.y - cam.y;
  const dz = world.z - cam.z;
  // Apply inverse camera rotation (yaw, pitch, roll)
  const cosY = Math.cos(-cam.yaw);
  const sinY = Math.sin(-cam.yaw);
  const x1 = dx * cosY + dz * sinY;
  const z1 = -dx * sinY + dz * cosY;

  const cosP = Math.cos(-cam.pitch);
  const sinP = Math.sin(-cam.pitch);
  const y2 = dy * cosP - z1 * sinP;
  const z2 = dy * sinP + z1 * cosP;

  if (z2 <= 0.35) return null;

  const cosR = Math.cos(-cam.roll);
  const sinR = Math.sin(-cam.roll);
  const xr = x1 * cosR - y2 * sinR;
  const yr = x1 * sinR + y2 * cosR;

  const scale = cam.fov / z2;
  return {
    x: cx + xr * scale,
    y: cy + yr * scale,
    scale,
    z: z2,
  };
}

function drawMeteor(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  vx: number,
  vy: number,
  size: number,
  intensity = 1,
  seedOffset = 0
): void {
  const speed = Math.hypot(vx, vy) || 1;
  const nx = vx / speed;
  const ny = vy / speed;
  const tailLen = size * 18;

  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, intensity));

  // Outer fiery plasma tail
  const tailGrad = ctx.createLinearGradient(
    x,
    y,
    x - nx * tailLen,
    y - ny * tailLen
  );
  tailGrad.addColorStop(0, "rgba(255, 240, 180, 0.92)");
  tailGrad.addColorStop(0.22, "rgba(249, 115, 22, 0.65)");
  tailGrad.addColorStop(0.58, "rgba(220, 38, 38, 0.25)");
  tailGrad.addColorStop(1, "rgba(0, 0, 0, 0)");

  const perpX = -ny;
  const perpY = nx;
  ctx.fillStyle = tailGrad;
  ctx.beginPath();
  ctx.moveTo(x + perpX * size * 0.95, y + perpY * size * 0.95);
  ctx.quadraticCurveTo(
    x - nx * tailLen * 0.45 + perpX * size * 0.45,
    y - ny * tailLen * 0.45 + perpY * size * 0.45,
    x - nx * tailLen,
    y - ny * tailLen
  );
  ctx.quadraticCurveTo(
    x - nx * tailLen * 0.45 - perpX * size * 0.45,
    y - ny * tailLen * 0.45 - perpY * size * 0.45,
    x - perpX * size * 0.95,
    y - perpY * size * 0.95
  );
  ctx.closePath();
  ctx.fill();

  // Trailing fire embers & sparks
  for (let i = 0; i < 16; i++) {
    const t = (i + 1) / 16;
    const wobble = Math.sin(seedOffset * 7.3 + i * 2.1) * size * (0.4 + t * 1.4);
    const ex = x - nx * tailLen * t * 0.95 + perpX * wobble;
    const ey = y - ny * tailLen * t * 0.95 + perpY * wobble;
    const er = Math.max(1, size * (0.34 * (1 - t * 0.72)));
    ctx.fillStyle =
      i % 3 === 0
        ? `rgba(254, 240, 138, ${(0.85 * (1 - t)).toFixed(3)})`
        : `rgba(249, 115, 22, ${(0.75 * (1 - t)).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(ex, ey, er, 0, Math.PI * 2);
    ctx.fill();
  }

  // Blazing radial corona around meteor head
  const coronaR = size * 3.4;
  const corona = ctx.createRadialGradient(x, y, size * 0.2, x, y, coronaR);
  corona.addColorStop(0, "rgba(255, 255, 255, 0.98)");
  corona.addColorStop(0.28, "rgba(253, 224, 71, 0.75)");
  corona.addColorStop(0.6, "rgba(249, 115, 22, 0.28)");
  corona.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = corona;
  ctx.beginPath();
  ctx.arc(x, y, coronaR, 0, Math.PI * 2);
  ctx.fill();

  // Shock-cone bow wave in front of meteor
  ctx.save();
  ctx.strokeStyle = "rgba(255, 237, 213, 0.55)";
  ctx.lineWidth = Math.max(1.2, size * 0.18);
  ctx.beginPath();
  ctx.arc(x - nx * size * 0.2, y - ny * size * 0.2, size * 1.45, Math.atan2(ny, nx) - 0.95, Math.atan2(ny, nx) + 0.95);
  ctx.stroke();
  ctx.restore();

  // Craggy dark rocky meteoroid core with molten leading-edge rim
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.atan2(ny, nx));
  ctx.fillStyle = "#1c1917";
  ctx.strokeStyle = "rgba(253, 186, 116, 0.95)";
  ctx.lineWidth = Math.max(1.5, size * 0.22);
  ctx.beginPath();
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const r = size * (0.62 + (i % 2) * 0.24);
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  ctx.restore();
}

function drawEarthHorizon(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  baseScale: number,
  sunXRatio: number,
  withCityLights = true
): void {
  const r = Math.max(width, height) * 0.92;
  const cx = width * 0.5;
  const cy = height + r * 0.84;

  // Blue Rayleigh-scattering atmospheric limb + warm golden sun-glint
  const limbGrad = ctx.createRadialGradient(cx, cy, r * 0.95, cx, cy, r * 1.07);
  limbGrad.addColorStop(0, "rgba(0, 0, 0, 0.98)");
  limbGrad.addColorStop(0.32, "rgba(56, 189, 248, 0.28)");
  limbGrad.addColorStop(0.65, "rgba(29, 78, 216, 0.12)");
  limbGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = limbGrad;
  ctx.fillRect(0, height * 0.45, width, height * 0.55);

  // Crisp bright rim line
  ctx.save();
  ctx.strokeStyle = "rgba(186, 230, 253, 0.42)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, r, Math.PI * 1.25, Math.PI * 1.75);
  ctx.stroke();

  // Golden optical sun-glint flare on the horizon
  const sunX = width * sunXRatio;
  const dx = sunX - cx;
  const sunY = cy - Math.sqrt(Math.max(0, r * r - dx * dx));
  const sunGlow = ctx.createRadialGradient(sunX, sunY, 2, sunX, sunY, baseScale * 0.22);
  sunGlow.addColorStop(0, "rgba(255, 255, 255, 0.95)");
  sunGlow.addColorStop(0.18, "rgba(253, 224, 71, 0.65)");
  sunGlow.addColorStop(0.45, "rgba(249, 115, 22, 0.22)");
  sunGlow.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = sunGlow;
  ctx.beginPath();
  ctx.arc(sunX, sunY, baseScale * 0.22, 0, Math.PI * 2);
  ctx.fill();

  // Subtle horizontal anamorphic sun streak
  const streakW = baseScale * 0.34;
  const hGrad = ctx.createLinearGradient(sunX - streakW, sunY, sunX + streakW, sunY);
  hGrad.addColorStop(0, "rgba(255,255,255,0)");
  hGrad.addColorStop(0.5, "rgba(255, 237, 213, 0.68)");
  hGrad.addColorStop(1, "rgba(255,255,255,0)");
  ctx.strokeStyle = hGrad;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(sunX - streakW, sunY);
  ctx.lineTo(sunX + streakW, sunY);
  ctx.stroke();

  // Tiny golden city-lights clusters on the dark planet surface
  if (withCityLights) {
    for (let i = 0; i < 42; i++) {
      const lx = width * (0.14 + ((i * 0.071 + Math.sin(i * 4.3) * 0.04) % 0.74));
      const ldx = lx - cx;
      const surfaceY = cy - Math.sqrt(Math.max(0, r * r - ldx * ldx));
      const ly = surfaceY + 10 + ((i * 19) % Math.max(12, Math.round(height - surfaceY - 12)));
      if (ly >= height - 4 || ly <= surfaceY + 6) continue;
      const la = 0.28 + (i % 4) * 0.14;
      ctx.fillStyle = `rgba(253, 186, 116, ${la.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(lx, ly, (i % 3 === 0 ? 1.8 : 1.1) * (baseScale / 1080), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawCrescentPlanet(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  r: number
): void {
  ctx.save();
  // Dark planet sphere
  ctx.fillStyle = "#06080f";
  ctx.beginPath();
  ctx.arc(px, py, r, 0, Math.PI * 2);
  ctx.fill();

  // Crescent sunlight shading on left/top-left limb
  const litGrad = ctx.createRadialGradient(
    px - r * 0.72,
    py - r * 0.38,
    r * 0.15,
    px - r * 0.18,
    py,
    r * 1.1
  );
  litGrad.addColorStop(0, "rgba(254, 240, 210, 0.78)");
  litGrad.addColorStop(0.4, "rgba(148, 163, 184, 0.28)");
  litGrad.addColorStop(0.72, "rgba(15, 23, 42, 0.08)");
  litGrad.addColorStop(1, "rgba(0, 0, 0, 0)");

  ctx.beginPath();
  ctx.arc(px, py, r, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = litGrad;
  ctx.fillRect(px - r, py - r, r * 2, r * 2);
  ctx.restore();

  // Crisp illuminated crescent rim
  ctx.save();
  ctx.strokeStyle = "rgba(253, 230, 195, 0.55)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(px, py, r, Math.PI * 0.72, Math.PI * 1.48);
  ctx.stroke();
  ctx.restore();
}

function drawSpiralGalaxy(
  ctx: CanvasRenderingContext2D,
  gx: number,
  gy: number,
  radius: number,
  rot: number
): void {
  ctx.save();
  ctx.translate(gx, gy);
  ctx.rotate(-0.48 + rot);
  ctx.scale(1, 0.44);

  // Warm galactic core
  const core = ctx.createRadialGradient(0, 0, 2, 0, 0, radius * 0.42);
  core.addColorStop(0, "rgba(255, 247, 237, 0.85)");
  core.addColorStop(0.35, "rgba(253, 186, 116, 0.36)");
  core.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.42, 0, Math.PI * 2);
  ctx.fill();

  // Logarithmic spiral arms of stars & dust
  for (let arm = 0; arm < 2; arm++) {
    const armOffset = arm * Math.PI;
    for (let i = 0; i < 65; i++) {
      const t = i / 65;
      const theta = armOffset + t * Math.PI * 2.6;
      const dist = radius * (0.08 + t * 0.92);
      const jitter = Math.sin(i * 9.7 + arm) * radius * 0.06 * t;
      const sx = Math.cos(theta) * dist + jitter;
      const sy = Math.sin(theta) * dist + jitter * 0.5;
      const alpha = (1 - t * 0.75) * 0.65;
      ctx.fillStyle =
        i % 4 === 0
          ? `rgba(186, 230, 253, ${alpha.toFixed(3)})`
          : `rgba(253, 224, 170, ${(alpha * 0.85).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, 1.2 + (1 - t) * 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawCosmicEvent(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  baseScale: number,
  slideIndex: number,
  p: number,
  globalTime: number,
  isAnimated: boolean
): { shakeX: number; shakeY: number } {
  if (!isAnimated) return { shakeX: 0, shakeY: 0 };

  const chapter = slideIndex % 9;
  const meteorSize = Math.max(7, baseScale * 0.011);
  let shakeX = 0;
  let shakeY = 0;

  if (chapter === 0) {
    // 01 | INTRO — Earth Horizon with City Lights + Blazing Diagonal Meteor Arrival
    drawEarthHorizon(ctx, width, height, baseScale, 0.68, true);
    const t = easeOutCubic(Math.min(1, p / 0.88));
    const mx = width * (-0.06 + t * 1.08);
    const my = height * (0.1 + t * 0.36);
    drawMeteor(ctx, mx, my, width * 1.08, height * 0.36, meteorSize * 1.15, Math.sin(Math.min(1, p) * Math.PI), globalTime);
  } else if (chapter === 1) {
    // 02 | YOUR CIRCLE — Crescent Planet + Thin Glowing Elliptical Orbit + Slingshot Meteor
    const ringX = width * 0.52;
    const ringY = height * 0.45;
    const ringR = baseScale * 0.3;
    const planetR = baseScale * 0.13;

    // Back half of elliptical orbit
    ctx.save();
    ctx.strokeStyle = "rgba(253, 186, 116, 0.38)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(ringX, ringY, ringR, ringR * 0.34, -0.22, Math.PI, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    drawCrescentPlanet(ctx, ringX, ringY, planetR);

    // Front half of elliptical orbit
    ctx.save();
    ctx.strokeStyle = "rgba(253, 210, 150, 0.55)";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(ringX, ringY, ringR, ringR * 0.34, -0.22, 0, Math.PI);
    ctx.stroke();
    ctx.restore();

    const angle = -Math.PI * 0.92 + p * Math.PI * 1.45;
    const rot = -0.22;
    const ex = Math.cos(angle) * ringR;
    const ey = Math.sin(angle) * ringR * 0.34;
    const mx = ringX + ex * Math.cos(rot) - ey * Math.sin(rot);
    const my = ringY + ex * Math.sin(rot) + ey * Math.cos(rot);
    const evx = -Math.sin(angle) * ringR;
    const evy = Math.cos(angle) * ringR * 0.34;
    const vx = evx * Math.cos(rot) - evy * Math.sin(rot);
    const vy = evx * Math.sin(rot) + evy * Math.cos(rot);
    drawMeteor(ctx, mx, my, vx, vy, meteorSize * 0.95, 0.95, globalTime);
  } else if (chapter === 2) {
    // 03 | LIKES & SAVES — Sunrise Flare over Earth Horizon + Rising Embers
    drawEarthHorizon(ctx, width, height, baseScale, 0.62 + p * 0.06, true);
    for (let i = 0; i < 18; i++) {
      const ex = width * (0.12 + ((i * 0.048) % 0.78));
      const ey = height * (0.95 - ((p * 0.7 + i * 0.08) % 0.75));
      const er = (1.4 + (i % 3) * 0.9) * (baseScale / 1080);
      const alpha = Math.sin(((height - ey) / height) * Math.PI) * 0.65;
      ctx.fillStyle = `rgba(253, 224, 71, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(ex + Math.sin(p * 5 + i) * 8, ey, er, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (chapter === 3) {
    // 04 | IN THE DMs — Hyperdrive Speed Streaks + Diagonal Meteor
    const cx = width * 0.5;
    const cy = height * 0.46;
    const warpAlpha = 0.25 + Math.sin(p * Math.PI) * 0.4;
    ctx.save();
    for (let i = 0; i < 82; i++) {
      const theta = (i / 82) * Math.PI * 2 + (i % 3) * 0.04;
      const r0 = baseScale * (0.1 + ((p * 1.8 + i * 0.09) % 0.65));
      const r1 = r0 + baseScale * (0.1 + (i % 4) * 0.04);
      ctx.strokeStyle =
        i % 3 === 0
          ? `rgba(224, 242, 254, ${(warpAlpha * 0.9).toFixed(3)})`
          : `rgba(147, 197, 253, ${(warpAlpha * 0.6).toFixed(3)})`;
      ctx.lineWidth = i % 4 === 0 ? 1.8 : 1.1;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(theta) * r0, cy + Math.sin(theta) * r0);
      ctx.lineTo(cx + Math.cos(theta) * r1, cy + Math.sin(theta) * r1);
      ctx.stroke();
    }
    ctx.restore();
    drawMeteor(ctx, width * (0.86 - p * 0.72), height * (0.2 + p * 0.54), -width * 0.72, height * 0.54, meteorSize, 0.9, globalTime);
  } else if (chapter === 4) {
    // 05 | TOP LIKED CREATORS — Shaded Asteroid Field + Collision Shockwave
    const impactX = width * 0.5;
    const impactY = height * 0.46;
    const impactP = 0.22;

    const drawShadedAsteroid = (rx: number, ry: number, rad: number, rot: number) => {
      ctx.save();
      ctx.translate(rx, ry);
      ctx.rotate(rot);
      ctx.beginPath();
      for (let a = 0; a < 10; a++) {
        const ang = (a / 10) * Math.PI * 2;
        const rr = rad * (0.72 + ((a * 7) % 5) * 0.08);
        const ax = Math.cos(ang) * rr;
        const ay = Math.sin(ang) * rr * 0.78;
        if (a === 0) ctx.moveTo(ax, ay);
        else ctx.lineTo(ax, ay);
      }
      ctx.closePath();
      const rockGrad = ctx.createLinearGradient(-rad, -rad, rad, rad);
      rockGrad.addColorStop(0, "#57534e");
      rockGrad.addColorStop(0.45, "#292524");
      rockGrad.addColorStop(1, "#09090b");
      ctx.fillStyle = rockGrad;
      ctx.fill();
      ctx.strokeStyle = "rgba(253, 210, 150, 0.32)";
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.restore();
    };

    // Ambient floating companion rocks
    drawShadedAsteroid(width * 0.22, height * 0.32, baseScale * 0.022, p * 0.8);
    drawShadedAsteroid(width * 0.78, height * 0.28, baseScale * 0.026, -p * 0.7);
    drawShadedAsteroid(width * 0.72, height * 0.68, baseScale * 0.018, p * 1.1);

    if (p < impactP) {
      const t = p / impactP;
      const mx = width * (0.08 + t * 0.42);
      const my = height * (0.2 + t * 0.26);
      drawMeteor(ctx, mx, my, 1, 0.62, meteorSize * 1.2, 1, globalTime);
      drawShadedAsteroid(impactX + (1 - t) * width * 0.12, impactY, baseScale * 0.065, p * 1.2);
    } else {
      const since = (p - impactP) / (1 - impactP);
      if (since < 0.28) {
        const mag = (1 - since / 0.28) * 9;
        shakeX = Math.sin(since * 95) * mag;
        shakeY = Math.cos(since * 110) * mag;
      }

      drawShadedAsteroid(impactX - since * width * 0.16, impactY - since * 20, baseScale * 0.055, -since * 1.8);
      drawShadedAsteroid(impactX + since * width * 0.18, impactY + since * 18, baseScale * 0.042, since * 2.1);

      if (since < 0.35) {
        const fAlpha = (1 - since / 0.35) * 0.85;
        const fGrad = ctx.createRadialGradient(impactX, impactY, 2, impactX, impactY, baseScale * 0.16);
        fGrad.addColorStop(0, `rgba(255, 255, 255, ${fAlpha.toFixed(3)})`);
        fGrad.addColorStop(0.4, `rgba(253, 186, 116, ${(fAlpha * 0.7).toFixed(3)})`);
        fGrad.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = fGrad;
        ctx.beginPath();
        ctx.arc(impactX, impactY, baseScale * 0.16, 0, Math.PI * 2);
        ctx.fill();
      }

      const ringT = easeOutCubic(Math.min(1, since * 1.3));
      const ringAlpha = Math.max(0, 1 - ringT) * 0.75;
      ctx.save();
      for (let r = 0; r < 2; r++) {
        const rr = baseScale * (0.04 + ringT * (0.5 - r * 0.14));
        ctx.strokeStyle = `rgba(253, 210, 150, ${(ringAlpha * (1 - r * 0.3)).toFixed(3)})`;
        ctx.lineWidth = Math.max(1.2, (4 - r * 1.4) * (1 - ringT));
        ctx.beginPath();
        ctx.ellipse(impactX, impactY, rr * 0.65, rr, -0.25, 0, Math.PI * 2);
        ctx.stroke();
      }

      for (let s = 0; s < 22; s++) {
        const ang = (s / 22) * Math.PI * 2 + 0.31;
        const dist = baseScale * (0.03 + easeOutCubic(since) * (0.36 + (s % 4) * 0.1));
        const sx = impactX + Math.cos(ang) * dist;
        const sy = impactY + Math.sin(ang) * dist + since * since * 24;
        const sa = Math.max(0, 1 - since * 1.15) * 0.88;
        ctx.fillStyle = s % 2 === 0 ? `rgba(253, 224, 71, ${sa.toFixed(3)})` : `rgba(249, 115, 22, ${sa.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, Math.max(1, 2.8 * (1 - since)), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  } else if (chapter === 5) {
    // 06 | TOP SEARCHES — Photorealistic Tilted Spiral Galaxy in Black Space
    drawSpiralGalaxy(ctx, width * 0.54, height * 0.48, baseScale * 0.36, p * 0.18);
  } else if (chapter === 6) {
    // 07 | IG CHARACTER — Deep Cosmic Dust Pillars & Telescope Nebula
    const clouds = [
      { x: 0.36, y: 0.58, r: 0.34, c: "rgba(224, 122, 79, 0.18)" },
      { x: 0.48, y: 0.46, r: 0.28, c: "rgba(244, 114, 182, 0.14)" },
      { x: 0.6, y: 0.36, r: 0.32, c: "rgba(56, 189, 248, 0.14)" },
      { x: 0.44, y: 0.5, r: 0.18, c: "rgba(253, 224, 170, 0.2)" },
    ];
    clouds.forEach((cl, idx) => {
      const cx = width * (cl.x + Math.sin(p * 2 + idx) * 0.02);
      const cy = height * (cl.y + Math.cos(p * 2 + idx) * 0.02);
      const grad = ctx.createRadialGradient(cx, cy, 8, cx, cy, baseScale * cl.r);
      grad.addColorStop(0, cl.c);
      grad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);
    });
  } else if (chapter === 7) {
    // 08 | THAT'S A WRAP — Atmospheric Earth Horizon + City Lights + Sunrise Glint
    drawEarthHorizon(ctx, width, height, baseScale, 0.55, true);
  } else {
    // 09 | EXPORT SUMMARY — Solitary Ice-White Comet Gliding Across Black Space
    const mx = width * (0.78 - p * 0.55);
    const my = height * (0.38 + p * 0.18);
    drawMeteor(ctx, mx, my, -0.55, 0.18, meteorSize * 0.85, 0.9, globalTime);
  }

  return { shakeX, shakeY };
}

export function drawSlideToCanvas(
  canvas: HTMLCanvasElement,
  slides: WrappedSlide[],
  slideIndex: number,
  ratio: CardRatio,
  slideProgress = 1,
  designId: VideoDesignId = "editorial"
): void {
  const { width, height } = getCanvasDimensions(ratio);
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const isAnimated = slideProgress < 1;
  const p = isAnimated ? slideProgress : 1;
  const globalTime = isAnimated ? slideIndex + p : slideIndex + 0.5;
  const slide = slides[slideIndex];
  const nextSlide = slides[Math.min(slides.length - 1, slideIndex + 1)];
  const blendT = isAnimated && p > 0.72 ? (p - 0.72) / 0.28 : 0;
  const baseScale = Math.min(width, height);

  // 3D Camera flying smoothly forward along Z with banking & pitch
  const cam: Camera3D = {
    x: isAnimated ? Math.sin(globalTime * 0.65) * 1.15 : 0,
    y: isAnimated ? Math.cos(globalTime * 0.45) * 0.45 : 0,
    z: globalTime * 4.5,
    yaw: isAnimated ? Math.sin(globalTime * 0.65) * 0.08 : 0,
    pitch: isAnimated ? Math.cos(globalTime * 0.45) * 0.04 : 0,
    roll: isAnimated ? Math.sin(globalTime * 0.65) * 0.055 : 0,
    fov: baseScale * 0.78,
  };
  const cx = width * 0.5;
  const cy = height * 0.47;

  // "Captured — Your Instagram Journey" theme
  if ((designId as VideoDesignId) === "captured") {
    drawCapturedScene(ctx, slides, slideIndex, p, width, height, isAnimated);
    return;
  }

  // "Mercury — Liquid Motion" Three.js liquid-chrome theme
  if ((designId as VideoDesignId) === "mercury") {
    drawMercuryScene(ctx, slides, slideIndex, p, width, height, isAnimated);
    return;
  }

  // "Abyss — Beneath the Surface" underwater exploration theme
  if ((designId as VideoDesignId) === "abyss") {
    drawAbyssScene(ctx, slides, slideIndex, width, height, p, isAnimated);
    return;
  }

  // "Velocity — The Road Through Your Year" 3D road trip theme
  if ((designId as VideoDesignId) === "velocity") {
    drawVelocitySlide(ctx, slides, slideIndex, width, height, p);
    return;
  }

  // Interstellar-style layered cosmic pipeline for the default "editorial" design
  if ((designId as VideoDesignId) === "editorial") {
    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, width, height);

    drawParallaxStarfield(
      ctx,
      width,
      height,
      cam,
      slideIndex % 9,
      p,
      globalTime
    );

    drawCelestialStory(
      ctx,
      width,
      height,
      baseScale,
      cam,
      slideIndex % 9,
      p,
      globalTime
    );

    drawInterstellarChapterLayout(
      ctx,
      slide,
      slideIndex % 9,
      width,
      height,
      baseScale,
      p,
      isAnimated
    );
    return;
  }

  // 1. Pure Pitch-Black Universe Void Base
  ctx.fillStyle = "#000000";
  ctx.fillRect(0, 0, width, height);

  // 2. Subtle Warm Planetary Horizon Glow ONLY on Ch 7 & 8 (Eclipse Horizon & Finale)
  if (slideIndex % 9 >= 7) {
    const horizonR = Math.max(width, height) * 0.88;
    const horizonX = width * 0.5 - cam.x * 18;
    const horizonY = height + horizonR * 0.84;
    const rimGrad = ctx.createRadialGradient(
      horizonX,
      horizonY,
      horizonR * 0.94,
      horizonX,
      horizonY,
      horizonR * 1.09
    );
    rimGrad.addColorStop(0, "rgba(0,0,0,0.98)");
    rimGrad.addColorStop(0.32, "rgba(224,122,79,0.32)");
    rimGrad.addColorStop(0.62, "rgba(180,83,9,0.12)");
    rimGrad.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = rimGrad;
    ctx.fillRect(0, 0, width, height);
  }

  // 4. Realistic 3D Camera-Projected Pinpoint Stars & Soft Depth-of-Field Bokeh
  const starCount = 140;
  const starSpanZ = 22;
  for (let i = 0; i < starCount; i++) {
    const theta = ((i * 137.508) % 360) * (Math.PI / 180);
    const radial = 1.2 + ((i * 7.31) % 10.5);
    const sx = Math.cos(theta) * radial;
    const sy = Math.sin(theta) * radial;
    const zBase = (i * 0.6180339887) * starSpanZ;
    const sz = cam.z + (((zBase - cam.z) % starSpanZ + starSpanZ) % starSpanZ) + 0.8;

    const pt = project3D({ x: sx, y: sy, z: sz }, cam, cx, cy);
    if (!pt) continue;
    if (pt.x < -40 || pt.x > width + 40 || pt.y < -40 || pt.y > height + 40) continue;

    const depth = Math.max(0, Math.min(1, 1 - (sz - cam.z) / starSpanZ));
    const twinkle = 0.65 + 0.35 * Math.sin(globalTime * 2.4 + i);
    const alpha = Math.min(0.9, depth * 1.05 * twinkle);

    if (i % 9 === 0 && depth > 0.35) {
      // Soft out-of-focus depth-of-field bokeh orb
      const bokehR = (8 + depth * 22) * (baseScale / 1080);
      const bokehGrad = ctx.createRadialGradient(pt.x, pt.y, 0, pt.x, pt.y, bokehR);
      bokehGrad.addColorStop(0, `rgba(255,255,255,${(alpha * 0.24).toFixed(3)})`);
      bokehGrad.addColorStop(0.5, lerpColorRgba(slide.colors[2], nextSlide.colors[2], blendT, Number((alpha * 0.14).toFixed(3))));
      bokehGrad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = bokehGrad;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, bokehR, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Crisp glowing pinpoint star
      const starSize = Math.max(0.7, (0.7 + depth * 1.7) * (baseScale / 1080));
      ctx.fillStyle = `rgba(255,255,255,${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, starSize, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 4.5. Interactive Cosmic Event (Meteor, Fire/Embers, Asteroid Impact & Shockwaves)
  const { shakeX, shakeY } = drawCosmicEvent(
    ctx,
    width,
    height,
    baseScale,
    slideIndex,
    p,
    globalTime,
    isAnimated
  );

  // Subtle protective vignette behind center text so editorial typography stays razor-sharp
  const scrimGrad = ctx.createRadialGradient(
    width * 0.5,
    height * 0.5,
    baseScale * 0.1,
    width * 0.5,
    height * 0.5,
    Math.max(width, height) * 0.65
  );
  scrimGrad.addColorStop(0, "rgba(4, 6, 16, 0.34)");
  scrimGrad.addColorStop(1, "rgba(4, 6, 16, 0)");
  ctx.fillStyle = scrimGrad;
  ctx.fillRect(0, 0, width, height);

  const pad = Math.round(width * 0.08);
  const contentWidth = width - pad * 2;
  const isCompactHeight = height <= width;

  // Eyebrow (Editorial renders its own top header bar)
  if ((designId as VideoDesignId) !== "editorial") {
    const eyebrowAlpha = isAnimated ? easeOutCubic(segmentProgress(p, 0.0, 0.16)) : 1;
    const eyebrowExit = isAnimated && p > 0.86 ? 1 - (p - 0.86) / 0.14 : 1;
    const eyebrowY = Math.round(height * (isCompactHeight ? 0.075 : 0.082));
    ctx.save();
    ctx.globalAlpha = eyebrowAlpha * eyebrowExit;
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.font = `700 ${Math.round(baseScale * 0.025)}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
    ctx.fillText(slide.eyebrow, pad, eyebrowY);
    ctx.restore();
  }

  // Pre-measure & render inner structure according to selected VideoDesignId
  const innerPadX = Math.round(width * 0.04);
  const innerWidth = contentWidth - innerPadX * 2;
  const innerX = pad + innerPadX;
  const centerX = width / 2;

  const displayTitle = slide.title;
  const displayStat = slide.stat;

  const listItems = slide.list ?? [];
  const stats = slide.stats ?? [];

  // Per-chapter motion synced to the meteor / cosmic event (stats never stay pinned in one static spot)
  const chapter = slideIndex % 9;
  const enterT = isAnimated ? easeOutCubic(segmentProgress(p, 0.0, 0.24)) : 1;
  const rawExit = isAnimated && p > 0.8 ? (p - 0.8) / 0.2 : 0;
  const exitT =
    rawExit < 0.5
      ? 4 * rawExit * rawExit * rawExit
      : 1 - Math.pow(-2 * rawExit + 2, 3) / 2;

  let stageX = 0;
  let stageY = isAnimated ? (1 - enterT) * 24 - exitT * 22 : 0;
  let eventAlphaMul = 1;

  if (isAnimated) {
    if (chapter === 0) {
      // Follows meteor diagonal wake from top-left toward center-right
      stageX = (1 - enterT) * -52 + exitT * 36;
      stageY = (1 - enterT) * -28 + exitT * 18;
    } else if (chapter === 1) {
      // Drifts along the orbital slingshot arc
      stageX = Math.cos(p * Math.PI) * -32;
      stageY = Math.sin(p * Math.PI) * -16 - exitT * 18;
    } else if (chapter === 2) {
      // Rises up out of the fiery solar flare
      stageY = (1 - enterT) * 58 - exitT * 28;
    } else if (chapter === 3) {
      // Sweeps in from right with hyperdrive speed streaks
      stageX = (1 - enterT) * 54 - exitT * 42;
      stageY = -exitT * 14;
    } else if (chapter === 4) {
      // Emerges right after the asteroid collision at p = 0.22
      const postImpact = easeOutCubic(segmentProgress(p, 0.2, 0.44));
      eventAlphaMul = postImpact;
      stageY = (1 - postImpact) * 28 - exitT * 20;
    } else if (chapter === 5) {
      // Follows meteor diagonal sweep from top-right to bottom-left
      stageX = (1 - enterT) * 46 - exitT * 36;
      stageY = (1 - enterT) * -28 + exitT * 22;
    } else if (chapter === 6) {
      // Blooms smoothly from supernova core
      stageY = (1 - enterT) * 18 - exitT * 20;
    } else {
      // Floats gracefully above the glowing golden horizon
      stageY = -18 + (1 - enterT) * 24 - exitT * 20;
    }
  }

  const flyAlpha = isAnimated
    ? Math.max(0, Math.min(1, enterT * eventAlphaMul * (1 - exitT)))
    : 1;

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";

  ctx.save();
  ctx.globalAlpha = flyAlpha;
  ctx.translate(stageX + shakeX, stageY + shakeY);

  const drawLeaderboard = (startListY: number, maxW: number, startListX: number) => {
    const listSize = Math.round(baseScale * 0.029);
    const listRowHeight = Math.round(baseScale * 0.056);
    const fallbackRatios = [1.0, 0.78, 0.62, 0.48, 0.36];
    const parsedCounts = listItems.map((row) => {
      const m = row.match(/\(([\d,]+)/);
      return m ? parseFloat(m[1].replace(/,/g, "")) : NaN;
    });
    const maxCount = Math.max(
      1,
      ...parsedCounts.filter((n) => Number.isFinite(n) && n > 0)
    );
    listItems.forEach((rawRow, idx) => {
      const rowEnter = isAnimated
        ? easeOutCubic(segmentProgress(p, 0.2 + idx * 0.06, 0.44 + idx * 0.06))
        : 1;
      const barGrow = isAnimated
        ? easeOutCubic(segmentProgress(p, 0.26 + idx * 0.06, 0.6 + idx * 0.06))
        : 1;
      const rowY = startListY + idx * listRowHeight + (1 - rowEnter) * 16;
      const rowH = listRowHeight - 6;
      const textY = rowY + rowH * 0.56;
      const lineY = rowY + rowH - 3;

      const match = rawRow.match(/^\d+\.\s+(.+?)\s+\(([^)]+)\)$/);
      const label = match ? match[1] : rawRow.replace(/^\d+\.\s+/, "");
      const count = match ? match[2] : "";
      const ratioVal = Number.isFinite(parsedCounts[idx])
        ? Math.max(0.18, parsedCounts[idx] / maxCount)
        : (fallbackRatios[idx] ?? 0.35);

      ctx.save();
      ctx.globalAlpha = flyAlpha * rowEnter;
      const rankStr = `0${idx + 1}`;
      if (idx === 0) {
        const badgeW = Math.round(listSize * 1.9);
        const badgeH = Math.round(listSize * 1.2);
        ctx.fillStyle = lerpColorRgba(slide.colors[2], nextSlide.colors[2], blendT, 0.85);
        ctx.beginPath();
        ctx.roundRect(startListX, textY - badgeH * 0.68, badgeW, badgeH, 999);
        ctx.fill();
        ctx.textAlign = "center";
        ctx.font = `800 ${Math.round(listSize * 0.72)}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
        ctx.fillStyle = "#ffffff";
        ctx.fillText(rankStr, startListX + badgeW / 2, textY - badgeH * 0.08);
      } else {
        ctx.textAlign = "left";
        ctx.font = `700 ${Math.round(listSize * 0.78)}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
        ctx.fillStyle = "rgba(255,255,255,0.48)";
        ctx.fillText(rankStr, startListX + 6, textY);
      }

      const labelX = startListX + Math.round(listSize * 2.5);
      ctx.textAlign = "left";
      ctx.font = `${idx === 0 ? "800" : "600"} ${listSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
      ctx.fillStyle = idx === 0 ? "#ffffff" : "rgba(255,255,255,0.9)";
      ctx.fillText(label, labelX, textY);

      if (count) {
        ctx.textAlign = "right";
        ctx.font = `700 ${Math.round(listSize * 0.92)}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
        ctx.fillStyle = idx === 0 ? "#ffffff" : "rgba(255,255,255,0.75)";
        ctx.fillText(count, startListX + maxW, textY);
      }

      ctx.fillStyle = "rgba(255,255,255,0.1)";
      ctx.beginPath();
      ctx.roundRect(startListX, lineY, maxW, 3, 2);
      ctx.fill();

      const fillW = Math.max(12, maxW * ratioVal * barGrow);
      const barGrad = ctx.createLinearGradient(startListX, lineY, startListX + fillW, lineY);
      barGrad.addColorStop(
        0,
        lerpColorRgba(slide.colors[2], nextSlide.colors[2], blendT, idx === 0 ? 0.95 : 0.65)
      );
      barGrad.addColorStop(1, "rgba(255,255,255,0.85)");
      ctx.fillStyle = barGrad;
      ctx.beginPath();
      ctx.roundRect(startListX, lineY, fillW, 3, 2);
      ctx.fill();
      ctx.restore();
    });
  };

  if ((designId as VideoDesignId) === "editorial") {
    // 1. EDITORIAL CLASSIC: Centered Hero Stat + Bottom Divider Row (or 2-Col Serif Split for Leaderboards)
    const cream = "#f5efe6";
    const accent = "#e07a4f";
    const sage = "#94b0a7";
    const edWidth = Math.min(innerWidth, Math.round(height * 0.86));
    const edX = Math.round((width - edWidth) / 2);

    const topLeftX = Math.round(width * 0.055);
    const topLeftY = Math.round(height * 0.068);

    if (listItems.length > 0) {
      // Leaderboard Slide (top-left eyebrow + 2-col split: italic serif lead-in & big #1 on left, #2-#5 on right)
      ctx.save();
      ctx.globalAlpha = flyAlpha;
      ctx.textAlign = "left";
      ctx.font = `600 ${Math.round(baseScale * 0.02)}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
      ctx.fillStyle = "rgba(245,239,230,0.68)";
      ctx.fillText(slide.eyebrow.toUpperCase().split("").join(" "), topLeftX, topLeftY);
      ctx.restore();

      const parseRow = (row: string) => {
        const m = row.match(/^\d+\.\s+(.+?)\s+\(([^)]+)\)$/);
        return {
          label: m ? m[1] : row.replace(/^\d+\.\s+/, ""),
          count: m ? m[2] : "",
        };
      };
      const first = parseRow(listItems[0]);
      const rest = listItems.slice(1).map(parseRow);

      const isSplit = width >= height;
      const leftW = isSplit ? Math.round(edWidth * 0.46) : edWidth;
      const rightW = isSplit ? Math.round(edWidth * 0.46) : edWidth;
      const rightX = isSplit ? edX + edWidth - rightW : edX;

      const leadSize = Math.round(baseScale * 0.044);
      const maxLeftTextW = isSplit ? leftW - 36 : leftW;
      let topNameSize = Math.round(baseScale * (isSplit ? 0.088 : 0.078));
      ctx.font = `700 ${topNameSize}px Georgia, "Times New Roman", serif`;
      while (ctx.measureText(first.label).width > maxLeftTextW && topNameSize > 34) {
        topNameSize -= 2;
        ctx.font = `700 ${topNameSize}px Georgia, "Times New Roman", serif`;
      }
      const firstLines = wrapText(ctx, first.label, maxLeftTextW);
      const firstLineH = Math.round(topNameSize * 1.16);
      const countSize = Math.round(baseScale * 0.064);

      const leftH = leadSize + 20 + firstLines.length * firstLineH + 26 + countSize;
      const rightRowH = Math.round(baseScale * 0.088);
      const rightH = Math.max(1, rest.length) * rightRowH;
      const blockH = isSplit ? Math.max(leftH, rightH) : leftH + 48 + rightH;
      const topY = Math.round((height - blockH) / 2);

      // Left column (#1 Favourite)
      const lyStart = isSplit ? Math.round((height - leftH) / 2) : topY;
      ctx.save();
      ctx.textAlign = "left";
      ctx.font = `italic 400 ${leadSize}px Georgia, "Times New Roman", serif`;
      ctx.fillStyle = sage;
      const leadText = slide.eyebrow.includes("SEARCH") ? "Most searched." : "The favourite.";
      ctx.fillText(leadText, edX, lyStart + leadSize * 0.85);

      let ny = lyStart + leadSize + 22 + topNameSize * 0.85;
      ctx.font = `700 ${topNameSize}px Georgia, "Times New Roman", serif`;
      ctx.fillStyle = cream;
      firstLines.forEach((l, i) => {
        ctx.fillText(l, edX, ny);
        if (i < firstLines.length - 1) ny += firstLineH;
      });

      if (first.count) {
        const countMatch = first.count.match(/^([\d,]+)\s*(.*)$/);
        const numPart = countMatch ? countMatch[1] : first.count;
        const rawUnit = countMatch ? countMatch[2] : "";
        const isMultiplier = rawUnit.toLowerCase() === "x";
        const displayNum = isMultiplier ? `${numPart}x` : numPart;
        const unitText = isMultiplier ? "searches" : rawUnit || "likes";
        const cy = ny + 30 + countSize * 0.82;
        ctx.font = `700 ${countSize}px Georgia, "Times New Roman", serif`;
        ctx.fillStyle = sage;
        ctx.fillText(displayNum, edX, cy);
        const numW = ctx.measureText(displayNum).width;
        ctx.font = `400 ${Math.round(countSize * 0.42)}px Georgia, "Times New Roman", serif`;
        ctx.fillStyle = "rgba(245,239,230,0.75)";
        ctx.fillText(unitText, edX + numW + 10, cy);
      }
      ctx.restore();

      // Vertical divider line on Wide/Square
      if (isSplit) {
        const divX = edX + Math.round(edWidth * 0.5);
        ctx.save();
        ctx.strokeStyle = "rgba(245,239,230,0.2)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(divX, topY);
        ctx.lineTo(divX, topY + blockH);
        ctx.stroke();
        ctx.restore();
      }

      // Right column (#2-#5 clean list, no boxes, no bars)
      const ryStart = isSplit ? Math.round((height - rightH) / 2) : topY + leftH + 48;
      const itemFont = Math.round(baseScale * 0.032);
      rest.forEach((item, idx) => {
        const cEnter = isAnimated
          ? easeOutCubic(segmentProgress(p, 0.16 + idx * 0.07, 0.42 + idx * 0.07))
          : 1;
        const ry = ryStart + idx * rightRowH + rightRowH * 0.58 + (1 - cEnter) * 14;
        ctx.save();
        ctx.globalAlpha = flyAlpha * cEnter;
        ctx.textAlign = "left";
        ctx.font = `500 ${itemFont}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
        ctx.fillStyle = cream;
        ctx.fillText(item.label, rightX, ry);

        if (item.count) {
          ctx.textAlign = "right";
          ctx.font = `500 ${itemFont}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
          ctx.fillStyle = sage;
          ctx.fillText(item.count, rightX + rightW, ry);
        }
        ctx.restore();
      });
    } else {
      // Stat Slide (top-left eyebrow + italic serif accent + clean sans-serif numbers)
      ctx.save();
      ctx.globalAlpha = flyAlpha;
      ctx.textAlign = "left";
      ctx.font = `600 ${Math.round(baseScale * 0.02)}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
      ctx.fillStyle = "rgba(245,239,230,0.68)";
      ctx.fillText(slide.eyebrow.toUpperCase().split("").join(" "), topLeftX, topLeftY);
      ctx.restore();

      const hasHeroStat = stats.length >= 3;
      const heroStat = hasHeroStat ? stats[0] : null;
      const bottomStats = hasHeroStat
        ? stats.slice(1, 5)
        : stats;

      const leadSize = Math.round(baseScale * 0.036);
      const titleSize = Math.round(baseScale * (isCompactHeight ? 0.056 : 0.064));
      const titleLineH = Math.round(titleSize * 1.18);
      ctx.font = `700 ${titleSize}px Georgia, "Times New Roman", serif`;
      const titleLines = wrapText(ctx, displayTitle, edWidth * 0.9);
      const subSize = Math.round(baseScale * 0.026);
      const subLineH = Math.round(subSize * 1.42);
      ctx.font = `400 ${subSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
      const subLines = !hasHeroStat ? wrapText(ctx, slide.subtitle, edWidth * 0.85) : [];

      const bigStatSize = Math.round(baseScale * (isCompactHeight ? 0.092 : 0.106));
      const bigLblSize = Math.round(baseScale * 0.021);
      const rowH = Math.round(baseScale * 0.115);

      const heroBlockH = heroStat
        ? 34 + bigStatSize + 14 + bigLblSize
        : subLines.length > 0
          ? 24 + subLines.length * subLineH
          : 0;

      const totalH =
        leadSize +
        14 +
        titleLines.length * titleLineH +
        24 +
        heroBlockH +
        (bottomStats.length > 0 ? 44 + rowH : 0);

      let ey = Math.max(topLeftY + 48, Math.round((height - totalH) / 2)) + leadSize * 0.85;

      // Italic serif lead-in (same style as "The favourite.")
      ctx.save();
      ctx.textAlign = "center";
      ctx.font = `italic 400 ${leadSize}px Georgia, "Times New Roman", serif`;
      ctx.fillStyle = sage;
      ctx.fillText(displayStat, centerX, ey);
      ctx.restore();

      // Bold Georgia serif heading
      ey += 18 + titleSize * 0.85;
      ctx.save();
      ctx.textAlign = "center";
      ctx.font = `700 ${titleSize}px Georgia, "Times New Roman", serif`;
      ctx.fillStyle = cream;
      titleLines.forEach((l, i) => {
        ctx.fillText(l, centerX, ey);
        if (i < titleLines.length - 1) ey += titleLineH;
      });
      ctx.restore();

      // Short centered accent dash
      ey += 24;
      ctx.save();
      ctx.fillStyle = sage;
      ctx.beginPath();
      ctx.roundRect(centerX - 28, ey, 56, 4, 2);
      ctx.fill();
      ctx.restore();

      if (heroStat) {
        // Giant crisp sans-serif Hero Stat + Tracked Label
        const cP0 = isAnimated ? segmentProgress(p, 0.08, 0.56) : 1;
        const heroVal = isAnimated ? animateNumericText(heroStat.value, cP0) : heroStat.value;
        let fitBig = bigStatSize;
        ctx.font = `800 ${fitBig}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
        while (ctx.measureText(heroVal).width > edWidth * 0.9 && fitBig > 36) {
          fitBig -= 4;
          ctx.font = `800 ${fitBig}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
        }

        ey += 34 + fitBig * 0.82;
        ctx.save();
        ctx.textAlign = "center";
        ctx.font = `800 ${fitBig}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
        ctx.fillStyle = cream;
        ctx.fillText(heroVal, centerX, ey);

        if (heroStat.label) {
          ey += 16 + bigLblSize * 0.8;
          ctx.font = `500 ${bigLblSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
          ctx.fillStyle = "rgba(245,239,230,0.72)";
          ctx.fillText(heroStat.label.toUpperCase().split("").join(" "), centerX, ey);
        }
        ctx.restore();
      } else if (subLines.length > 0) {
        ey += 24 + subSize * 0.8;
        ctx.save();
        ctx.textAlign = "center";
        ctx.font = `400 ${subSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
        ctx.fillStyle = "rgba(245,239,230,0.78)";
        subLines.forEach((l, i) => {
          ctx.fillText(l, centerX, ey);
          if (i < subLines.length - 1) ey += subLineH;
        });
        ctx.restore();
      }

      // Horizontal divider + bottom row of remaining crisp sans-serif stats
      if (bottomStats.length > 0) {
        ey += 30;
        ctx.save();
        ctx.strokeStyle = "rgba(245,239,230,0.2)";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(edX, ey);
        ctx.lineTo(edX + edWidth, ey);
        ctx.stroke();
        ctx.restore();

        ey += 26;
        const cols = bottomStats.length;
        const colW = edWidth / cols;
        const bLblSize = Math.round(baseScale * 0.018);

        bottomStats.forEach((cell, idx) => {
          const cx = edX + idx * colW + colW / 2;
          const cEnter = isAnimated
            ? easeOutCubic(segmentProgress(p, 0.2 + idx * 0.06, 0.44 + idx * 0.06))
            : 1;
          const dVal = cell.value;

          ctx.save();
          ctx.globalAlpha = flyAlpha * cEnter;
          ctx.textAlign = "center";

          let vSize = Math.round(baseScale * (cols > 3 ? 0.04 : 0.05));
          ctx.font = `800 ${vSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
          while (ctx.measureText(dVal).width > colW - 20 && vSize > 20) {
            vSize -= 2;
            ctx.font = `800 ${vSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
          }

          const valY = ey + vSize * 0.85 + (1 - cEnter) * 12;
          ctx.fillStyle = cream;
          ctx.fillText(dVal, cx, valY);

          ctx.font = `600 ${bLblSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
          ctx.fillStyle = idx === cols - 1 ? sage : "rgba(245,239,230,0.72)";
          ctx.fillText(
            cell.label.toUpperCase().split("").join(" "),
            cx,
            valY + 14 + bLblSize * 0.8
          );

          if (idx > 0) {
            const divX = edX + idx * colW;
            ctx.strokeStyle = "rgba(245,239,230,0.2)";
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(divX, ey + 4);
            ctx.lineTo(divX, ey + rowH - 22);
            ctx.stroke();
          }
          ctx.restore();
        });
      }
    }
  } else if ((designId as string) === "bento") {
    // 2. BENTO SHOWCASE: Top Hero Banner + Bottom Asymmetric Bento Cards
    const titleSize = Math.round(baseScale * 0.052);
    const titleLineH = Math.round(titleSize * 1.24);
    const subSize = Math.round(baseScale * 0.025);
    const subLineH = Math.round(subSize * 1.42);
    ctx.font = `900 ${titleSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
    const titleLines = wrapText(ctx, displayTitle, innerWidth * 0.58);
    ctx.font = `400 ${subSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
    const subLines = wrapText(ctx, slide.subtitle, innerWidth * 0.58);

    const heroContentH =
      titleLines.length * titleLineH + 16 + subLines.length * subLineH;
    const heroH = Math.max(Math.round(baseScale * 0.2), heroContentH + 56);
    const listRowH = Math.round(baseScale * 0.06);
    const bodyH =
      listItems.length > 0
        ? listItems.length * listRowH
        : stats.length > 0
          ? Math.round(baseScale * 0.27)
          : 0;
    const totalH = heroH + 26 + bodyH;
    const topY = Math.round((height - totalH) / 2);

    ctx.save();
    const heroGrad = ctx.createLinearGradient(innerX, topY, innerX + innerWidth, topY + heroH);
    heroGrad.addColorStop(0, "rgba(255,255,255,0.13)");
    heroGrad.addColorStop(1, lerpColorRgba(slide.colors[2], nextSlide.colors[2], blendT, 0.22));
    ctx.fillStyle = heroGrad;
    ctx.beginPath();
    ctx.roundRect(innerX, topY, innerWidth, heroH, 24);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.25)";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    let hy = topY + Math.round((heroH - heroContentH) / 2) + titleSize * 0.85;
    ctx.textAlign = "left";
    ctx.font = `900 ${titleSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
    ctx.fillStyle = "#ffffff";
    titleLines.forEach((l, i) => {
      ctx.fillText(l, innerX + 32, hy);
      if (i < titleLines.length - 1) hy += titleLineH;
    });

    hy += 20 + subSize * 0.8;
    ctx.font = `400 ${subSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
    ctx.fillStyle = "rgba(255,255,255,0.78)";
    subLines.forEach((l, i) => {
      ctx.fillText(l, innerX + 32, hy);
      if (i < subLines.length - 1) hy += subLineH;
    });

    // Right accent callout inside hero banner (auto-fitted so no collision)
    let badgeFontSize = Math.round(baseScale * 0.032);
    ctx.textAlign = "right";
    ctx.font = `800 ${badgeFontSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
    while (ctx.measureText(displayStat).width > innerWidth * 0.32 && badgeFontSize > 18) {
      badgeFontSize -= 2;
      ctx.font = `800 ${badgeFontSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
    }
    ctx.fillStyle = lerpColorRgba(slide.colors[2], nextSlide.colors[2], blendT, 1);
    ctx.fillText(displayStat, innerX + innerWidth - 32, topY + heroH * 0.54);
    ctx.restore();

    const bodyY = topY + heroH + 26;
    if (listItems.length > 0) {
      drawLeaderboard(bodyY, innerWidth, innerX);
    } else if (stats.length > 0) {
      const featW = Math.round(innerWidth * 0.38);
      const restW = innerWidth - featW - 18;
      const feat = stats[0];
      const rest = stats.slice(1);
      const cellCount0 = isAnimated ? segmentProgress(p, 0.2, 0.62) : 1;

      ctx.save();
      ctx.fillStyle = "rgba(255,255,255,0.1)";
      ctx.beginPath();
      ctx.roundRect(innerX, bodyY, featW, bodyH, 22);
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.22)";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.textAlign = "center";
      ctx.fillStyle = "rgba(255,255,255,0.65)";
      ctx.font = `700 ${Math.round(baseScale * 0.02)}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
      ctx.fillText(feat.label.toUpperCase(), innerX + featW / 2, bodyY + bodyH * 0.38);
      ctx.fillStyle = "#ffffff";
      ctx.font = `900 ${Math.round(baseScale * 0.052)}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
      ctx.fillText(
        isAnimated ? animateNumericText(feat.value, cellCount0) : feat.value,
        innerX + featW / 2,
        bodyY + bodyH * 0.66
      );
      ctx.restore();

      const eachH = Math.round((bodyH - (rest.length - 1) * 12) / Math.max(1, rest.length));
      rest.forEach((cell, idx) => {
        const cy = bodyY + idx * (eachH + 12);
        const cxLeft = innerX + featW + 18;
        const cP = isAnimated ? segmentProgress(p, 0.24 + idx * 0.05, 0.64 + idx * 0.04) : 1;
        ctx.save();
        ctx.fillStyle = "rgba(18,20,38,0.48)";
        ctx.beginPath();
        ctx.roundRect(cxLeft, cy, restW, eachH, 16);
        ctx.fill();
        ctx.strokeStyle = "rgba(255,255,255,0.14)";
        ctx.lineWidth = 1.2;
        ctx.stroke();

        ctx.textAlign = "left";
        ctx.fillStyle = "rgba(255,255,255,0.68)";
        ctx.font = `700 ${Math.round(baseScale * 0.02)}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
        ctx.fillText(cell.label.toUpperCase(), cxLeft + 22, cy + eachH * 0.58);

        ctx.textAlign = "right";
        ctx.fillStyle = "#ffffff";
        ctx.font = `800 ${Math.round(baseScale * 0.032)}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
        ctx.fillText(
          isAnimated ? animateNumericText(cell.value, cP) : cell.value,
          cxLeft + restW - 22,
          cy + eachH * 0.61
        );
        ctx.restore();
      });
    }
  } else if ((designId as string) === "timeline") {
    // 3. HUD TELEMETRY: Cockpit bracket frame + horizontal meter bars
    const titleSize = Math.round(baseScale * 0.054);
    const titleLineH = Math.round(titleSize * 1.24);
    const subSize = Math.round(baseScale * 0.026);
    const subLineH = Math.round(subSize * 1.42);
    ctx.font = `900 ${titleSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
    const titleLines = wrapText(ctx, displayTitle, innerWidth * 0.62);
    ctx.font = `400 ${subSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
    const subLines = wrapText(ctx, slide.subtitle, innerWidth);

    const rowH = Math.round(baseScale * 0.072);
    const count = listItems.length > 0 ? listItems.length : stats.length;
    const headerH =
      titleLines.length * titleLineH + 18 + subLines.length * subLineH;
    const totalH = headerH + 34 + count * rowH;
    const topY = Math.round((height - totalH) / 2);

    const bLen = 28;
    const bx1 = innerX - 18;
    const bx2 = innerX + innerWidth + 18;
    const by1 = topY - 24;
    const by2 = topY + totalH + 24;
    ctx.save();
    ctx.strokeStyle = "rgba(255,255,255,0.28)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(bx1, by1 + bLen); ctx.lineTo(bx1, by1); ctx.lineTo(bx1 + bLen, by1);
    ctx.moveTo(bx2 - bLen, by1); ctx.lineTo(bx2, by1); ctx.lineTo(bx2, by1 + bLen);
    ctx.moveTo(bx1, by2 - bLen); ctx.lineTo(bx1, by2); ctx.lineTo(bx1 + bLen, by2);
    ctx.moveTo(bx2 - bLen, by2); ctx.lineTo(bx2, by2); ctx.lineTo(bx2, by2 - bLen);
    ctx.stroke();

    let ty = topY + titleSize * 0.85;
    ctx.textAlign = "left";
    ctx.font = `900 ${titleSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
    ctx.fillStyle = "#ffffff";
    titleLines.forEach((l, i) => {
      ctx.fillText(l, innerX, ty);
      if (i < titleLines.length - 1) ty += titleLineH;
    });

    let tagSize = Math.round(baseScale * 0.025);
    ctx.textAlign = "right";
    ctx.font = `700 ${tagSize}px ui-monospace, SFMono-Regular, Menlo, monospace`;
    while (ctx.measureText(`[ ${displayStat} ]`).width > innerWidth * 0.34 && tagSize > 14) {
      tagSize -= 2;
      ctx.font = `700 ${tagSize}px ui-monospace, SFMono-Regular, Menlo, monospace`;
    }
    ctx.fillStyle = lerpColorRgba(slide.colors[2], nextSlide.colors[2], blendT, 1);
    ctx.fillText(`[ ${displayStat} ]`, innerX + innerWidth, topY + titleSize * 0.78);

    ty += 22 + subSize * 0.8;
    ctx.textAlign = "left";
    ctx.font = `400 ${subSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
    ctx.fillStyle = "rgba(255,255,255,0.75)";
    subLines.forEach((l, i) => {
      ctx.fillText(l, innerX, ty);
      if (i < subLines.length - 1) ty += subLineH;
    });
    ctx.restore();

    const bodyY = topY + headerH + 34;
    if (listItems.length > 0) {
      drawLeaderboard(bodyY, innerWidth, innerX);
    } else {
      const meterRatios = [0.92, 0.76, 0.64, 0.84, 0.58, 0.7];
      stats.forEach((cell, idx) => {
        const cEnter = isAnimated
          ? easeOutCubic(segmentProgress(p, 0.18 + idx * 0.06, 0.42 + idx * 0.06))
          : 1;
        const cP = isAnimated ? segmentProgress(p, 0.22 + idx * 0.04, 0.62 + idx * 0.03) : 1;
        const ry = bodyY + idx * rowH + (1 - cEnter) * 14;
        ctx.save();
        ctx.globalAlpha = flyAlpha * cEnter;
        ctx.textAlign = "left";
        ctx.font = `700 ${Math.round(baseScale * 0.02)}px ui-monospace, SFMono-Regular, Menlo, monospace`;
        ctx.fillStyle = "rgba(255,255,255,0.68)";
        ctx.fillText(cell.label.toUpperCase(), innerX, ry + 20);

        ctx.textAlign = "right";
        ctx.font = `800 ${Math.round(baseScale * 0.03)}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
        ctx.fillStyle = "#ffffff";
        ctx.fillText(
          isAnimated ? animateNumericText(cell.value, cP) : cell.value,
          innerX + innerWidth,
          ry + 22
        );

        ctx.fillStyle = "rgba(255,255,255,0.1)";
        ctx.beginPath();
        ctx.roundRect(innerX, ry + 34, innerWidth, 5, 3);
        ctx.fill();

        const barW = innerWidth * (meterRatios[idx % meterRatios.length] ?? 0.7) * cEnter;
        const mGrad = ctx.createLinearGradient(innerX, ry, innerX + barW, ry);
        mGrad.addColorStop(0, lerpColorRgba(slide.colors[1], nextSlide.colors[1], blendT, 0.9));
        mGrad.addColorStop(1, lerpColorRgba(slide.colors[2], nextSlide.colors[2], blendT, 1));
        ctx.fillStyle = mGrad;
        ctx.beginPath();
        ctx.roundRect(innerX, ry + 34, Math.max(12, barW), 5, 3);
        ctx.fill();
        ctx.restore();
      });
    }
  } else if ((designId as string) === "kinetic") {
    // 4. KINETIC POSTER: Giant left-aligned stacked Swiss typography + inline capsule chips
    const titleSize = Math.round(baseScale * (isCompactHeight ? 0.068 : 0.076));
    const titleLineH = Math.round(titleSize * 1.24);
    ctx.font = `900 ${titleSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
    const titleLines = wrapText(ctx, displayTitle, innerWidth);
    const statLineSize = Math.round(baseScale * 0.042);
    const subSize = Math.round(baseScale * 0.028);
    const subLineH = Math.round(subSize * 1.42);
    ctx.font = `400 ${subSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
    const subLines = wrapText(ctx, slide.subtitle, innerWidth);

    const chipH = Math.round(baseScale * 0.058);
    const listRowH = Math.round(baseScale * 0.06);
    const bodyH =
      listItems.length > 0
        ? listItems.length * listRowH
        : stats.length > 0
          ? chipH * Math.ceil(stats.length / 2) + 16
          : 0;
    const totalH =
      titleLines.length * titleLineH +
      20 +
      statLineSize +
      32 +
      bodyH +
      28 +
      subLines.length * subLineH;
    let ky = Math.round((height - totalH) / 2) + titleSize * 0.85;

    ctx.save();
    ctx.textAlign = "left";
    ctx.font = `900 ${titleSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
    ctx.fillStyle = "#ffffff";
    titleLines.forEach((l, i) => {
      ctx.fillText(l, innerX, ky);
      if (i < titleLines.length - 1) ky += titleLineH;
    });

    ky += 24 + statLineSize * 0.85;
    ctx.font = `800 ${statLineSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
    ctx.fillStyle = lerpColorRgba(slide.colors[2], nextSlide.colors[2], blendT, 1);
    ctx.fillText(displayStat, innerX, ky);
    ctx.restore();

    ky += 32;
    if (listItems.length > 0) {
      drawLeaderboard(ky, innerWidth, innerX);
      ky += listItems.length * listRowH + 24;
    } else if (stats.length > 0) {
      const chipW = Math.round((innerWidth - 16) / 2);
      stats.forEach((cell, idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const cx = innerX + col * (chipW + 16);
        const cy = ky + row * (chipH + 12);
        const cP = isAnimated ? segmentProgress(p, 0.2 + idx * 0.04, 0.6 + idx * 0.03) : 1;

        ctx.save();
        ctx.fillStyle = "rgba(255,255,255,0.1)";
        ctx.beginPath();
        ctx.roundRect(cx, cy, chipW, chipH, 999);
        ctx.fill();
        ctx.strokeStyle = "rgba(255,255,255,0.22)";
        ctx.lineWidth = 1.2;
        ctx.stroke();

        ctx.textAlign = "left";
        ctx.font = `800 ${Math.round(baseScale * 0.028)}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
        ctx.fillStyle = "#ffffff";
        ctx.fillText(
          isAnimated ? animateNumericText(cell.value, cP) : cell.value,
          cx + 24,
          cy + chipH * 0.62
        );

        ctx.textAlign = "right";
        ctx.font = `600 ${Math.round(baseScale * 0.02)}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
        ctx.fillStyle = "rgba(255,255,255,0.65)";
        ctx.fillText(cell.label.toUpperCase(), cx + chipW - 24, cy + chipH * 0.6);
        ctx.restore();
      });
      ky += Math.ceil(stats.length / 2) * (chipH + 12) + 20;
    }

    ctx.save();
    ctx.textAlign = "left";
    ctx.font = `400 ${subSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
    ctx.fillStyle = "rgba(255,255,255,0.74)";
    let sySub = ky + subSize * 0.8;
    subLines.forEach((l, i) => {
      ctx.fillText(l, innerX, sySub);
      if (i < subLines.length - 1) sySub += subLineH;
    });
    ctx.restore();
  } else {
    // 5. HERO SPOTLIGHT (Default): Centered Kicker -> Hero Title -> Subtitle -> Unified Frosted Glass Dock
    const isPortrait = height > width;
    const dockMaxW = Math.min(innerWidth, Math.round(baseScale * 0.94));
    const dockX = Math.round((width - dockMaxW) / 2);

    const kickerSize = Math.round(baseScale * 0.025);
    const kickerLineH = Math.round(kickerSize * 1.3);
    ctx.font = `800 ${kickerSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
    const kickerLines = wrapText(ctx, displayStat.toUpperCase(), dockMaxW);

    const titleSize = Math.round(baseScale * (isCompactHeight ? 0.064 : 0.072));
    const titleLineH = Math.round(titleSize * 1.24);
    ctx.font = `900 ${titleSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
    const titleLines = wrapText(ctx, displayTitle, dockMaxW);

    const subSize = Math.round(baseScale * 0.028);
    const subLineH = Math.round(subSize * 1.44);
    ctx.font = `400 ${subSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
    const subLines = wrapText(ctx, slide.subtitle, dockMaxW * 0.9);

    const dockCols =
      stats.length > 4 ? 3 : isPortrait && stats.length > 2 ? 2 : Math.max(1, stats.length);
    const dockRows = stats.length > 0 ? Math.ceil(stats.length / dockCols) : 0;
    const dockRowH = Math.round(baseScale * 0.112);
    const dockPadY = Math.round(baseScale * 0.022);
    const listRowH = Math.round(baseScale * 0.056);

    const bodyH =
      listItems.length > 0
        ? listItems.length * listRowH + dockPadY * 2
        : dockRows > 0
          ? dockRows * dockRowH + dockPadY * 2
          : 0;

    const totalH =
      kickerLines.length * kickerLineH +
      20 +
      titleLines.length * titleLineH +
      18 +
      subLines.length * subLineH +
      (bodyH > 0 ? 38 + bodyH : 0);

    let sy = Math.round((height - totalH) / 2) + kickerSize * 0.85;

    // 1. Clean Luminous Kicker Text (no pill, no dot)
    const kickerT = isAnimated ? easeOutCubic(segmentProgress(p, 0.02, 0.24)) : 1;
    ctx.save();
    ctx.globalAlpha = flyAlpha * kickerT;
    ctx.textAlign = "center";
    ctx.font = `700 ${kickerSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
    const kickerGrad = ctx.createLinearGradient(
      centerX - dockMaxW * 0.3,
      sy - kickerSize,
      centerX + dockMaxW * 0.3,
      sy
    );
    kickerGrad.addColorStop(0, "rgba(255,255,255,0.95)");
    kickerGrad.addColorStop(1, lerpColorRgba(slide.colors[2], nextSlide.colors[2], blendT, 0.85));
    ctx.fillStyle = kickerGrad;
    kickerLines.forEach((l, i) => {
      ctx.fillText(l, centerX, sy + (1 - kickerT) * 12);
      if (i < kickerLines.length - 1) sy += kickerLineH;
    });
    ctx.restore();

    // 2. Hero Display Title
    sy += 24 + titleSize * 0.85;
    const titleT = isAnimated ? easeOutCubic(segmentProgress(p, 0.06, 0.28)) : 1;
    ctx.save();
    ctx.globalAlpha = flyAlpha * titleT;
    ctx.textAlign = "center";
    ctx.shadowColor = "rgba(0,0,0,0.5)";
    ctx.shadowBlur = 24;
    ctx.font = `900 ${titleSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
    ctx.fillStyle = "#ffffff";
    titleLines.forEach((l, i) => {
      ctx.fillText(l, centerX, sy + (1 - titleT) * 16);
      if (i < titleLines.length - 1) sy += titleLineH;
    });
    ctx.restore();

    // 3. Soft Subtitle
    sy += 20 + subSize * 0.85;
    const subT = isAnimated ? easeOutCubic(segmentProgress(p, 0.12, 0.34)) : 1;
    ctx.save();
    ctx.globalAlpha = flyAlpha * subT;
    ctx.textAlign = "center";
    ctx.font = `400 ${subSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
    ctx.fillStyle = "rgba(255,255,255,0.74)";
    subLines.forEach((l, i) => {
      ctx.fillText(l, centerX, sy + (1 - subT) * 12);
      if (i < subLines.length - 1) sy += subLineH;
    });
    ctx.restore();

    // 4. Unified Sleek Frosted Glass Dock
    if (bodyH > 0) {
      const dockY = sy + 38;
      const dockEnter = isAnimated ? easeOutCubic(segmentProgress(p, 0.16, 0.4)) : 1;
      const dockDrawY = dockY + (1 - dockEnter) * 18;

      ctx.save();
      ctx.globalAlpha = flyAlpha * dockEnter;
      ctx.save();
      ctx.shadowColor = "rgba(0,0,0,0.45)";
      ctx.shadowBlur = 32;
      ctx.shadowOffsetY = 14;
      const dockGrad = ctx.createLinearGradient(dockX, dockDrawY, dockX, dockDrawY + bodyH);
      dockGrad.addColorStop(0, "rgba(255,255,255,0.1)");
      dockGrad.addColorStop(1, "rgba(255,255,255,0.03)");
      ctx.fillStyle = dockGrad;
      ctx.beginPath();
      ctx.roundRect(dockX, dockDrawY, dockMaxW, bodyH, 26);
      ctx.fill();
      ctx.restore();

      const dockBorder = ctx.createLinearGradient(dockX, dockDrawY, dockX, dockDrawY + bodyH);
      dockBorder.addColorStop(0, "rgba(255,255,255,0.28)");
      dockBorder.addColorStop(1, "rgba(255,255,255,0.08)");
      ctx.strokeStyle = dockBorder;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(dockX, dockDrawY, dockMaxW, bodyH, 26);
      ctx.stroke();

      if (listItems.length > 0) {
        const padList = Math.round(dockMaxW * 0.05);
        drawLeaderboard(dockDrawY + dockPadY, dockMaxW - padList * 2, dockX + padList);
      } else {
        const colW = dockMaxW / dockCols;
        const innerTop = dockDrawY + dockPadY;

        // Subtle internal row divider if 2 rows
        if (dockRows > 1) {
          const midY = innerTop + dockRowH;
          ctx.strokeStyle = "rgba(255,255,255,0.1)";
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(dockX + 24, midY);
          ctx.lineTo(dockX + dockMaxW - 24, midY);
          ctx.stroke();
        }

        stats.forEach((cell, idx) => {
          const col = idx % dockCols;
          const row = Math.floor(idx / dockCols);
          const cx = dockX + col * colW + colW / 2;
          const cy = innerTop + row * dockRowH;
          const cEnter = isAnimated
            ? easeOutCubic(segmentProgress(p, 0.2 + idx * 0.05, 0.44 + idx * 0.05))
            : 1;
          const cP = isAnimated ? segmentProgress(p, 0.22 + idx * 0.04, 0.62 + idx * 0.03) : 1;
          const displayVal = isAnimated ? animateNumericText(cell.value, cP) : cell.value;

          ctx.save();
          ctx.globalAlpha = flyAlpha * dockEnter * cEnter;
          ctx.textAlign = "center";

          let vSize = Math.round(baseScale * (dockCols > 3 ? 0.038 : 0.044));
          ctx.font = `800 ${vSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
          while (ctx.measureText(displayVal).width > colW - 24 && vSize > 18) {
            vSize -= 2;
            ctx.font = `800 ${vSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
          }
          const lSize = Math.round(baseScale * 0.021);
          const blockTop = cy + Math.round((dockRowH - (vSize + lSize + 12)) / 2);

          ctx.fillStyle = "#ffffff";
          ctx.fillText(displayVal, cx, blockTop + vSize * 0.88);

          ctx.fillStyle = "rgba(255,255,255,0.68)";
          ctx.font = `700 ${lSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
          ctx.fillText(cell.label.toUpperCase(), cx, blockTop + vSize + 12 + lSize * 0.78);

          if (col > 0) {
            const divX = dockX + col * colW;
            const divGrad = ctx.createLinearGradient(divX, cy + 12, divX, cy + dockRowH - 12);
            divGrad.addColorStop(0, "rgba(255,255,255,0)");
            divGrad.addColorStop(0.5, "rgba(255,255,255,0.2)");
            divGrad.addColorStop(1, "rgba(255,255,255,0)");
            ctx.strokeStyle = divGrad;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(divX, cy + 12);
            ctx.lineTo(divX, cy + dockRowH - 12);
            ctx.stroke();
          }
          ctx.restore();
        });
      }
      ctx.restore();
    }
  }

  ctx.restore();

  // Consistent Footer Branding (matches ShareProfileCardModal)
  ctx.fillStyle = "rgba(255,255,255,0.68)";
  ctx.font = "600 24px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("by InstaWrapped", width / 2, height - 40);
  ctx.textAlign = "left";
}

export async function downloadSingleSlidePng(
  slides: WrappedSlide[],
  slideIndex: number,
  ratio: CardRatio,
  username: string
): Promise<void> {
  const canvas = document.createElement("canvas");
  drawSlideToCanvas(canvas, slides, slideIndex, ratio, 1);
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/png")
  );
  if (!blob) throw new Error("Failed to generate PNG");
  triggerDownload(blob, `${username}-wrapped-slide-${slideIndex + 1}.png`);
}

export async function downloadCharacterCardPng(
  data: WrappedReportData,
  reasonLine: string
): Promise<void> {
  const width = 1080;
  const height = 860;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  // Subtle pastel backdrop matching ScratchCard container
  const bgGrad = ctx.createLinearGradient(0, 0, width, height);
  bgGrad.addColorStop(0, "#fdf4ff");
  bgGrad.addColorStop(0.5, "#fff1f2");
  bgGrad.addColorStop(1, "#fff7ed");
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Inner white rounded card
  const pad = 56;
  const cardW = width - pad * 2;
  const cardH = height - pad * 2;
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.08)";
  ctx.shadowBlur = 32;
  ctx.shadowOffsetY = 10;
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.roundRect(pad, pad, cardW, cardH, 36);
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = "#dbdbdb";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(pad, pad, cardW, cardH, 36);
  ctx.stroke();

  const cx = width / 2;
  const sans = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';

  // Wrap helper
  const wrapLines = (text: string, maxW: number, maxLines: number): string[] => {
    const words = text.trim().split(/\s+/).filter(Boolean);
    const lines: string[] = [];
    let cur = "";
    for (const w of words) {
      const test = cur ? `${cur} ${w}` : w;
      if (ctx.measureText(test).width <= maxW) {
        cur = test;
      } else {
        if (cur) lines.push(cur);
        cur = w;
        if (lines.length >= maxLines) break;
      }
    }
    if (cur && lines.length < maxLines) lines.push(cur);
    return lines.slice(0, maxLines);
  };

  // Measure title + body to vertically center the whole block
  ctx.font = `900 68px ${sans}`;
  const titleLines = wrapLines(data.persona.title, cardW - 140, 2);
  ctx.font = `400 34px ${sans}`;
  const bodyLines = wrapLines(`“${reasonLine}”`, cardW - 180, 5);

  const eyebrowH = 26;
  const titleLineH = 78;
  const bodyLineH = 48;
  const totalBlockH =
    eyebrowH + 26 + titleLines.length * titleLineH + 28 + bodyLines.length * bodyLineH;
  let y = pad + Math.round((cardH - totalBlockH) / 2) + eyebrowH;

  // Eyebrow
  ctx.textAlign = "center";
  ctx.fillStyle = "#737373";
  ctx.font = `600 24px ${sans}`;
  ctx.fillText(`Your IG Character • @${data.username}`, cx, y);
  y += 26;

  // Gradient persona title
  const titleGrad = ctx.createLinearGradient(cx - 260, y, cx + 260, y + 60);
  titleGrad.addColorStop(0, "#f97316");
  titleGrad.addColorStop(0.5, "#e1306c");
  titleGrad.addColorStop(1, "#a855f7");
  ctx.fillStyle = titleGrad;
  ctx.font = `900 68px ${sans}`;
  titleLines.forEach((line) => {
    y += titleLineH;
    ctx.fillText(line, cx, y - 10);
  });

  y += 28;

  // Quoted reason description
  ctx.fillStyle = "#262626";
  ctx.font = `400 34px ${sans}`;
  bodyLines.forEach((line) => {
    y += bodyLineH;
    ctx.fillText(line, cx, y - 8);
  });

  // Bottom-right InstaWrapped branding matching ScratchCard's .font-brand
  await document.fonts.ready;
  const brandProbe = document.querySelector(".font-brand");
  const brandFontFamily =
    (brandProbe ? getComputedStyle(brandProbe).fontFamily : "") ||
    getComputedStyle(document.body).getPropertyValue("--font-grand-hotel").trim() ||
    "cursive";
  const brandFontSize = Math.round(height * 0.052);
  const brandFont = `400 ${brandFontSize}px ${brandFontFamily}`;
  await document.fonts.load(brandFont, "InstaWrapped").catch(() => {});
  ctx.textAlign = "right";
  ctx.fillStyle = "rgba(115,115,115,0.75)";
  ctx.font = brandFont;
  ctx.fillText("InstaWrapped", pad + cardW - 44, pad + cardH - 34);
  ctx.textAlign = "left";

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/png")
  );
  if (!blob) throw new Error("Failed to generate PNG");
  triggerDownload(blob, `${data.username}-ig-character.png`);
}

export async function downloadAllSlidesZip(
  slides: WrappedSlide[],
  ratio: CardRatio,
  username: string
): Promise<void> {
  const zip = new JSZip();
  const canvas = document.createElement("canvas");
  for (let i = 0; i < slides.length; i++) {
    drawSlideToCanvas(canvas, slides, i, ratio, 1);
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/png")
    );
    if (blob) {
      zip.file(`${username}-slide-${i + 1}.png`, blob);
    }
  }
  const zipBlob = await zip.generateAsync({ type: "blob" });
  triggerDownload(zipBlob, `${username}-wrapped-images.zip`);
}

export type MusicTrackId = "memories";

export const MUSIC_TRACKS: Array<{ id: MusicTrackId; label: string }> = [
  { id: "memories", label: "Warm Memories" },
];

interface SynthBar {
  bass: number;
  pad: number[];
  arp: number[];
}

const MEMORIES_BARS: SynthBar[] = [
  {
    bass: 65.41, // C2
    pad: [130.81, 196.0, 246.94, 293.66],
    arp: [261.63, 329.63, 392.0, 493.88, 392.0, 329.63, 293.66, 329.63],
  },
  {
    bass: 55.0, // A1
    pad: [110.0, 164.81, 220.0, 246.94],
    arp: [220.0, 261.63, 329.63, 392.0, 329.63, 261.63, 246.94, 261.63],
  },
  {
    bass: 87.31, // F2
    pad: [174.61, 220.0, 261.63, 329.63],
    arp: [174.61, 220.0, 261.63, 329.63, 392.0, 329.63, 261.63, 220.0],
  },
  {
    bass: 98.0, // G2
    pad: [196.0, 246.94, 293.66, 329.63],
    arp: [196.0, 246.94, 293.66, 392.0, 329.63, 293.66, 246.94, 293.66],
  },
];

function createNoiseBuffer(ctx: AudioContext, durationSec: number): AudioBuffer {
  const len = Math.floor(ctx.sampleRate * durationSec);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  }
  return buf;
}

function scheduleMemoriesTrack(
  ctx: AudioContext,
  masterFilter: BiquadFilterNode,
  totalSec: number
): void {
  // Lush stereo-feeling reverb/echo feedback network
  const delayA = ctx.createDelay(1.0);
  delayA.delayTime.value = 0.36;
  const delayB = ctx.createDelay(1.0);
  delayB.delayTime.value = 0.52;
  const fbA = ctx.createGain();
  fbA.gain.value = 0.36;
  const fbB = ctx.createGain();
  fbB.gain.value = 0.3;
  const echoFilter = ctx.createBiquadFilter();
  echoFilter.type = "lowpass";
  echoFilter.frequency.value = 1200;

  delayA.connect(echoFilter);
  delayB.connect(echoFilter);
  echoFilter.connect(fbA);
  echoFilter.connect(fbB);
  fbA.connect(delayB);
  fbB.connect(delayA);
  echoFilter.connect(masterFilter);

  const stepSec = 0.36;
  for (let t = 0, step = 0; t < totalSec; t += stepSec, step++) {
    const startTime = ctx.currentTime + t;
    const bar = MEMORIES_BARS[Math.floor(step / 8) % MEMORIES_BARS.length];
    const beatInBar = step % 8;

    if (beatInBar === 0) {
      const barDur = stepSec * 8;
      for (const freq of bar.pad) {
        for (const detune of [-5, 5]) {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = "sine";
          osc.frequency.setValueAtTime(freq, startTime);
          osc.detune.setValueAtTime(detune, startTime);
          gain.gain.setValueAtTime(0.001, startTime);
          gain.gain.linearRampToValueAtTime(0.045, startTime + 0.45);
          gain.gain.exponentialRampToValueAtTime(0.001, startTime + barDur + 0.35);
          osc.connect(gain);
          gain.connect(masterFilter);
          osc.start(startTime);
          osc.stop(startTime + barDur + 0.4);
        }
      }

      const bass = ctx.createOscillator();
      const bassGain = ctx.createGain();
      bass.type = "sine";
      bass.frequency.setValueAtTime(bar.bass, startTime);
      bassGain.gain.setValueAtTime(0.001, startTime);
      bassGain.gain.linearRampToValueAtTime(0.24, startTime + 0.12);
      bassGain.gain.exponentialRampToValueAtTime(0.001, startTime + barDur + 0.15);
      bass.connect(bassGain);
      bassGain.connect(masterFilter);
      bass.start(startTime);
      bass.stop(startTime + barDur + 0.2);
    }

    const note = ctx.createOscillator();
    const noteGain = ctx.createGain();
    note.type = "sine";
    note.frequency.setValueAtTime(bar.arp[beatInBar], startTime);
    const noteDecay = stepSec * 2.4;
    noteGain.gain.setValueAtTime(0.001, startTime);
    noteGain.gain.linearRampToValueAtTime(0.09, startTime + 0.025);
    noteGain.gain.exponentialRampToValueAtTime(0.001, startTime + noteDecay);
    note.connect(noteGain);
    noteGain.connect(masterFilter);
    noteGain.connect(delayA);
    note.start(startTime);
    note.stop(startTime + noteDecay + 0.05);
  }
}

function scheduleMidnightLofiTrack(
  ctx: AudioContext,
  masterFilter: BiquadFilterNode,
  totalSec: number
): void {
  // Jazzy ii-V-I-VI7 lo-fi hip-hop progression (Dm9 -> G13 -> Cmaj9 -> A7#9)
  const lofiBars = [
    {
      bass: 73.42, // D2
      fifth: 110.0,
      chords: [293.66, 349.23, 440.0, 523.25, 659.25],
      lead: [523.25, 587.33, 440.0],
    },
    {
      bass: 98.0, // G2
      fifth: 73.42,
      chords: [246.94, 329.63, 349.23, 440.0, 587.33],
      lead: [587.33, 523.25, 440.0],
    },
    {
      bass: 65.41, // C2
      fifth: 98.0,
      chords: [261.63, 329.63, 392.0, 493.88, 587.33],
      lead: [659.25, 587.33, 493.88],
    },
    {
      bass: 55.0, // A1
      fifth: 82.41,
      chords: [220.0, 277.18, 392.0, 466.16, 523.25],
      lead: [523.25, 466.16, 392.0],
    },
  ];

  const hatBuf = createNoiseBuffer(ctx, 0.045);
  const snareBuf = createNoiseBuffer(ctx, 0.14);
  const stepSec = 0.205; // ~73 BPM 16th-note grid

  for (let t = 0, step = 0; t < totalSec; t += stepSec, step++) {
    const bar = lofiBars[Math.floor(step / 16) % lofiBars.length];
    const s = step % 16;
    const swing = s % 2 === 1 ? 0.022 : 0;
    const startTime = ctx.currentTime + t + swing;

    // Warm Rhodes electric piano chord stabs (short decay, no ambient pad drone)
    if (s === 0 || s === 10) {
      const stabDur = s === 0 ? 0.85 : 0.6;
      for (const freq of bar.chords) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, startTime);
        gain.gain.setValueAtTime(0.001, startTime);
        gain.gain.linearRampToValueAtTime(0.042, startTime + 0.018);
        gain.gain.exponentialRampToValueAtTime(0.001, startTime + stabDur);
        osc.connect(gain);
        gain.connect(masterFilter);
        osc.start(startTime);
        osc.stop(startTime + stabDur + 0.05);
      }
    }

    // Boom-bap kick + walking bass pulse on 0, 7, 10
    if (s === 0 || s === 7 || s === 10) {
      const kick = ctx.createOscillator();
      const kGain = ctx.createGain();
      kick.type = "sine";
      kick.frequency.setValueAtTime(120, startTime);
      kick.frequency.exponentialRampToValueAtTime(42, startTime + 0.13);
      kGain.gain.setValueAtTime(0.28, startTime);
      kGain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.17);
      kick.connect(kGain);
      kGain.connect(masterFilter);
      kick.start(startTime);
      kick.stop(startTime + 0.19);

      const bass = ctx.createOscillator();
      const bGain = ctx.createGain();
      bass.type = "sine";
      bass.frequency.setValueAtTime(s === 7 ? bar.fifth : bar.bass, startTime);
      bGain.gain.setValueAtTime(0.001, startTime);
      bGain.gain.linearRampToValueAtTime(0.22, startTime + 0.025);
      bGain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.42);
      bass.connect(bGain);
      bGain.connect(masterFilter);
      bass.start(startTime);
      bass.stop(startTime + 0.46);
    }

    // Dusty lo-fi snare on 4 & 12
    if (s === 4 || s === 12) {
      const noise = ctx.createBufferSource();
      noise.buffer = snareBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = 1750;
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.09, startTime);
      nGain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.12);
      noise.connect(bp);
      bp.connect(nGain);
      nGain.connect(masterFilter);
      noise.start(startTime);

      const snap = ctx.createOscillator();
      const sGain = ctx.createGain();
      snap.type = "triangle";
      snap.frequency.setValueAtTime(185, startTime);
      snap.frequency.exponentialRampToValueAtTime(110, startTime + 0.07);
      sGain.gain.setValueAtTime(0.08, startTime);
      sGain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.08);
      snap.connect(sGain);
      sGain.connect(masterFilter);
      snap.start(startTime);
      snap.stop(startTime + 0.09);
    }

    // Soft brushed lo-fi hi-hat on 8th notes
    if (s % 2 === 0) {
      const hat = ctx.createBufferSource();
      hat.buffer = hatBuf;
      const hp = ctx.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.value = 5500;
      const hGain = ctx.createGain();
      hGain.gain.setValueAtTime(s % 4 === 2 ? 0.032 : 0.018, startTime);
      hGain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.04);
      hat.connect(hp);
      hp.connect(hGain);
      hGain.connect(masterFilter);
      hat.start(startTime);
    }

    // Sparse jazzy top melody on 3, 6, 13
    if (s === 3 || s === 6 || s === 13) {
      const leadIdx = s === 3 ? 0 : s === 6 ? 1 : 2;
      const lead = ctx.createOscillator();
      const lGain = ctx.createGain();
      lead.type = "sine";
      lead.frequency.setValueAtTime(bar.lead[leadIdx], startTime);
      lGain.gain.setValueAtTime(0.001, startTime);
      lGain.gain.linearRampToValueAtTime(0.06, startTime + 0.02);
      lGain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.35);
      lead.connect(lGain);
      lGain.connect(masterFilter);
      lead.start(startTime);
      lead.stop(startTime + 0.38);
    }
  }
}

function scheduleUpbeatPopTrack(
  ctx: AudioContext,
  masterFilter: BiquadFilterNode,
  totalSec: number
): void {
  // Energetic 120 BPM Dance-Pop (F -> G -> Em -> Am)
  const popBars = [
    {
      bass: 87.31, // F2
      riff: [698.46, 659.25, 523.25, 698.46, 783.99, 659.25],
    },
    {
      bass: 98.0, // G2
      riff: [783.99, 659.25, 587.33, 783.99, 880.0, 659.25],
    },
    {
      bass: 82.41, // E2
      riff: [659.25, 587.33, 493.88, 659.25, 783.99, 587.33],
    },
    {
      bass: 110.0, // A2
      riff: [880.0, 783.99, 659.25, 880.0, 987.77, 783.99],
    },
  ];

  const hatBuf = createNoiseBuffer(ctx, 0.075);
  const clapBuf = createNoiseBuffer(ctx, 0.11);
  const stepSec = 0.125; // 120 BPM 16th-note grid
  const riffSteps = [0, 3, 6, 8, 11, 14];

  for (let t = 0, step = 0; t < totalSec; t += stepSec, step++) {
    const startTime = ctx.currentTime + t;
    const bar = popBars[Math.floor(step / 16) % popBars.length];
    const s = step % 16;

    // 4-on-the-floor dance kick on 0, 4, 8, 12
    if (s % 4 === 0) {
      const kick = ctx.createOscillator();
      const kGain = ctx.createGain();
      kick.type = "sine";
      kick.frequency.setValueAtTime(160, startTime);
      kick.frequency.exponentialRampToValueAtTime(48, startTime + 0.1);
      kGain.gain.setValueAtTime(0.32, startTime);
      kGain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.13);
      kick.connect(kGain);
      kGain.connect(masterFilter);
      kick.start(startTime);
      kick.stop(startTime + 0.14);
    }

    // Crisp pop clap on 4 & 12
    if (s === 4 || s === 12) {
      const clap = ctx.createBufferSource();
      clap.buffer = clapBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = 2500;
      const cGain = ctx.createGain();
      cGain.gain.setValueAtTime(0.11, startTime);
      cGain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.1);
      clap.connect(bp);
      bp.connect(cGain);
      cGain.connect(masterFilter);
      clap.start(startTime);
    }

    // Driving offbeat open hi-hat + pumping octave synth bass on 2, 6, 10, 14
    if (s % 4 === 2) {
      const hat = ctx.createBufferSource();
      hat.buffer = hatBuf;
      const hp = ctx.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.value = 7200;
      const hGain = ctx.createGain();
      hGain.gain.setValueAtTime(0.045, startTime);
      hGain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.065);
      hat.connect(hp);
      hp.connect(hGain);
      hGain.connect(masterFilter);
      hat.start(startTime);

      const bass = ctx.createOscillator();
      const bGain = ctx.createGain();
      bass.type = "sawtooth";
      bass.frequency.setValueAtTime(bar.bass * 2, startTime);
      bGain.gain.setValueAtTime(0.001, startTime);
      bGain.gain.linearRampToValueAtTime(0.13, startTime + 0.012);
      bGain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.2);
      bass.connect(bGain);
      bGain.connect(masterFilter);
      bass.start(startTime);
      bass.stop(startTime + 0.22);
    }

    // Catchy bright staccato pop pluck riff
    const riffIndex = riffSteps.indexOf(s);
    if (riffIndex !== -1) {
      const freq = bar.riff[riffIndex];
      for (const [type, detune, peak] of [
        ["square", -6, 0.036],
        ["sawtooth", 6, 0.04],
      ] as const) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, startTime);
        osc.detune.setValueAtTime(detune, startTime);
        gain.gain.setValueAtTime(0.001, startTime);
        gain.gain.linearRampToValueAtTime(peak, startTime + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.17);
        osc.connect(gain);
        gain.connect(masterFilter);
        osc.start(startTime);
        osc.stop(startTime + 0.19);
      }
    }
  }
}

function scheduleGoldenWaltzTrack(
  ctx: AudioContext,
  masterFilter: BiquadFilterNode,
  totalSec: number
): void {
  // 3/4 Acoustic/Orchestral Waltz (Eb -> Bb/D -> Cm -> Ab), 12 steps per bar
  const waltzBars = [
    {
      bass: 77.78, // Eb2
      pluck: [155.56, 233.08, 311.13, 392.0, 311.13, 233.08],
      cello: [466.16, 587.33],
    },
    {
      bass: 73.42, // D2
      pluck: [146.83, 233.08, 293.66, 349.23, 293.66, 233.08],
      cello: [523.25, 466.16],
    },
    {
      bass: 65.41, // C2
      pluck: [130.81, 196.0, 261.63, 311.13, 261.63, 196.0],
      cello: [392.0, 466.16],
    },
    {
      bass: 103.83, // Ab2
      pluck: [103.83, 155.56, 207.65, 261.63, 207.65, 155.56],
      cello: [415.3, 392.0],
    },
  ];

  const stepSec = 0.27; // Gentle 3/4 waltz sway (12 steps = 3.24s/bar)

  for (let t = 0, step = 0; t < totalSec; t += stepSec, step++) {
    const startTime = ctx.currentTime + t;
    const bar = waltzBars[Math.floor(step / 12) % waltzBars.length];
    const s = step % 12;

    // Soft acoustic timpani/bass pulse on beat 1 of the 3/4 bar
    if (s === 0) {
      const thump = ctx.createOscillator();
      const tGain = ctx.createGain();
      thump.type = "sine";
      thump.frequency.setValueAtTime(92, startTime);
      thump.frequency.exponentialRampToValueAtTime(45, startTime + 0.16);
      tGain.gain.setValueAtTime(0.18, startTime);
      tGain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.22);
      thump.connect(tGain);
      tGain.connect(masterFilter);
      thump.start(startTime);
      thump.stop(startTime + 0.25);

      const bass = ctx.createOscillator();
      const bGain = ctx.createGain();
      bass.type = "triangle";
      bass.frequency.setValueAtTime(bar.bass, startTime);
      bGain.gain.setValueAtTime(0.001, startTime);
      bGain.gain.linearRampToValueAtTime(0.16, startTime + 0.08);
      bGain.gain.exponentialRampToValueAtTime(0.001, startTime + stepSec * 11);
      bass.connect(bGain);
      bGain.connect(masterFilter);
      bass.start(startTime);
      bass.stop(startTime + stepSec * 11.2);
    }

    // Rolling acoustic harp / guitar fingerpicking on even steps (6 eighth notes per 3/4 bar)
    if (s % 2 === 0) {
      const freq = bar.pluck[s / 2];
      const pluck = ctx.createOscillator();
      const pGain = ctx.createGain();
      pluck.type = "triangle";
      pluck.frequency.setValueAtTime(freq, startTime);
      pGain.gain.setValueAtTime(0.001, startTime);
      pGain.gain.linearRampToValueAtTime(0.085, startTime + 0.015);
      pGain.gain.exponentialRampToValueAtTime(0.001, startTime + stepSec * 2.6);
      pluck.connect(pGain);
      pGain.connect(masterFilter);
      pluck.start(startTime);
      pluck.stop(startTime + stepSec * 2.7);
    }

    // Lyrical bowed cello/string singing melody (2 long expressive notes per bar)
    if (s === 0 || s === 6) {
      const celloFreq = bar.cello[s === 0 ? 0 : 1];
      const cello = ctx.createOscillator();
      const celloFilter = ctx.createBiquadFilter();
      const cGain = ctx.createGain();
      cello.type = "sawtooth";
      cello.frequency.setValueAtTime(celloFreq, startTime);
      celloFilter.type = "lowpass";
      celloFilter.frequency.setValueAtTime(1350, startTime);

      const dur = stepSec * 5.6;
      cGain.gain.setValueAtTime(0.001, startTime);
      cGain.gain.linearRampToValueAtTime(0.065, startTime + 0.22);
      cGain.gain.exponentialRampToValueAtTime(0.001, startTime + dur);
      cello.connect(celloFilter);
      celloFilter.connect(cGain);
      cGain.connect(masterFilter);
      cello.start(startTime);
      cello.stop(startTime + dur + 0.08);
    }
  }
}

function scheduleRetroSynthwaveTrack(
  ctx: AudioContext,
  masterFilter: BiquadFilterNode,
  totalSec: number
): void {
  // 80s Retro Synthwave (108 BPM, Am -> F -> C -> G), 16th-note driving bass
  const synthBars = [
    { bass: 110.0, lead: [440.0, 523.25, 659.25, 587.33] }, // Am
    { bass: 87.31, lead: [349.23, 440.0, 523.25, 440.0] }, // F
    { bass: 65.41, lead: [523.25, 659.25, 783.99, 659.25] }, // C
    { bass: 98.0, lead: [392.0, 493.88, 587.33, 493.88] }, // G
  ];

  const gatedSnareBuf = createNoiseBuffer(ctx, 0.24);
  const stepSec = 0.139; // ~108 BPM 16th-note grid

  for (let t = 0, step = 0; t < totalSec; t += stepSec, step++) {
    const startTime = ctx.currentTime + t;
    const bar = synthBars[Math.floor(step / 16) % synthBars.length];
    const s = step % 16;

    // Driving 16th-note analog sawtooth bassline (alternating octave every 2 steps)
    const bassFreq = s % 2 === 0 ? bar.bass : bar.bass * 2;
    const bass = ctx.createOscillator();
    const bFilter = ctx.createBiquadFilter();
    const bGain = ctx.createGain();
    bass.type = "sawtooth";
    bass.frequency.setValueAtTime(bassFreq, startTime);
    bFilter.type = "lowpass";
    bFilter.frequency.setValueAtTime(950, startTime);
    bGain.gain.setValueAtTime(0.001, startTime);
    bGain.gain.linearRampToValueAtTime(0.14, startTime + 0.008);
    bGain.gain.exponentialRampToValueAtTime(0.001, startTime + stepSec * 0.92);
    bass.connect(bFilter);
    bFilter.connect(bGain);
    bGain.connect(masterFilter);
    bass.start(startTime);
    bass.stop(startTime + stepSec * 0.95);

    // Punchy 80s kick on 0, 4, 8, 12
    if (s % 4 === 0) {
      const kick = ctx.createOscillator();
      const kGain = ctx.createGain();
      kick.type = "sine";
      kick.frequency.setValueAtTime(145, startTime);
      kick.frequency.exponentialRampToValueAtTime(44, startTime + 0.12);
      kGain.gain.setValueAtTime(0.28, startTime);
      kGain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.15);
      kick.connect(kGain);
      kGain.connect(masterFilter);
      kick.start(startTime);
      kick.stop(startTime + 0.17);
    }

    // Classic 80s gated snare on 4 & 12
    if (s === 4 || s === 12) {
      const snare = ctx.createBufferSource();
      snare.buffer = gatedSnareBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = 1900;
      const sGain = ctx.createGain();
      sGain.gain.setValueAtTime(0.14, startTime);
      sGain.gain.setValueAtTime(0.11, startTime + 0.11);
      sGain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.22);
      snare.connect(bp);
      bp.connect(sGain);
      sGain.connect(masterFilter);
      snare.start(startTime);
    }

    // Nostalgic detuned synth-brass lead melody on quarter/dotted-8th accents (0, 6, 10, 14)
    if (s === 0 || s === 6 || s === 10 || s === 14) {
      const idx = s === 0 ? 0 : s === 6 ? 1 : s === 10 ? 2 : 3;
      const leadFreq = bar.lead[idx];
      const dur = s === 0 ? stepSec * 5.2 : stepSec * 3.4;
      for (const detune of [-8, 8]) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(leadFreq, startTime);
        osc.detune.setValueAtTime(detune, startTime);
        gain.gain.setValueAtTime(0.001, startTime);
        gain.gain.linearRampToValueAtTime(0.038, startTime + 0.035);
        gain.gain.exponentialRampToValueAtTime(0.001, startTime + dur);
        osc.connect(gain);
        gain.connect(masterFilter);
        osc.start(startTime);
        osc.stop(startTime + dur + 0.04);
      }
    }
  }
}

function scheduleTropicalBreezeTrack(
  ctx: AudioContext,
  masterFilter: BiquadFilterNode,
  totalSec: number
): void {
  // Sunny Tropical House (104 BPM, Em -> C -> G -> D), marimba plucks + finger snaps
  const tropBars = [
    { bass: 82.41, marimba: [329.63, 493.88, 659.25, 587.33, 493.88, 659.25] }, // Em
    { bass: 65.41, marimba: [261.63, 392.0, 523.25, 659.25, 523.25, 392.0] }, // C
    { bass: 98.0, marimba: [392.0, 493.88, 587.33, 783.99, 587.33, 493.88] }, // G
    { bass: 73.42, marimba: [293.66, 440.0, 587.33, 659.25, 587.33, 440.0] }, // D
  ];

  const shakerBuf = createNoiseBuffer(ctx, 0.035);
  const snapBuf = createNoiseBuffer(ctx, 0.075);
  const stepSec = 0.144; // ~104 BPM 16th-note grid
  const marimbaSteps = [0, 3, 6, 8, 11, 14];

  for (let t = 0, step = 0; t < totalSec; t += stepSec, step++) {
    const startTime = ctx.currentTime + t;
    const bar = tropBars[Math.floor(step / 16) % tropBars.length];
    const s = step % 16;

    // Warm deep house kick on 0, 4, 8, 12
    if (s % 4 === 0) {
      const kick = ctx.createOscillator();
      const kGain = ctx.createGain();
      kick.type = "sine";
      kick.frequency.setValueAtTime(125, startTime);
      kick.frequency.exponentialRampToValueAtTime(46, startTime + 0.11);
      kGain.gain.setValueAtTime(0.27, startTime);
      kGain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.14);
      kick.connect(kGain);
      kGain.connect(masterFilter);
      kick.start(startTime);
      kick.stop(startTime + 0.16);
    }

    // Crisp finger snap on 4 & 12
    if (s === 4 || s === 12) {
      const snap = ctx.createBufferSource();
      snap.buffer = snapBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = 3400;
      const sGain = ctx.createGain();
      sGain.gain.setValueAtTime(0.09, startTime);
      sGain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.065);
      snap.connect(bp);
      bp.connect(sGain);
      sGain.connect(masterFilter);
      snap.start(startTime);
    }

    // Airy beach shaker on 16ths
    const shaker = ctx.createBufferSource();
    shaker.buffer = shakerBuf;
    const hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 7800;
    const shGain = ctx.createGain();
    shGain.gain.setValueAtTime(s % 2 === 0 ? 0.022 : 0.01, startTime);
    shGain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.03);
    shaker.connect(hp);
    hp.connect(shGain);
    shGain.connect(masterFilter);
    shaker.start(startTime);

    // Bouncy tropical sub-bass on offbeats 2, 6, 10, 14
    if (s % 4 === 2) {
      const bass = ctx.createOscillator();
      const bGain = ctx.createGain();
      bass.type = "sine";
      bass.frequency.setValueAtTime(bar.bass * 2, startTime);
      bGain.gain.setValueAtTime(0.001, startTime);
      bGain.gain.linearRampToValueAtTime(0.2, startTime + 0.015);
      bGain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.24);
      bass.connect(bGain);
      bGain.connect(masterFilter);
      bass.start(startTime);
      bass.stop(startTime + 0.26);
    }

    // Percussive wooden marimba / kalimba pluck melody
    const mIdx = marimbaSteps.indexOf(s);
    if (mIdx !== -1) {
      const freq = bar.marimba[mIdx];
      const marimba = ctx.createOscillator();
      const mGain = ctx.createGain();
      marimba.type = "sine";
      // Subtle pitch transient for wooden mallet attack
      marimba.frequency.setValueAtTime(freq * 1.03, startTime);
      marimba.frequency.exponentialRampToValueAtTime(freq, startTime + 0.018);
      mGain.gain.setValueAtTime(0.001, startTime);
      mGain.gain.linearRampToValueAtTime(0.14, startTime + 0.006);
      mGain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.24);
      marimba.connect(mGain);
      mGain.connect(masterFilter);
      marimba.start(startTime);
      marimba.stop(startTime + 0.26);
    }
  }
}

function scheduleSoftPianoTrack(
  ctx: AudioContext,
  masterFilter: BiquadFilterNode,
  totalSec: number
): void {
  // Intimate Felt Piano Montage (76 BPM, Bm -> G -> D -> A), zero drums
  const pianoBars = [
    {
      left: [123.47, 185.0, 246.94], // B2 - F#3 - B3
      right: [293.66, 369.99, 440.0, 369.99, 587.33, 493.88],
    },
    {
      left: [98.0, 146.83, 196.0], // G2 - D3 - G3
      right: [246.94, 293.66, 369.99, 293.66, 493.88, 440.0],
    },
    {
      left: [146.83, 220.0, 293.66], // D3 - A3 - D4
      right: [369.99, 440.0, 587.33, 440.0, 659.25, 587.33],
    },
    {
      left: [110.0, 164.81, 220.0], // A2 - E3 - A3
      right: [277.18, 329.63, 440.0, 329.63, 554.37, 493.88],
    },
  ];

  const triggerPianoKey = (freq: number, startTime: number, dur: number, vol: number) => {
    // Warm fundamental + gentle 2nd harmonic hammer transient
    const body = ctx.createOscillator();
    const bodyGain = ctx.createGain();
    body.type = "triangle";
    body.frequency.setValueAtTime(freq, startTime);
    bodyGain.gain.setValueAtTime(0.001, startTime);
    bodyGain.gain.linearRampToValueAtTime(vol, startTime + 0.012);
    bodyGain.gain.exponentialRampToValueAtTime(0.001, startTime + dur);
    body.connect(bodyGain);
    bodyGain.connect(masterFilter);
    body.start(startTime);
    body.stop(startTime + dur + 0.05);

    const overtone = ctx.createOscillator();
    const overGain = ctx.createGain();
    overtone.type = "sine";
    overtone.frequency.setValueAtTime(freq * 2, startTime);
    overGain.gain.setValueAtTime(0.001, startTime);
    overGain.gain.linearRampToValueAtTime(vol * 0.28, startTime + 0.008);
    overGain.gain.exponentialRampToValueAtTime(0.001, startTime + dur * 0.45);
    overtone.connect(overGain);
    overGain.connect(masterFilter);
    overtone.start(startTime);
    overtone.stop(startTime + dur * 0.5);
  };

  const stepSec = 0.26; // Gentle flowing 8th-note grid (~115 eighth-note feel)
  for (let t = 0, step = 0; t < totalSec; t += stepSec, step++) {
    const startTime = ctx.currentTime + t;
    const bar = pianoBars[Math.floor(step / 12) % pianoBars.length];
    const s = step % 12;

    // Left-hand rolling broken chord on steps 0, 2, 4
    if (s === 0 || s === 2 || s === 4) {
      const leftFreq = bar.left[s / 2];
      triggerPianoKey(leftFreq, startTime, stepSec * 8.5, 0.11);
    }

    // Right-hand expressive flowing melody on even steps
    if (s % 2 === 0) {
      const rightFreq = bar.right[s / 2];
      const isAccent = s === 0 || s === 8;
      triggerPianoKey(
        rightFreq,
        startTime,
        isAccent ? stepSec * 5.2 : stepSec * 3.4,
        isAccent ? 0.1 : 0.075
      );
    }
  }
}

export function startWrappedSynthTrack(
  totalMs: number,
  options: { connectSpeakers?: boolean; trackId?: MusicTrackId } = {}
): {
  stream: MediaStream;
  stop: () => void;
} | null {
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) return null;

  const trackId = options.trackId ?? "memories";
  const ctx = new AudioCtx();
  const dest = ctx.createMediaStreamDestination();

  const filterFreqByTrack: Record<MusicTrackId, number> = {
    memories: 1900,
  };

  const masterFilter = ctx.createBiquadFilter();
  masterFilter.type = "lowpass";
  masterFilter.frequency.setValueAtTime(
    filterFreqByTrack[trackId] ?? 1900,
    ctx.currentTime
  );

  const master = ctx.createGain();
  master.gain.value = 0.34;
  masterFilter.connect(master);
  master.connect(dest);
  if (options.connectSpeakers) {
    master.connect(ctx.destination);
  }

  const totalSec = totalMs / 1000;
  void trackId;
  scheduleMemoriesTrack(ctx, masterFilter, totalSec);

  return {
    stream: dest.stream,
    stop: () => {
      void ctx.close();
    },
  };
}

export async function downloadWrappedVideo(
  slides: WrappedSlide[],
  ratio: CardRatio,
  username: string,
  onProgress?: (pct: number) => void,
  withMusic = true,
  trackId: MusicTrackId = "memories",
  designId: VideoDesignId = "editorial",
  audioOptions?: {
    withSfx?: boolean;
    musicVolume?: number;
    sfxVolume?: number;
  }
): Promise<void> {
  if (typeof MediaRecorder === "undefined") {
    throw new Error("Video recording is not supported in this browser.");
  }

  if (designId === "captured") {
    await preloadCapturedAssets();
  } else if (designId === "abyss") {
    await preloadAbyssAssets();
  } else if (designId === "velocity") {
    await preloadVelocityAssets();
  } else if (designId === "editorial") {
    await preloadCosmicAssets();
  }

  const canvas = document.createElement("canvas");
  drawSlideToCanvas(canvas, slides, 0, ratio, 0, designId);

  const totalMs =
    designId === "captured"
      ? CAPTURED_TOTAL_MS
      : designId === "mercury"
        ? MERCURY_TOTAL_MS
        : designId === "abyss"
          ? ABYSS_TOTAL_MS
          : designId === "velocity"
            ? VELOCITY_TOTAL_MS
            : getTotalVideoMs(slides.length);

  const videoStream = canvas.captureStream(designId === "velocity" ? 30 : 60);
  const withSfx = audioOptions?.withSfx ?? true;
  const audio =
    designId === "captured"
      ? withMusic || withSfx
        ? startCapturedAudioTrack({
            startOffsetMs: 0,
            withMusic,
            musicVolume: audioOptions?.musicVolume ?? 0.85,
            withSfx,
            sfxVolume: audioOptions?.sfxVolume ?? 0.75,
          })
        : null
      : designId === "mercury"
        ? withMusic || withSfx
          ? startMercuryAudioTrack({
              startOffsetMs: 0,
              withMusic,
              musicVolume: audioOptions?.musicVolume ?? 0.85,
              withSfx,
              sfxVolume: audioOptions?.sfxVolume ?? 0.75,
            })
          : null
        : designId === "abyss"
          ? withMusic || withSfx
            ? startAbyssAudioTrack({
                connectSpeakers: false,
                startOffsetMs: 0,
                withMusic,
                musicVolume: audioOptions?.musicVolume ?? 0.85,
                withSfx,
                sfxVolume: audioOptions?.sfxVolume ?? 0.75,
              })
            : null
          : designId === "velocity"
            ? withMusic || withSfx
              ? startVelocityAudioTrack({
                  connectSpeakers: false,
                  startOffsetMs: 0,
                  withMusic,
                  musicVolume: audioOptions?.musicVolume ?? 0.85,
                  withSfx,
                  sfxVolume: audioOptions?.sfxVolume ?? 0.75,
                })
              : null
            : withMusic
              ? startWrappedSynthTrack(totalMs, { trackId })
              : null;
  const combinedStream = new MediaStream([
    ...videoStream.getVideoTracks(),
    ...(audio?.stream ? audio.stream.getAudioTracks() : []),
  ]);

  const mimeType = MediaRecorder.isTypeSupported("video/webm;codecs=vp8,opus")
    ? "video/webm;codecs=vp8,opus"
    : MediaRecorder.isTypeSupported("video/webm;codecs=vp9,opus")
      ? "video/webm;codecs=vp9,opus"
      : MediaRecorder.isTypeSupported("video/webm;codecs=vp8")
        ? "video/webm;codecs=vp8"
        : "video/webm";
  const recorder = new MediaRecorder(combinedStream, {
    mimeType,
    videoBitsPerSecond: 8_000_000,
    audioBitsPerSecond: 128_000,
  });
  const chunks: Blob[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data);
  };

  const stopped = new Promise<Blob>((resolve) => {
    recorder.onstop = () => resolve(new Blob(chunks, { type: "video/webm" }));
  });

  recorder.start(250);

  const start = performance.now();
  let lastReportedPct = -1;

  await new Promise<void>((resolve) => {
    const tick = () => {
      const elapsed = performance.now() - start;
      if (elapsed >= totalMs) {
        if (designId === "captured") {
          drawSlideToCanvas(canvas, slides, 8, ratio, 1, designId);
        } else if (designId === "mercury" || designId === "abyss") {
          drawSlideToCanvas(canvas, slides, 7, ratio, 1, designId);
        } else if (designId === "velocity") {
          drawSlideToCanvas(canvas, slides, VELOCITY_SCENES.length - 1, ratio, 1, designId);
        } else {
          drawSlideToCanvas(canvas, slides, slides.length - 1, ratio, 1, designId);
        }
        onProgress?.(100);
        resolve();
        return;
      }

      if (designId === "captured") {
        const { sceneIndex, sceneProgress } = getCapturedAtMs(elapsed);
        drawSlideToCanvas(canvas, slides, sceneIndex, ratio, sceneProgress, designId);
      } else if (designId === "mercury") {
        const { sceneIndex, sceneProgress } = getMercuryAtMs(elapsed);
        drawSlideToCanvas(canvas, slides, sceneIndex, ratio, sceneProgress, designId);
      } else if (designId === "abyss") {
        const { sceneIndex, sceneProgress } = getAbyssAtMs(elapsed);
        drawSlideToCanvas(canvas, slides, sceneIndex, ratio, sceneProgress, designId);
      } else if (designId === "velocity") {
        const { sceneIndex, sceneProgress } = getVelocityAtMs(elapsed);
        drawSlideToCanvas(canvas, slides, sceneIndex, ratio, sceneProgress, designId);
      } else {
        const { slideIndex: slideIdx, slideProgress } = getChapterAtMs(
          elapsed,
          slides.length
        );
        drawSlideToCanvas(canvas, slides, slideIdx, ratio, slideProgress, designId);
      }
      const pct = Math.min(99, Math.round((elapsed / totalMs) * 100));
      if (pct !== lastReportedPct) {
        lastReportedPct = pct;
        onProgress?.(pct);
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });

  recorder.stop();
  audio?.stop();
  const videoBlob = await stopped;
  triggerDownload(videoBlob, `${username}-wrapped-video.webm`);
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
