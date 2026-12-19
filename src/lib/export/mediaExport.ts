import JSZip from "jszip";
import type { WrappedReportData } from "@/types";
import { formatCompactCount, formatCount } from "@/lib/formatters";

export type CardRatio = "wide" | "9:16" | "4:5" | "1:1";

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
  const yearLabel =
    data.earliestYear && data.latestYear
      ? data.earliestYear === data.latestYear
        ? `${data.latestYear}`
        : `${data.earliestYear}-${data.latestYear}`
      : "All Time";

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
        { value: formatCount(data.followersCount), label: "Followers" },
        { value: formatCount(data.likesCount), label: "Likes" },
        { value: formatCount(data.messagesCount), label: "Messages" },
        { value: formatCount(data.savedCount), label: "Saved" },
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
        { value: formatCount(data.followingCount), label: "Following" },
        { value: formatCount(data.mutualsCount), label: "Mutuals" },
        { value: formatCount(data.notFollowingBack.length), label: "Non-Mutuals" },
        { value: formatCount(data.fans.length), label: "Fans" },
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
        { value: formatCount(data.likesCount), label: "Likes Given" },
        { value: formatCount(data.savedCount), label: "Saved" },
        { value: formatCount(data.commentsCount), label: "Comments" },
        { value: formatCount(data.storyInteractionsCount), label: "Stories" },
      ],
      colors: ["#2d0a18", "#dc2626", "#fb923c"],
    },
    {
      eyebrow: "IN THE DMS • MESSAGING",
      badge: "DM",
      icon: "dm",
      title: `${formatCompactCount(data.messagesCount)} Messages`,
      stat: hideNames
        ? `${formatCount(data.conversationsCount ?? data.topConversations.length)} Chats`
        : data.topConversations[0]?.label
          ? `Top Chat: ${data.topConversations[0].label}`
          : "Quiet Inbox",
      subtitle: "Your messaging activity at a glance.",
      stats: [
        {
          value: formatCount(data.conversationsCount ?? data.topConversations.length),
          label: "Conversations",
        },
        {
          value: data.topConversations[0] ? `${formatCount(data.topConversations[0].count)} msgs` : "0",
          label: "Top Chat",
        },
        {
          value: formatCount(data.messagesSent ?? 0),
          label: "Sent",
        },
        {
          value: formatCount(data.messagesReceived ?? 0),
          label: "Received",
        },
      ],
      colors: ["#091540", "#1d4ed8", "#7c3aed"],
    },
    {
      eyebrow: "TOP LIKED CREATORS",
      badge: "#1",
      icon: "trophy",
      title: hideNames
        ? `${formatCount(data.likesCount)} Likes`
        : data.topLikedCreators[0]?.label ?? "Feed Explorer",
      stat: hideNames
        ? `${formatCount(data.topLikedCreators[0]?.count ?? 0)} on #1 Creator`
        : data.topLikedCreators[0]
          ? `${formatCount(data.topLikedCreators[0].count)} likes`
          : `${formatCount(data.likesCount)} likes`,
      subtitle: hideNames
        ? "Your total likes across posts and comments."
        : "Accounts you double-tapped the most.",
      ...(hideNames
        ? {
          stats: [
            {
              value: formatCount(data.postLikesCount ?? data.likesCount),
              label: "Post Likes",
            },
            {
              value: formatCount(data.commentLikesCount ?? 0),
              label: "Comment Likes",
            },
            {
              value: formatCount(data.topLikedCreators[0]?.count ?? 0),
              label: "#1 Creator",
            },
            {
              value: formatCount(data.savedCount),
              label: "Saved Posts",
            },
          ],
        }
        : {
          list: data.topLikedCreators
            .slice(0, 5)
            .map((c, i) => `${i + 1}. ${c.label} (${formatCount(c.count)})`),
        }),
      colors: ["#022c22", "#0d9488", "#06b6d4"],
    },
    {
      eyebrow: "TOP CHATS & SEARCHES",
      badge: "06",
      icon: "search",
      title: hideNames
        ? `${formatCount(data.searchesCount)} Searches`
        : data.topSearches[0]?.label
          ? `"${data.topSearches[0].label}"`
          : "Top Searches",
      stat: hideNames
        ? `${formatCount(data.conversationsCount ?? data.topConversations.length)} Active Chats`
        : `${formatCount(data.searchesCount)} Total Searches`,
      subtitle: hideNames
        ? "Your search and inbox volume in numbers."
        : "Your most searched topics.",
      ...(hideNames
        ? {
          stats: [
            {
              value: formatCount(data.accountSearchesCount ?? 0),
              label: "Account Searches",
            },
            {
              value: formatCount(data.keywordSearchesCount ?? data.searchesCount),
              label: "Keyword Searches",
            },
            {
              value: formatCount(data.topConversations[0]?.count ?? 0),
              label: "#1 Chat Msgs",
            },
            {
              value: formatCount(data.messagesCount),
              label: "Total DMs",
            },
          ],
        }
        : {
          list: data.topSearches
            .slice(0, 5)
            .map((s, i) => `${i + 1}. ${s.label} (${formatCount(s.count)}x)`),
        }),
      colors: ["#0c1445", "#0284c7", "#4f46e5"],
    },
    {
      eyebrow: "YOUR IG CHARACTER",
      badge: "ID",
      icon: "persona",
      title: data.persona.title,
      stat: "Persona Match",
      subtitle: data.persona.description,
      stats: hideNames
        ? [
          { value: formatCount(data.likesCount), label: "Total Likes" },
          { value: formatCount(data.messagesCount), label: "Total Messages" },
        ]
        : [
          { value: data.topLikedCreators[0]?.label ?? "N/A", label: "Top Creator" },
          { value: data.topConversations[0]?.label ?? "N/A", label: "Top Chat" },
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
        { value: formatCount(data.commentsCount), label: "Comments" },
        { value: formatCount(data.searchesCount), label: "Searches" },
        { value: formatCount(data.storyInteractionsCount), label: "Stories" },
        { value: formatCount(data.mutualsCount), label: "Mutuals" },
      ],
      colors: ["#1e1b4b", "#be185d", "#2563eb"],
    },
    {
      eyebrow: `MY EXPORT SUMMARY • ${yearLabel}`,
      badge: "ALL",
      icon: "trophy",
      title: "Export Summary",
      stat: data.persona.title,
      subtitle: `${formatCount(data.filesScanned ?? data.filesParsed)} files scanned locally`,
      stats: [
        { value: formatCount(data.followersCount), label: "Followers" },
        { value: formatCount(data.followingCount), label: "Following" },
        { value: formatCount(data.likesCount), label: "Likes" },
        { value: formatCount(data.savedCount), label: "Saved" },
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

export function drawSlideToCanvas(
  canvas: HTMLCanvasElement,
  slides: WrappedSlide[],
  slideIndex: number,
  ratio: CardRatio,
  slideProgress = 1
): void {
  const { width, height } = getCanvasDimensions(ratio);
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const isAnimated = slideProgress < 1;
  const p = isAnimated ? slideProgress : 1;
  const globalTime = isAnimated ? slideIndex + p : slideIndex + 0.5;
  const slide = slides[slideIndex];
  const nextSlide = slides[Math.min(slides.length - 1, slideIndex + 1)];
  const blendT = isAnimated && p > 0.72 ? (p - 0.72) / 0.28 : 0;
  const baseScale = Math.min(width, height);

  // 1. Deep Universe Void Base
  const spaceGrad = ctx.createLinearGradient(0, 0, width, height);
  spaceGrad.addColorStop(0, "#040612");
  spaceGrad.addColorStop(0.55, "#070b1e");
  spaceGrad.addColorStop(1, "#03040c");
  ctx.fillStyle = spaceGrad;
  ctx.fillRect(0, 0, width, height);

  // 2. Continuous Cosmic Nebula Clouds (smoothly cross-fading between chapters)
  const neb1X = width * (0.28 + Math.sin(globalTime * 0.45) * 0.14);
  const neb1Y = height * (0.26 + Math.cos(globalTime * 0.35) * 0.1);
  const neb1 = ctx.createRadialGradient(
    neb1X,
    neb1Y,
    20,
    neb1X,
    neb1Y,
    width * 0.68
  );
  neb1.addColorStop(0, lerpColorRgba(slide.colors[1], nextSlide.colors[1], blendT, 0.48));
  neb1.addColorStop(0.5, lerpColorRgba(slide.colors[1], nextSlide.colors[1], blendT, 0.16));
  neb1.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = neb1;
  ctx.fillRect(0, 0, width, height);

  const neb2X = width * (0.74 - Math.sin(globalTime * 0.4) * 0.14);
  const neb2Y = height * (0.74 + Math.sin(globalTime * 0.3) * 0.1);
  const neb2 = ctx.createRadialGradient(
    neb2X,
    neb2Y,
    20,
    neb2X,
    neb2Y,
    width * 0.65
  );
  neb2.addColorStop(0, lerpColorRgba(slide.colors[2], nextSlide.colors[2], blendT, 0.42));
  neb2.addColorStop(0.5, lerpColorRgba(slide.colors[2], nextSlide.colors[2], blendT, 0.14));
  neb2.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = neb2;
  ctx.fillRect(0, 0, width, height);

  // 3. 3D Spaceship Warp Starfield (continuous forward travel across all slides)
  const vanishX = width * 0.5;
  const vanishY = height * 0.46;
  const maxRadius = Math.hypot(width, height) * 0.65;
  const starCount = 115;

  for (let i = 0; i < starCount; i++) {
    const theta = ((i * 137.508) % 360) * (Math.PI / 180);
    const z0 = ((i * 0.6180339887) % 1);
    const z = isAnimated ? ((z0 - globalTime * 0.24) % 1 + 1) % 1 : z0;
    const depth = 1 - z; // 0 = far center, 1 = close edge
    const r = Math.pow(depth, 1.75) * maxRadius;
    const sx = vanishX + Math.cos(theta) * r;
    const sy = vanishY + Math.sin(theta) * r;

    if (sx < -20 || sx > width + 20 || sy < -20 || sy > height + 20) continue;

    const alpha = Math.min(0.95, depth * 1.15) * (0.5 + 0.5 * ((i % 3) / 2));
    const starSize = (0.9 + depth * 2.5) * (baseScale / 1080);

    // Subtle warp speed trail behind closer stars
    if (isAnimated && depth > 0.25) {
      const prevR = Math.pow(Math.max(0, depth - 0.045), 1.75) * maxRadius;
      const px = vanishX + Math.cos(theta) * prevR;
      const py = vanishY + Math.sin(theta) * prevR;
      ctx.strokeStyle = `rgba(255,255,255,${(alpha * 0.42).toFixed(3)})`;
      ctx.lineWidth = Math.max(0.8, starSize * 0.85);
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(sx, sy);
      ctx.stroke();
    }

    ctx.fillStyle = `rgba(255,255,255,${alpha.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(sx, sy, starSize, 0, Math.PI * 2);
    ctx.fill();
  }

  // 4. Distant Glowing Planet & Cosmic Horizon Arc (continuous orbital motion)
  const planetX = width * (0.84 - Math.sin(globalTime * 0.25) * 0.06);
  const planetY = height * (0.2 + Math.cos(globalTime * 0.22) * 0.04);
  const planetR = baseScale * 0.13;
  const planetGrad = ctx.createRadialGradient(
    planetX - planetR * 0.35,
    planetY - planetR * 0.35,
    planetR * 0.08,
    planetX,
    planetY,
    planetR
  );
  planetGrad.addColorStop(0, "rgba(255,255,255,0.28)");
  planetGrad.addColorStop(0.65, lerpColorRgba(slide.colors[2], nextSlide.colors[2], blendT, 0.22));
  planetGrad.addColorStop(1, "rgba(255,255,255,0.02)");
  ctx.fillStyle = planetGrad;
  ctx.beginPath();
  ctx.arc(planetX, planetY, planetR, 0, Math.PI * 2);
  ctx.fill();

  // Tilted planetary ring
  ctx.save();
  ctx.translate(planetX, planetY);
  ctx.rotate(-0.35 + globalTime * 0.05);
  ctx.strokeStyle = "rgba(255,255,255,0.16)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, 0, planetR * 1.65, planetR * 0.36, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Subtle cosmic horizon arc at bottom
  ctx.save();
  ctx.strokeStyle = "rgba(255,255,255,0.12)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(width / 2, height * 1.62, height * 0.8, Math.PI * 1.25, Math.PI * 1.75);
  ctx.stroke();
  ctx.restore();

  const pad = Math.round(width * 0.08);
  const contentWidth = width - pad * 2;
  const isCompactHeight = height <= width;

  // 5. Top Story Progress Bars
  if (isAnimated && slides.length > 1) {
    const barY = Math.round(height * 0.036);
    const barGap = 8;
    const eachW = (contentWidth - barGap * (slides.length - 1)) / slides.length;
    for (let i = 0; i < slides.length; i++) {
      const bx = pad + i * (eachW + barGap);
      ctx.fillStyle = "rgba(255,255,255,0.22)";
      ctx.beginPath();
      ctx.roundRect(bx, barY, eachW, 4.5, 3);
      ctx.fill();

      const fillRatio = i < slideIndex ? 1 : i === slideIndex ? p : 0;
      if (fillRatio > 0) {
        ctx.fillStyle = "rgba(255,255,255,0.95)";
        ctx.beginPath();
        ctx.roundRect(bx, barY, Math.max(4, eachW * fillRatio), 4.5, 3);
        ctx.fill();
      }
    }
  }

  // Eyebrow
  const eyebrowAlpha = isAnimated ? easeOutCubic(segmentProgress(p, 0.0, 0.16)) : 1;
  const eyebrowExit = isAnimated && p > 0.86 ? 1 - (p - 0.86) / 0.14 : 1;
  const eyebrowY = Math.round(height * (isCompactHeight ? 0.088 : 0.095));
  ctx.save();
  ctx.globalAlpha = eyebrowAlpha * eyebrowExit;
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  ctx.font = `700 ${Math.round(baseScale * 0.023)}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
  ctx.fillText(slide.eyebrow, pad, eyebrowY);
  ctx.restore();

  // Pre-measure floating cosmic content (NO heavy outer box, NO icon circle)
  const innerPadX = Math.round(width * 0.04);
  const innerWidth = contentWidth - innerPadX * 2;

  const titleFontSize = Math.round(baseScale * (isCompactHeight ? 0.064 : 0.074));
  ctx.font = `900 ${titleFontSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
  const countProgress = isAnimated ? segmentProgress(p, 0.06, 0.56) : 1;
  const displayTitle = isAnimated
    ? animateNumericText(slide.title, countProgress)
    : slide.title;
  const titleLines = wrapText(ctx, displayTitle, innerWidth);

  const statFontSize = Math.round(baseScale * 0.032);
  ctx.font = `700 ${statFontSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
  const displayStat = isAnimated
    ? animateNumericText(slide.stat, countProgress)
    : slide.stat;
  const statWidth = Math.min(innerWidth, ctx.measureText(displayStat).width + 56);
  const pillHeight = statFontSize + 28;

  const subFontSize = Math.round(baseScale * 0.028);
  ctx.font = `400 ${subFontSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
  const subLines = wrapText(ctx, slide.subtitle, innerWidth);

  const listSize = Math.round(baseScale * 0.024);
  const listRowHeight = Math.round(listSize * 2.15);
  const listItems = slide.list ?? [];

  const statsCols = slide.stats && slide.stats.length > 4 ? 3 : 2;
  const statsRows = slide.stats ? Math.ceil(slide.stats.length / statsCols) : 0;
  const statsRowHeight = Math.round(baseScale * 0.122);
  const statsGridHeight = statsRows > 0 ? statsRows * statsRowHeight + 28 : 0;

  const totalContentHeight =
    titleLines.length * (titleFontSize * 1.15) +
    16 +
    pillHeight +
    28 +
    subLines.length * (subFontSize * 1.38) +
    statsGridHeight +
    (listItems.length > 0 ? 28 + listItems.length * listRowHeight : 0);

  const startY = Math.round((height - totalContentHeight) / 2);

  // Seamless spaceship fly-through camera transform (emerge from deep space -> fly past camera)
  const enterT = isAnimated ? easeOutCubic(segmentProgress(p, 0.0, 0.22)) : 1;
  const exitT = isAnimated && p > 0.85 ? (p - 0.85) / 0.15 : 0;
  const flyScale = isAnimated
    ? (0.86 + 0.14 * enterT) * (1 + 0.025 * p) * (1 + 0.12 * exitT)
    : 1;
  const flyAlpha = isAnimated
    ? Math.max(0, Math.min(1, enterT * (1 - exitT)))
    : 1;

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";

  ctx.save();
  ctx.globalAlpha = flyAlpha;
  ctx.translate(width / 2, height / 2);
  ctx.scale(flyScale, flyScale);
  ctx.translate(-width / 2, -height / 2);

  const centerX = width / 2;
  const innerX = pad + innerPadX;
  let y = startY + titleFontSize * 0.85;

  // Kinetic Title with cosmic glow
  const titleT = isAnimated ? easeOutCubic(segmentProgress(p, 0.04, 0.26)) : 1;
  ctx.save();
  ctx.globalAlpha = flyAlpha * titleT;
  ctx.shadowColor = "rgba(0,0,0,0.55)";
  ctx.shadowBlur = 28;
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.font = `900 ${titleFontSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
  const titleOffsetY = (1 - titleT) * 20;
  for (const l of titleLines) {
    ctx.fillText(l, centerX, y + titleOffsetY);
    y += titleFontSize * 1.15;
  }
  ctx.restore();

  // Floating Glass Achievement Pill
  y += 8;
  const pillT = isAnimated ? easeOutBack(segmentProgress(p, 0.12, 0.34)) : 1;
  ctx.save();
  ctx.globalAlpha = flyAlpha * Math.min(1, pillT * 1.2);
  ctx.translate(centerX, y + pillHeight / 2);
  ctx.scale(Math.max(0.01, pillT), Math.max(0.01, pillT));
  ctx.font = `700 ${statFontSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
  ctx.fillStyle = "rgba(255,255,255,0.12)";
  ctx.beginPath();
  ctx.roundRect(-statWidth / 2, -pillHeight / 2, statWidth, pillHeight, 20);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.34)";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.fillText(displayStat, 0, statFontSize * 0.34);
  ctx.restore();
  y += pillHeight + 34;

  // Subtitle
  const subT = isAnimated ? easeOutCubic(segmentProgress(p, 0.16, 0.36)) : 1;
  ctx.save();
  ctx.globalAlpha = flyAlpha * subT;
  ctx.font = `400 ${subFontSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
  ctx.fillStyle = "rgba(255,255,255,0.88)";
  ctx.textAlign = "center";
  for (const l of subLines) {
    ctx.fillText(l, centerX, y + (1 - subT) * 14);
    y += subFontSize * 1.38;
  }
  ctx.restore();

  // Floating Translucent Cosmic Stat Tiles (no heavy outer container)
  if (slide.stats && slide.stats.length > 0) {
    const colGap = 16;
    const rowGap = 14;
    const tileW = (innerWidth - colGap * (statsCols - 1)) / statsCols;
    const tileH = statsRowHeight - rowGap;
    const valSize = Math.round(baseScale * 0.036);
    const lblSize = Math.round(baseScale * 0.021);

    ctx.textAlign = "left";
    slide.stats.forEach((cell, idx) => {
      const col = idx % statsCols;
      const row = Math.floor(idx / statsCols);
      const cellEnter = isAnimated
        ? easeOutCubic(segmentProgress(p, 0.2 + idx * 0.055, 0.42 + idx * 0.055))
        : 1;
      const cellCountP = isAnimated
        ? segmentProgress(p, 0.22 + idx * 0.04, 0.62 + idx * 0.03)
        : 1;
      const cellX = innerX + col * (tileW + colGap);
      const cellY = y + 14 + row * statsRowHeight + (1 - cellEnter) * 20;

      ctx.save();
      ctx.globalAlpha = flyAlpha * cellEnter;
      ctx.fillStyle = "rgba(255,255,255,0.08)";
      ctx.beginPath();
      ctx.roundRect(cellX, cellY, tileW, tileH, 18);
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.2)";
      ctx.lineWidth = 1.25;
      ctx.stroke();

      ctx.fillStyle = "rgba(255,255,255,0.72)";
      ctx.font = `700 ${lblSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
      ctx.fillText(cell.label.toUpperCase(), cellX + 18, cellY + 15 + lblSize * 0.8);

      const displayVal = isAnimated
        ? animateNumericText(cell.value, cellCountP)
        : cell.value;
      ctx.fillStyle = "#ffffff";
      ctx.font = `800 ${valSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
      ctx.fillText(
        displayVal,
        cellX + 18,
        cellY + 15 + lblSize * 0.8 + valSize + 6
      );
      ctx.restore();
    });
  }

  // Animated Leaderboard Bars for List Slides
  if (listItems.length > 0) {
    y += 14;
    const barRatios = [1.0, 0.8, 0.65, 0.52, 0.4];
    listItems.forEach((rawRow, idx) => {
      const rowEnter = isAnimated
        ? easeOutCubic(segmentProgress(p, 0.2 + idx * 0.06, 0.44 + idx * 0.06))
        : 1;
      const barGrow = isAnimated
        ? easeOutCubic(segmentProgress(p, 0.26 + idx * 0.06, 0.6 + idx * 0.06))
        : 1;
      const rowY = y + idx * listRowHeight + (1 - rowEnter) * 18;
      const barH = listRowHeight - 8;

      ctx.save();
      ctx.globalAlpha = flyAlpha * rowEnter;
      ctx.fillStyle = "rgba(255,255,255,0.07)";
      ctx.beginPath();
      ctx.roundRect(innerX, rowY, innerWidth, barH, 14);
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.14)";
      ctx.lineWidth = 1;
      ctx.stroke();

      const fillW = innerWidth * (barRatios[idx] ?? 0.35) * barGrow;
      ctx.fillStyle =
        idx === 0 ? "rgba(255,255,255,0.22)" : "rgba(255,255,255,0.12)";
      ctx.beginPath();
      ctx.roundRect(innerX, rowY, Math.max(16, fillW), barH, 14);
      ctx.fill();

      ctx.textAlign = "left";
      ctx.font = `${idx === 0 ? "800" : "600"} ${listSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
      ctx.fillStyle = "#ffffff";
      ctx.fillText(rawRow, innerX + 18, rowY + barH * 0.66);
      ctx.restore();
    });
  }

  ctx.restore();

  // Watermark footer
  ctx.fillStyle = "rgba(255,255,255,0.65)";
  ctx.font = `600 ${Math.round(width * 0.021)}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
  ctx.fillText("Insta Wrapped", pad, height - Math.round(height * 0.045));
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
  const slide: WrappedSlide = {
    eyebrow: `YOUR IG CHARACTER • @${data.username}`,
    badge: "ID",
    icon: "persona",
    title: data.persona.title,
    stat: `@${data.username}`,
    subtitle: reasonLine,
    stats: [
      { value: data.topLikedCreators[0]?.label ?? "N/A", label: "Top Creator" },
      { value: data.topConversations[0]?.label ?? "N/A", label: "Top Chat" },
    ],
    colors: ["#1a0b2e", "#be185d", "#f97316"],
  };
  const canvas = document.createElement("canvas");
  drawSlideToCanvas(canvas, [slide], 0, "1:1", 1);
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

export type MusicTrackId =
  | "memories"
  | "midnight"
  | "upbeat"
  | "golden"
  | "retro"
  | "tropical"
  | "piano";

export const MUSIC_TRACKS: Array<{ id: MusicTrackId; label: string }> = [
  { id: "memories", label: "Warm Memories" },
  { id: "midnight", label: "Midnight Lo-Fi" },
  { id: "upbeat", label: "Upbeat Pop" },
  { id: "golden", label: "Golden Hour" },
  { id: "retro", label: "Retro Synthwave" },
  { id: "tropical", label: "Summer Breeze" },
  { id: "piano", label: "Soft Piano" },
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
    midnight: 1400,
    upbeat: 6800,
    golden: 2800,
    retro: 4200,
    tropical: 5600,
    piano: 2200,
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

  if (trackId === "midnight") {
    scheduleMidnightLofiTrack(ctx, masterFilter, totalSec);
  } else if (trackId === "upbeat") {
    scheduleUpbeatPopTrack(ctx, masterFilter, totalSec);
  } else if (trackId === "golden") {
    scheduleGoldenWaltzTrack(ctx, masterFilter, totalSec);
  } else if (trackId === "retro") {
    scheduleRetroSynthwaveTrack(ctx, masterFilter, totalSec);
  } else if (trackId === "tropical") {
    scheduleTropicalBreezeTrack(ctx, masterFilter, totalSec);
  } else if (trackId === "piano") {
    scheduleSoftPianoTrack(ctx, masterFilter, totalSec);
  } else {
    scheduleMemoriesTrack(ctx, masterFilter, totalSec);
  }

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
  trackId: MusicTrackId = "memories"
): Promise<void> {
  if (typeof MediaRecorder === "undefined") {
    throw new Error("Video recording is not supported in this browser.");
  }

  const canvas = document.createElement("canvas");
  drawSlideToCanvas(canvas, slides, 0, ratio, 0);

  const msPerSlide = 3000;
  const totalMs = slides.length * msPerSlide;

  const videoStream = canvas.captureStream(60);
  const audio = withMusic ? startWrappedSynthTrack(totalMs, { trackId }) : null;
  const combinedStream = new MediaStream([
    ...videoStream.getVideoTracks(),
    ...(audio ? audio.stream.getAudioTracks() : []),
  ]);

  const mimeType = MediaRecorder.isTypeSupported("video/webm;codecs=vp9,opus")
    ? "video/webm;codecs=vp9,opus"
    : MediaRecorder.isTypeSupported("video/webm;codecs=vp9")
      ? "video/webm;codecs=vp9"
      : "video/webm";
  const recorder = new MediaRecorder(combinedStream, {
    mimeType,
    videoBitsPerSecond: 12_000_000,
    audioBitsPerSecond: 192_000,
  });
  const chunks: Blob[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data);
  };

  const stopped = new Promise<Blob>((resolve) => {
    recorder.onstop = () => resolve(new Blob(chunks, { type: "video/webm" }));
  });

  recorder.start();

  const start = performance.now();

  await new Promise<void>((resolve) => {
    const tick = () => {
      const elapsed = performance.now() - start;
      if (elapsed >= totalMs) {
        drawSlideToCanvas(canvas, slides, slides.length - 1, ratio, 1);
        onProgress?.(100);
        resolve();
        return;
      }
      const slideIdx = Math.min(
        slides.length - 1,
        Math.floor(elapsed / msPerSlide)
      );
      const slideProgress = (elapsed % msPerSlide) / msPerSlide;
      drawSlideToCanvas(canvas, slides, slideIdx, ratio, slideProgress);
      onProgress?.(Math.round((elapsed / totalMs) * 100));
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
