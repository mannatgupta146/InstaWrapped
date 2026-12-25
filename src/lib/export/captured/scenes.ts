import type { WrappedSlide } from "../mediaExport";
import {
  animateNumericText,
  easeOutCubic,
  segmentProgress,
  wrapText,
} from "../cosmic/types";
import { drawTapRipple } from "./gestures";
import { drawBookmarkIcon, drawHeartIcon } from "./phoneRenderer";
import { CAPTURED_SCENES, getDeviceClockStrings } from "./timeline";

const SANS =
  '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';

const BG = "#09090b";
const SURFACE = "#141418";
const WHITE = "#f5f5f5";
const MUTED = "#a1a1aa";
const SUBTLE = "#71717a";
const LINE = "rgba(255, 255, 255, 0.12)";
const IG_RED = "#ff3040";
const IG_PINK = "#e1306c";
const IG_PINK_SOFT = "#f472b6";
const IG_BLUE = "#0095f6";

let sessionBaseTs: number | null = null;
function getBaseTs(): number {
  if (sessionBaseTs === null) sessionBaseTs = Date.now();
  return sessionBaseTs;
}

function splitLead(text: string): { lead: string; rest: string } {
  const m = text.match(/^([\d,.]+[KMB]?)\s+(.+)$/i);
  if (!m) return { lead: text, rest: "" };
  return { lead: m[1], rest: m[2] };
}

function getInitials(name: string): string {
  const clean = name.replace(/^@/, "").trim();
  const parts = clean.split(/[\s._-]+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return clean.slice(0, 2).toUpperCase() || "IG";
}

function fitSize(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxW: number,
  ideal: number,
  min: number,
  fontFn: (s: number) => string
): number {
  let s = ideal;
  while (s > min) {
    ctx.font = fontFn(s);
    if (ctx.measureText(text).width <= maxW) break;
    s = Math.floor(s - 2);
  }
  return Math.max(min, s);
}

function drawStoryRing(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  lineW: number
): void {
  const grad = ctx.createLinearGradient(cx - r, cy + r, cx + r, cy - r);
  grad.addColorStop(0, "#feda75");
  grad.addColorStop(0.3, "#fa7e1e");
  grad.addColorStop(0.62, "#d62976");
  grad.addColorStop(1, "#962fbf");
  ctx.strokeStyle = grad;
  ctx.lineWidth = lineW;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
}

function drawPersonAvatar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  bgColor: string,
  withRing = true,
  subLabel?: string
): void {
  ctx.save();
  if (withRing) {
    drawStoryRing(ctx, cx, cy, r + Math.max(3, r * 0.12), Math.max(2.5, r * 0.08));
  }
  ctx.fillStyle = bgColor;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();

  // Clean head-and-shoulders person silhouette
  ctx.fillStyle = WHITE;
  ctx.beginPath();
  ctx.arc(cx, cy - r * 0.18, r * 0.28, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.92, 0, Math.PI * 2);
  ctx.clip();
  ctx.beginPath();
  ctx.arc(cx, cy + r * 0.68, r * 0.52, Math.PI, 0);
  ctx.fill();
  ctx.restore();

  if (subLabel) {
    ctx.textAlign = "center";
    ctx.fillStyle = MUTED;
    ctx.font = `500 ${Math.round(r * 0.42)}px ${SANS}`;
    ctx.fillText(subLabel, cx, cy + r + Math.max(18, r * 0.58));
  }
  ctx.restore();
}

function drawInitialsAvatar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  initials: string,
  bgColor: string,
  withRing = true
): void {
  ctx.save();
  if (withRing) {
    drawStoryRing(ctx, cx, cy, r + Math.max(3, r * 0.12), Math.max(2.5, r * 0.08));
  }
  ctx.fillStyle = bgColor;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = WHITE;
  ctx.font = `700 ${Math.round(r * 0.72)}px ${SANS}`;
  ctx.fillText(initials, cx, cy + 1);
  ctx.restore();
}

function drawInstagramVectorGlyph(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  withGradientBox = true
): void {
  const x = cx - size * 0.5;
  const y = cy - size * 0.5;
  ctx.save();
  if (withGradientBox) {
    const grad = ctx.createLinearGradient(x, y + size, x + size, y);
    grad.addColorStop(0, "#feda75");
    grad.addColorStop(0.3, "#fa7e1e");
    grad.addColorStop(0.6, "#d62976");
    grad.addColorStop(1, "#962fbf");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(x, y, size, size, size * 0.24);
    ctx.fill();
  }
  const pad = size * 0.22;
  const gw = size - pad * 2;
  ctx.strokeStyle = WHITE;
  ctx.lineWidth = Math.max(2, size * 0.075);
  ctx.beginPath();
  ctx.roundRect(x + pad, y + pad, gw, gw, gw * 0.28);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, gw * 0.24, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = WHITE;
  ctx.beginPath();
  ctx.arc(x + size * 0.69, y + size * 0.31, gw * 0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPaperPlaneIcon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  color: string
): void {
  const r = size * 0.5;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(2, size * 0.085);
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(r * 0.9, -r * 0.75);
  ctx.lineTo(-r * 0.85, -r * 0.08);
  ctx.lineTo(-r * 0.1, r * 0.22);
  ctx.lineTo(r * 0.18, r * 0.85);
  ctx.closePath();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-r * 0.1, r * 0.22);
  ctx.lineTo(r * 0.9, -r * 0.75);
  ctx.stroke();
  ctx.restore();
}

function drawChapterHeader(
  ctx: CanvasRenderingContext2D,
  indexLabel: string,
  title: string,
  marginX: number,
  height: number,
  s: number,
  alpha: number
): number {
  const eyY = Math.round(height * 0.075);
  const hY = Math.round(eyY + Math.max(height * 0.058, s * 0.092));
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.textAlign = "left";
  const eySz = Math.round(Math.max(s * 0.028, height * 0.018));
  const hSz = Math.round(Math.max(s * 0.064, height * 0.04));
  ctx.fillStyle = SUBTLE;
  ctx.font = `600 ${eySz}px ${SANS}`;
  ctx.fillText(indexLabel.toUpperCase(), marginX, eyY);

  ctx.fillStyle = WHITE;
  ctx.font = `700 ${hSz}px ${SANS}`;
  ctx.fillText(title, marginX, hY);
  ctx.restore();
  return hY;
}

/**
 * Renders the "Instagram Unfolded" vector motion-graphics theme (38 seconds, 9 scenes).
 * Zero photographs, zero stock clips, zero physical phone bezels.
 */
export function drawCapturedScene(
  ctx: CanvasRenderingContext2D,
  slides: WrappedSlide[],
  sceneIndex: number,
  p: number,
  width: number,
  height: number,
  isAnimated: boolean
): void {
  const s = Math.min(width, height);
  const isPortrait = height > width;
  const ts = isPortrait ? Math.max(s, Math.round(height * 0.66)) : s;
  const marginX = Math.round(width * 0.08);
  const contentW = width - marginX * 2;
  const enter = (start: number, end: number) =>
    isAnimated ? easeOutCubic(segmentProgress(p, start, end)) : 1;

  // Compute live elapsed time for real device clock
  let elapsedAcc = 0;
  for (let i = 0; i < sceneIndex && i < CAPTURED_SCENES.length; i++) {
    elapsedAcc += CAPTURED_SCENES[i].durationMs;
  }
  const curDur = CAPTURED_SCENES[sceneIndex]?.durationMs ?? 4000;
  const elapsedMs = elapsedAcc + p * curDur;
  const { timeStr, dateStr } = getDeviceClockStrings(getBaseTs(), elapsedMs);

  // Pure dark matte background
  ctx.fillStyle = BG;
  ctx.fillRect(0, 0, width, height);

  const userHandle = slides[0]?.title ?? "@wrapped";

  // =========================================================================
  // SCENE 0 (0–2s): OPENING — Icon expands into full-screen dark viewport
  // =========================================================================
  if (sceneIndex === 0) {
    const expandT = enter(0.05, 0.55);
    const sceneFade = p > 0.86 ? Math.max(0, 1 - (p - 0.86) / 0.14) : 1;
    const iconSize = isPortrait
      ? s * (0.18 + expandT * 0.12)
      : s * (0.15 + expandT * 0.09);
    const iconCy = height * (isPortrait ? 0.34 : 0.31);

    ctx.save();
    ctx.globalAlpha = sceneFade;
    drawInstagramVectorGlyph(ctx, width * 0.5, iconCy, iconSize * 0.88, true);

    const textReveal = enter(0.28, 0.68);
    ctx.globalAlpha = textReveal * sceneFade;
    ctx.textAlign = "center";

    const titleSz = fitSize(
      ctx,
      "Instagram Wrapped",
      contentW * 0.92,
      Math.round(s * (isPortrait ? 0.088 : 0.078)),
      Math.round(s * 0.046),
      (sz) => `800 ${sz}px ${SANS}`
    );
    ctx.fillStyle = WHITE;
    ctx.font = `800 ${titleSz}px ${SANS}`;
    ctx.fillText(
      "Instagram Wrapped",
      width * 0.5,
      height * (isPortrait ? 0.56 : 0.595)
    );

    const subSz = Math.round(isPortrait ? Math.max(s * 0.046, height * 0.028) : s * 0.036);
    ctx.fillStyle = MUTED;
    ctx.font = `500 ${subSz}px ${SANS}`;
    ctx.fillText(
      "Your year, unfolded.",
      width * 0.5,
      height * (isPortrait ? 0.63 : 0.68)
    );

    const handleSz = fitSize(
      ctx,
      userHandle,
      contentW * 0.88,
      Math.round(isPortrait ? Math.max(s * 0.048, height * 0.03) : s * 0.036),
      Math.round(s * 0.026),
      (sz) => `600 ${sz}px ${SANS}`
    );
    ctx.fillStyle = IG_PINK;
    ctx.font = `600 ${handleSz}px ${SANS}`;
    ctx.fillText(userHandle, width * 0.5, height * (isPortrait ? 0.71 : 0.77));
    ctx.restore();
  }

  // =========================================================================
  // SCENE 1 (2–6s): YOUR CIRCLE — Profile circles connect & assemble into stats
  // =========================================================================
  else if (sceneIndex === 1) {
    const circleSlide = slides[1] ?? slides[0];
    const hY = drawChapterHeader(
      ctx,
      "01 · Connections",
      "Your Circle",
      marginX,
      height,
      s,
      enter(0, 0.2)
    );

    // Animated network of clear person-silhouette nodes with labels
    const netT = enter(0.08, 0.45);
    const avR = Math.round(s * (isPortrait ? 0.056 : 0.062));
    const netCy = Math.round(hY + height * (isPortrait ? 0.135 : 0.165));
    const centerAvX = width * 0.5;
    const spread = contentW * 0.29 * netT;

    const nodes = [
      { x: centerAvX - spread, y: netCy + s * 0.02, label: "Followers", col: "#27272a", ring: true },
      { x: centerAvX, y: netCy - s * 0.02, label: "You", col: "#18181b", ring: true },
      { x: centerAvX + spread, y: netCy + s * 0.02, label: "Following", col: "#27272a", ring: true },
    ];

    // Connecting lines
    ctx.save();
    ctx.globalAlpha = netT * 0.5;
    ctx.strokeStyle = LINE;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(nodes[0].x, nodes[0].y);
    ctx.lineTo(nodes[1].x, nodes[1].y);
    ctx.lineTo(nodes[2].x, nodes[2].y);
    ctx.stroke();
    ctx.restore();

    nodes.forEach((n, idx) => {
      const r = idx === 1 ? avR * 1.18 : avR * 0.92;
      drawPersonAvatar(ctx, n.x, n.y, r, n.col, n.ring, n.label);
    });

    // Primary stats: Followers + Following
    const { lead: followersVal } = splitLead(circleSlide.title);
    const animFollowers = isAnimated
      ? animateNumericText(followersVal, enter(0.18, 0.55))
      : followersVal;
    const followingVal = circleSlide.stats?.[0]?.value ?? "0";
    const animFollowing = isAnimated
      ? animateNumericText(followingVal, enter(0.24, 0.6))
      : followingVal;

    const statY = Math.round(netCy + height * (isPortrait ? 0.24 : 0.275));
    const heroSz = Math.round(s * (isPortrait ? 0.12 : 0.11));

    ctx.save();
    ctx.globalAlpha = enter(0.16, 0.36);
    ctx.textAlign = "left";
    ctx.fillStyle = WHITE;
    ctx.font = `800 ${heroSz}px ${SANS}`;
    ctx.fillText(animFollowers, marginX, statY);
    ctx.fillStyle = MUTED;
    ctx.font = `500 ${Math.round(s * 0.038)}px ${SANS}`;
    ctx.fillText("Followers", marginX, statY + s * 0.056);

    const col2X = marginX + contentW * 0.55;
    ctx.fillStyle = WHITE;
    ctx.font = `800 ${Math.round(heroSz * 0.88)}px ${SANS}`;
    ctx.fillText(animFollowing, col2X, statY);
    ctx.fillStyle = MUTED;
    ctx.font = `500 ${Math.round(s * 0.038)}px ${SANS}`;
    ctx.fillText("Following", col2X, statY + s * 0.056);

    ctx.fillStyle = LINE;
    ctx.fillRect(marginX, statY + height * 0.09, contentW, 1);
    ctx.restore();

    // Supporting relationship metrics: Mutuals, Non-Mutuals, Fans
    const rest = circleSlide.stats?.slice(1, 4) ?? [];
    const rowY = Math.round(statY + height * 0.19);
    const colGap = Math.round(contentW * 0.045);
    const colW = (contentW - colGap * Math.max(0, rest.length - 1)) / Math.max(1, rest.length);
    const numSz = Math.round(ts * 0.072);
    const lblIdealSz = Math.round(ts * 0.032);
    const lblGap = Math.round(ts * 0.052);
    rest.forEach((c, idx) => {
      const cx = marginX + idx * (colW + colGap);
      const fittedNum = fitSize(
        ctx,
        c.value,
        colW - 10,
        numSz,
        Math.round(numSz * 0.65),
        (sz) => `700 ${sz}px ${SANS}`
      );
      const lblText = c.label.toUpperCase();
      const fittedLbl = fitSize(
        ctx,
        lblText,
        colW - 10,
        lblIdealSz,
        Math.round(lblIdealSz * 0.72),
        (sz) => `600 ${sz}px ${SANS}`
      );
      ctx.save();
      ctx.globalAlpha = enter(0.3 + idx * 0.08, 0.52 + idx * 0.08);
      ctx.textAlign = "left";
      ctx.fillStyle = WHITE;
      ctx.font = `700 ${fittedNum}px ${SANS}`;
      ctx.fillText(c.value, cx, rowY);
      ctx.fillStyle = MUTED;
      ctx.font = `600 ${fittedLbl}px ${SANS}`;
      ctx.fillText(lblText, cx, rowY + lblGap);
      ctx.restore();
    });
  }

  // =========================================================================
  // SCENE 2 (6–11s): LIKES & SAVES — Heart fills red -> Likes; Bookmarks stack -> Saves
  // =========================================================================
  else if (sceneIndex === 2) {
    const engSlide = slides[2] ?? slides[0];
    const hY = drawChapterHeader(
      ctx,
      "02 · Engagement",
      "Likes & Saves",
      marginX,
      height,
      s,
      enter(0, 0.18)
    );

    const { lead: likesNum } = splitLead(engSlide.title);
    const { lead: savedNum } = splitLead(engSlide.stat);
    const animLikes = isAnimated
      ? animateNumericText(likesNum, enter(0.18, 0.55))
      : likesNum;
    const animSaved = isAnimated
      ? animateNumericText(savedNum, enter(0.32, 0.68))
      : savedNum;

    const heartFilled = p >= 0.16;
    const heartPulse =
      p >= 0.16 && p < 0.32 ? 1 + Math.sin(((p - 0.16) / 0.16) * Math.PI) * 0.22 : 1;

    if (isPortrait) {
      // Likes row
      const y1 = Math.round(hY + height * 0.18);
      drawHeartIcon(
        ctx,
        marginX + s * 0.065,
        y1 - s * 0.04,
        s * 0.11 * heartPulse,
        heartFilled,
        heartFilled ? IG_RED : WHITE
      );
      if (p >= 0.1 && p <= 0.35) {
        drawTapRipple(ctx, marginX + s * 0.065, y1 - s * 0.04, s * 0.14, (p - 0.1) / 0.25);
      }

      ctx.save();
      ctx.globalAlpha = enter(0.12, 0.32);
      ctx.textAlign = "left";
      ctx.fillStyle = WHITE;
      ctx.font = `800 ${Math.round(s * 0.125)}px ${SANS}`;
      ctx.fillText(animLikes, marginX + s * 0.18, y1);
      ctx.fillStyle = MUTED;
      ctx.font = `500 ${Math.round(s * 0.038)}px ${SANS}`;
      ctx.fillText("Posts liked", marginX + s * 0.18, y1 + s * 0.056);
      ctx.restore();

      // Divider
      ctx.fillStyle = LINE;
      ctx.fillRect(marginX, y1 + height * 0.085, contentW, 1);

      // Saves row (stacked bookmark icons)
      const y2 = Math.round(y1 + height * 0.21);
      const bmReveal = enter(0.28, 0.5);
      drawBookmarkIcon(ctx, marginX + s * 0.052, y2 - s * 0.048, s * 0.085, false, SUBTLE, bmReveal * 0.45);
      drawBookmarkIcon(ctx, marginX + s * 0.068, y2 - s * 0.036, s * 0.095, true, WHITE, bmReveal);

      ctx.save();
      ctx.globalAlpha = bmReveal;
      ctx.textAlign = "left";
      ctx.fillStyle = WHITE;
      ctx.font = `800 ${Math.round(s * 0.115)}px ${SANS}`;
      ctx.fillText(animSaved, marginX + s * 0.18, y2);
      ctx.fillStyle = MUTED;
      ctx.font = `500 ${Math.round(s * 0.038)}px ${SANS}`;
      ctx.fillText("Posts saved", marginX + s * 0.18, y2 + s * 0.056);
      ctx.restore();
    } else {
      // Landscape 2-column hero
      const rowY = Math.round(height * 0.46);
      drawHeartIcon(
        ctx,
        marginX + s * 0.05,
        rowY - s * 0.14,
        s * 0.09 * heartPulse,
        heartFilled,
        heartFilled ? IG_RED : WHITE
      );
      ctx.save();
      ctx.globalAlpha = enter(0.12, 0.34);
      ctx.textAlign = "left";
      ctx.fillStyle = WHITE;
      ctx.font = `800 ${Math.round(s * 0.095)}px ${SANS}`;
      ctx.fillText(animLikes, marginX, rowY);
      ctx.fillStyle = MUTED;
      ctx.font = `500 ${Math.round(s * 0.038)}px ${SANS}`;
      ctx.fillText("Posts liked", marginX, rowY + s * 0.056);

      const c2x = marginX + contentW * 0.52;
      drawBookmarkIcon(ctx, c2x + s * 0.04, rowY - s * 0.14, s * 0.085, true, WHITE);
      ctx.fillStyle = WHITE;
      ctx.font = `800 ${Math.round(s * 0.095)}px ${SANS}`;
      ctx.fillText(animSaved, c2x, rowY);
      ctx.fillStyle = MUTED;
      ctx.font = `500 ${Math.round(s * 0.038)}px ${SANS}`;
      ctx.fillText("Posts saved", c2x, rowY + s * 0.056);
      ctx.restore();
    }

    // Supporting breakdown (Comments & Stories only — no duplication)
    const extraStats = engSlide.stats?.slice(2, 4) ?? [];
    if (extraStats.length) {
      const botY = Math.round(height * 0.77);
      ctx.fillStyle = LINE;
      ctx.fillRect(marginX, botY - height * 0.065, contentW, 1);

      extraStats.forEach((c, idx) => {
        const cx = marginX + idx * (contentW * 0.5);
        ctx.save();
        ctx.globalAlpha = enter(0.45 + idx * 0.1, 0.68 + idx * 0.1);
        ctx.textAlign = "left";
        ctx.fillStyle = WHITE;
        ctx.font = `700 ${Math.round(ts * 0.07)}px ${SANS}`;
        ctx.fillText(c.value, cx, botY);
        ctx.fillStyle = MUTED;
        ctx.font = `600 ${Math.round(ts * 0.031)}px ${SANS}`;
        ctx.fillText(c.label.toUpperCase(), cx, botY + Math.round(ts * 0.05));
        ctx.restore();
      });
    }
  }

  // =========================================================================
  // SCENE 3 (11–15s): TOP CREATORS — Dominant #1 + animated ranked rows
  // =========================================================================
  else if (sceneIndex === 3) {
    const crSlide = slides[4] ?? slides[0];
    const hY = drawChapterHeader(
      ctx,
      "03 · Creators",
      "Top Creators",
      marginX,
      height,
      s,
      enter(0, 0.18)
    );

    const cardY = Math.round(hY + height * 0.06);
    const cardH = Math.round(height * (isPortrait ? 0.165 : 0.22));
    ctx.save();
    ctx.globalAlpha = enter(0.08, 0.28);
    ctx.fillStyle = SURFACE;
    ctx.beginPath();
    ctx.roundRect(marginX, cardY, contentW, cardH, 18);
    ctx.fill();

    const avR = Math.round(cardH * 0.34);
    const avCx = marginX + avR + s * 0.04;
    const avCy = cardY + cardH * 0.5;
    const isAnonymizedCreators = Boolean(crSlide.stats?.length && !crSlide.list?.length);
    drawInitialsAvatar(
      ctx,
      avCx,
      avCy,
      avR,
      isAnonymizedCreators ? "#1" : getInitials(crSlide.title),
      "#27272a",
      true
    );

    const textX = avCx + avR + s * 0.045;
    const maxNameW = marginX + contentW - textX - s * 0.04;
    const nameSz = fitSize(
      ctx,
      crSlide.title,
      maxNameW,
      Math.round(s * 0.056),
      Math.round(s * 0.032),
      (sz) => `700 ${sz}px ${SANS}`
    );
    ctx.textAlign = "left";
    ctx.fillStyle = WHITE;
    ctx.font = `700 ${nameSz}px ${SANS}`;
    ctx.fillText(crSlide.title, textX, avCy - s * 0.014);

    ctx.fillStyle = IG_PINK;
    ctx.font = `700 ${Math.round(s * 0.044)}px ${SANS}`;
    ctx.fillText(crSlide.stat, textX, avCy + s * 0.044);
    ctx.restore();

    const listStartY = Math.round(cardY + cardH + height * (isPortrait ? 0.095 : 0.085));
    if (crSlide.list?.length && crSlide.list.length > 1) {
      const items = crSlide.list.slice(1, 5);
      const stepY = Math.round(height * (isPortrait ? 0.105 : 0.11));
      items.forEach((item, idx) => {
        const rev = enter(0.2 + idx * 0.08, 0.44 + idx * 0.08);
        const slideOffset = (1 - rev) * s * 0.08;
        const ry = listStartY + idx * stepY;
        const m = item.match(/^(\d+\.)\s*(.+?)\s*\(([^)]+)\)$/);
        const rank = m ? m[1] : `${idx + 2}.`;
        const name = m ? m[2] : item;
        const count = m ? m[3] : "";

        ctx.save();
        ctx.globalAlpha = rev;
        const rowAvR = Math.round(s * 0.032);
        drawInitialsAvatar(ctx, marginX + rowAvR + slideOffset, ry - s * 0.01, rowAvR, getInitials(name), "#1f1f23", false);

        ctx.textAlign = "left";
        ctx.fillStyle = MUTED;
        ctx.font = `600 ${Math.round(s * 0.034)}px ${SANS}`;
        ctx.fillText(rank, marginX + rowAvR * 2 + s * 0.03 + slideOffset, ry);

        ctx.fillStyle = WHITE;
        ctx.font = `600 ${Math.round(s * 0.038)}px ${SANS}`;
        ctx.fillText(name, marginX + rowAvR * 2 + s * 0.095 + slideOffset, ry);

        if (count) {
          ctx.textAlign = "right";
          ctx.fillStyle = WHITE;
          ctx.font = `700 ${Math.round(s * 0.04)}px ${SANS}`;
          ctx.fillText(count, marginX + contentW, ry);
        }

        ctx.fillStyle = LINE;
        ctx.fillRect(marginX, ry + stepY * 0.42, contentW, 1);
        ctx.restore();
      });
    } else if (crSlide.stats?.length) {
      const cells = crSlide.stats.slice(0, 4);
      const colW = contentW / 2;
      const startY = Math.round(listStartY + height * (isPortrait ? 0.065 : 0.03));
      const rowGap = Math.round(height * (isPortrait ? 0.185 : 0.185));
      const numSz = Math.round(ts * (isPortrait ? 0.076 : 0.068));
      cells.forEach((c, idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const cx = marginX + col * colW;
        const cy = startY + row * rowGap;
        ctx.save();
        ctx.globalAlpha = enter(0.22 + idx * 0.08, 0.45 + idx * 0.08);
        ctx.textAlign = "left";
        ctx.fillStyle = WHITE;
        ctx.font = `700 ${numSz}px ${SANS}`;
        ctx.fillText(c.value, cx, cy);
        ctx.fillStyle = MUTED;
        ctx.font = `600 ${Math.round(ts * 0.031)}px ${SANS}`;
        ctx.fillText(c.label.toUpperCase(), cx, cy + Math.round(ts * 0.048));
        ctx.restore();
      });
    }
  }

  // =========================================================================
  // SCENE 4 (15–20s): MESSAGES & TOP CHATS — Paper plane -> Sent/Received bubbles
  // =========================================================================
  else if (sceneIndex === 4) {
    const dmSlide = slides[3] ?? slides[0];
    const hY = drawChapterHeader(
      ctx,
      "04 · Messages",
      "In the DMs",
      marginX,
      height,
      s,
      enter(0, 0.18)
    );

    const planeT = enter(0.06, 0.3);
    drawPaperPlaneIcon(
      ctx,
      marginX + contentW - s * 0.06 + (1 - planeT) * -s * 0.15,
      hY - s * 0.02,
      s * 0.085,
      IG_PINK
    );

    const { lead: totalMsgs } = splitLead(dmSlide.title);
    const animMsgs = isAnimated
      ? animateNumericText(totalMsgs, enter(0.14, 0.5))
      : totalMsgs;
    const heroY = Math.round(hY + height * (isPortrait ? 0.16 : 0.165));

    ctx.save();
    ctx.globalAlpha = enter(0.1, 0.3);
    ctx.textAlign = "left";
    ctx.fillStyle = WHITE;
    ctx.font = `800 ${Math.round(s * 0.125)}px ${SANS}`;
    ctx.fillText(animMsgs, marginX, heroY);
    ctx.fillStyle = MUTED;
    ctx.font = `500 ${Math.round(s * 0.038)}px ${SANS}`;
    ctx.fillText("Messages", marginX, heroY + s * 0.056);
    ctx.restore();

    // Abstract Sent / Received message bubbles (stacked in portrait, side-by-side in wide/square)
    const bubbleY = Math.round(heroY + height * (isPortrait ? 0.13 : 0.125));
    const bubbleH = Math.round(s * (isPortrait ? 0.145 : 0.14));
    const bubbleW = Math.round(contentW * (isPortrait ? 0.68 : 0.47));
    const bT1 = enter(0.24, 0.5);
    const bT2 = enter(0.34, 0.6);

    const sentVal = dmSlide.stats?.[2]?.value ?? "0";
    const recvVal = dmSlide.stats?.[3]?.value ?? "0";

    // Received bubble (left)
    ctx.save();
    ctx.globalAlpha = bT1;
    const rx = marginX - (1 - bT1) * s * 0.1;
    ctx.fillStyle = SURFACE;
    ctx.beginPath();
    ctx.roundRect(rx, bubbleY, bubbleW, bubbleH, 20);
    ctx.fill();
    ctx.textAlign = "left";
    ctx.fillStyle = MUTED;
    ctx.font = `600 ${Math.round(ts * 0.028)}px ${SANS}`;
    ctx.fillText("RECEIVED", rx + s * 0.04, bubbleY + bubbleH * 0.34);
    ctx.fillStyle = WHITE;
    ctx.font = `700 ${Math.round(ts * 0.064)}px ${SANS}`;
    ctx.fillText(recvVal, rx + s * 0.04, bubbleY + bubbleH * 0.76);
    ctx.restore();

    // Sent bubble (right, Instagram pink accent)
    const sy2 = isPortrait
      ? Math.round(bubbleY + bubbleH + height * 0.03)
      : bubbleY;
    ctx.save();
    ctx.globalAlpha = bT2;
    const sx2 = marginX + contentW - bubbleW + (1 - bT2) * s * 0.1;
    ctx.fillStyle = "rgba(225, 48, 108, 0.22)";
    ctx.beginPath();
    ctx.roundRect(sx2, sy2, bubbleW, bubbleH, 20);
    ctx.fill();
    ctx.textAlign = "right";
    ctx.fillStyle = IG_PINK_SOFT;
    ctx.font = `600 ${Math.round(ts * 0.028)}px ${SANS}`;
    ctx.fillText("SENT", sx2 + bubbleW - s * 0.04, sy2 + bubbleH * 0.34);
    ctx.fillStyle = WHITE;
    ctx.font = `700 ${Math.round(ts * 0.064)}px ${SANS}`;
    ctx.fillText(sentVal, sx2 + bubbleW - s * 0.04, sy2 + bubbleH * 0.76);
    ctx.restore();

    // Bottom Conversations & Top Chat stats
    const botY = Math.round(height * 0.8);
    ctx.fillStyle = LINE;
    ctx.fillRect(marginX, botY - height * 0.06, contentW, 1);

    const convVal = dmSlide.stats?.[0]?.value ?? "0";
    ctx.save();
    ctx.globalAlpha = enter(0.45, 0.7);
    ctx.textAlign = "left";
    ctx.fillStyle = WHITE;
    ctx.font = `700 ${Math.round(ts * 0.066)}px ${SANS}`;
    ctx.fillText(convVal, marginX, botY);
    ctx.fillStyle = MUTED;
    ctx.font = `600 ${Math.round(ts * 0.031)}px ${SANS}`;
    ctx.fillText("CONVERSATIONS", marginX, botY + Math.round(ts * 0.048));

    const topChat = dmSlide.stat.replace(/^Top Chat:\s*/i, "");
    const c2x = marginX + contentW * 0.45;
    const chatSz = fitSize(
      ctx,
      topChat,
      contentW * 0.55,
      Math.round(ts * 0.06),
      Math.round(ts * 0.032),
      (sz) => `700 ${sz}px ${SANS}`
    );
    ctx.fillStyle = WHITE;
    ctx.font = `700 ${chatSz}px ${SANS}`;
    ctx.fillText(topChat, c2x, botY);
    ctx.fillStyle = MUTED;
    ctx.font = `600 ${Math.round(ts * 0.031)}px ${SANS}`;
    ctx.fillText("TOP CHAT", c2x, botY + Math.round(ts * 0.048));
    ctx.restore();
  }

  // =========================================================================
  // SCENE 5 (20–24s): TOP SEARCHES — Search bar expands, types & ranks results
  // =========================================================================
  else if (sceneIndex === 5) {
    const srSlide = slides[5] ?? slides[0];
    const hY = drawChapterHeader(
      ctx,
      "05 · Searches",
      "Top Searches",
      marginX,
      height,
      s,
      enter(0, 0.18)
    );

    const barT = enter(0.08, 0.3);
    const barY = Math.round(hY + height * 0.045);
    const barH = Math.round(s * 0.095);
    const barW = Math.round(barH + (contentW - barH) * barT);

    ctx.save();
    ctx.fillStyle = SURFACE;
    ctx.beginPath();
    ctx.roundRect(marginX, barY, barW, barH, 16);
    ctx.fill();

    // Magnifying glass vector
    const mgX = marginX + barH * 0.48;
    const mgY = barY + barH * 0.46;
    ctx.strokeStyle = MUTED;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(mgX, mgY, s * 0.018, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(mgX + s * 0.013, mgY + s * 0.013);
    ctx.lineTo(mgX + s * 0.026, mgY + s * 0.026);
    ctx.stroke();

    const query = srSlide.title.replace(/^"|"$/g, "");
    const typeT = segmentProgress(p, 0.2, 0.56);
    const typed = query.slice(0, Math.max(1, Math.round(query.length * typeT)));
    if (barT > 0.6) {
      ctx.textAlign = "left";
      ctx.fillStyle = WHITE;
      ctx.font = `500 ${Math.round(s * 0.038)}px ${SANS}`;
      ctx.fillText(typed, marginX + barH * 0.9, barY + barH * 0.62);
    }
    ctx.restore();

    const { lead: searchTotal, rest: searchTotalLabel } = splitLead(srSlide.stat);
    const animTotal = isAnimated
      ? animateNumericText(searchTotal, enter(0.25, 0.58))
      : searchTotal;
    const heroY = Math.round(barY + barH + height * 0.14);

    ctx.save();
    ctx.globalAlpha = enter(0.18, 0.36);
    ctx.textAlign = "left";
    ctx.fillStyle = WHITE;
    ctx.font = `800 ${Math.round(s * 0.11)}px ${SANS}`;
    ctx.fillText(animTotal, marginX, heroY);
    ctx.fillStyle = MUTED;
    ctx.font = `500 ${Math.round(s * 0.038)}px ${SANS}`;
    ctx.fillText(searchTotalLabel || "Total searches", marginX, heroY + s * 0.054);
    ctx.restore();

    const listY = Math.round(
      heroY + height * (srSlide.stats?.length ? (isPortrait ? 0.15 : 0.175) : 0.13)
    );
    if (srSlide.list?.length) {
      const stepY = Math.round(height * (isPortrait ? 0.088 : 0.095));
      srSlide.list.slice(0, 5).forEach((item, idx) => {
        const rev = enter(0.28 + idx * 0.07, 0.5 + idx * 0.07);
        const ry = listY + idx * stepY;
        const m = item.match(/^(\d+\.)\s*(.+?)\s*\(([^)]+)\)$/);
        const rank = m ? m[1] : `${idx + 1}.`;
        const term = m ? m[2] : item;
        const count = m ? m[3] : "";

        ctx.save();
        ctx.globalAlpha = rev;
        ctx.textAlign = "left";
        ctx.fillStyle = idx === 0 ? IG_PINK : SUBTLE;
        ctx.font = `700 ${Math.round(s * 0.034)}px ${SANS}`;
        ctx.fillText(rank, marginX, ry);

        const termSz = fitSize(
          ctx,
          term,
          contentW * 0.68,
          Math.round(s * (idx === 0 ? 0.042 : 0.036)),
          Math.round(s * 0.026),
          (sz) => `${idx === 0 ? 700 : 500} ${sz}px ${SANS}`
        );
        ctx.fillStyle = WHITE;
        ctx.font = `${idx === 0 ? 700 : 500} ${termSz}px ${SANS}`;
        ctx.fillText(term, marginX + s * 0.075, ry);

        if (count) {
          ctx.textAlign = "right";
          ctx.fillStyle = MUTED;
          ctx.font = `600 ${Math.round(s * 0.034)}px ${SANS}`;
          ctx.fillText(count, marginX + contentW, ry);
        }
        ctx.fillStyle = LINE;
        ctx.fillRect(marginX, ry + stepY * 0.42, contentW, 1);
        ctx.restore();
      });
    } else if (srSlide.stats?.length) {
      const cells = srSlide.stats.slice(0, 4);
      const colW = contentW / 2;
      const rowGap = Math.round(height * (isPortrait ? 0.165 : 0.175));
      const numSz = Math.round(ts * (isPortrait ? 0.072 : 0.066));
      ctx.fillStyle = LINE;
      ctx.fillRect(marginX, listY - height * 0.065, contentW, 1);
      cells.forEach((c, idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const cx = marginX + col * colW;
        const cy = listY + row * rowGap;
        ctx.save();
        ctx.globalAlpha = enter(0.28 + idx * 0.08, 0.5 + idx * 0.08);
        ctx.textAlign = "left";
        ctx.fillStyle = WHITE;
        ctx.font = `700 ${numSz}px ${SANS}`;
        ctx.fillText(c.value, cx, cy);
        ctx.fillStyle = MUTED;
        ctx.font = `600 ${Math.round(ts * 0.031)}px ${SANS}`;
        ctx.fillText(c.label.toUpperCase(), cx, cy + Math.round(ts * 0.048));
        ctx.restore();
      });
    }
  }

  // =========================================================================
  // SCENE 6 (24–26s): OPEN YOUR STORY — Minimal home header + tap story ring
  // =========================================================================
  else if (sceneIndex === 6) {
    const tapT = p >= 0.35 && p <= 0.68 ? (p - 0.35) / 0.33 : 0;
    const expandT = p >= 0.68 ? easeOutCubic((p - 0.68) / 0.32) : 0;

    ctx.save();
    ctx.textAlign = "center";
    ctx.fillStyle = WHITE;
    ctx.font = `700 ${Math.round(ts * 0.052)}px ${SANS}`;
    ctx.fillText("Your story is ready", width * 0.5, height * 0.34);

    const avR = Math.round(s * 0.12);
    const avY = height * 0.52;
    drawPersonAvatar(ctx, width * 0.5, avY, avR, "#18181b", true);

    ctx.fillStyle = MUTED;
    ctx.font = `500 ${Math.round(ts * 0.036)}px ${SANS}`;
    ctx.fillText(userHandle, width * 0.5, avY + avR + Math.round(ts * 0.065));

    if (tapT > 0) {
      drawTapRipple(ctx, width * 0.5, avY, avR * 1.4, tapT);
    }

    if (expandT > 0) {
      const er = avR + expandT * Math.hypot(width, height);
      ctx.fillStyle = BG;
      ctx.beginPath();
      ctx.arc(width * 0.5, avY, er, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // =========================================================================
  // SCENE 7 (26–31s): IG CHARACTER — Typography-driven personality story
  // =========================================================================
  else if (sceneIndex === 7) {
    const charSlide = slides[6] ?? slides[0];
    // Story progress bar (2 segments)
    const barY = Math.round(height * 0.055);
    const barW = (contentW - 8) / 2;
    for (let b = 0; b < 2; b++) {
      const bx = marginX + b * (barW + 8);
      ctx.fillStyle = "rgba(255,255,255,0.22)";
      ctx.beginPath();
      ctx.roundRect(bx, barY, barW, 4, 2);
      ctx.fill();
      if (b === 0) {
        ctx.fillStyle = WHITE;
        ctx.beginPath();
        ctx.roundRect(bx, barY, barW * p, 4, 2);
        ctx.fill();
      }
    }

    // Profile metadata bar
    const hY = barY + Math.round(ts * 0.055);
    ctx.textAlign = "left";
    ctx.fillStyle = WHITE;
    ctx.font = `600 ${Math.round(ts * 0.036)}px ${SANS}`;
    ctx.fillText(userHandle, marginX, hY);
    ctx.fillStyle = SUBTLE;
    ctx.font = `600 ${Math.round(ts * 0.028)}px ${SANS}`;
    ctx.fillText("YOUR IG CHARACTER", marginX, Math.round(height * 0.175));

    // Animated geometric personality emblem
    const symY = Math.round(height * (isPortrait ? 0.28 : 0.29));
    const symR = Math.round(s * 0.075);
    const rot = p * Math.PI * 0.35;
    ctx.save();
    ctx.translate(marginX + symR, symY);
    ctx.rotate(rot);
    drawStoryRing(ctx, 0, 0, symR, 3);
    ctx.strokeStyle = WHITE;
    ctx.lineWidth = 2;
    ctx.strokeRect(-symR * 0.55, -symR * 0.55, symR * 1.1, symR * 1.1);
    ctx.restore();

    // Actual Personality Title as Hero
    const titleY = Math.round(symY + symR + height * (isPortrait ? 0.08 : 0.06));
    const pSz = Math.round(s * (isPortrait ? 0.095 : 0.085));
    ctx.save();
    ctx.globalAlpha = enter(0.06, 0.26);
    ctx.fillStyle = WHITE;
    ctx.font = `800 ${pSz}px ${SANS}`;
    const pLines = wrapText(ctx, charSlide.title, contentW);
    pLines.slice(0, 3).forEach((ln, i) => {
      ctx.fillText(ln, marginX, titleY + i * pSz * 1.12);
    });

    const afterTitleY = titleY + Math.min(3, pLines.length) * pSz * 1.12;
    const descSz = Math.round(ts * 0.041);
    ctx.fillStyle = MUTED;
    ctx.font = `400 ${descSz}px ${SANS}`;
    const dLines = wrapText(ctx, charSlide.subtitle, contentW);
    dLines.slice(0, 4).forEach((ln, i) => {
      ctx.fillText(ln, marginX, afterTitleY + height * 0.03 + i * descSz * 1.45);
    });

    const afterDescY = afterTitleY + height * 0.03 + Math.min(4, dLines.length) * descSz * 1.45;
    const traitsY = Math.round(Math.max(height * (isPortrait ? 0.78 : 0.83), afterDescY + height * 0.11));
    ctx.fillStyle = LINE;
    ctx.fillRect(marginX, traitsY - height * 0.06, contentW, 1);
    if (charSlide.stats?.length) {
      charSlide.stats.slice(0, 2).forEach((c, idx) => {
        const cx = marginX + idx * (contentW * 0.5);
        ctx.fillStyle = WHITE;
        ctx.font = `700 ${Math.round(ts * 0.064)}px ${SANS}`;
        ctx.fillText(c.value, cx, traitsY);
        ctx.fillStyle = MUTED;
        ctx.font = `600 ${Math.round(ts * 0.03)}px ${SANS}`;
        ctx.fillText(c.label.toUpperCase(), cx, traitsY + Math.round(ts * 0.048));
      });
    }
    ctx.restore();
  }

  // =========================================================================
  // SCENE 8 (31–38s): FINAL SUMMARY — Complete shareable story recap
  // =========================================================================
  else {
    const sumSlide = slides[8] ?? slides[7] ?? slides[0];
    const barY = Math.round(height * 0.055);
    const barW = (contentW - 8) / 2;
    for (let b = 0; b < 2; b++) {
      const bx = marginX + b * (barW + 8);
      ctx.fillStyle = "rgba(255,255,255,0.22)";
      ctx.beginPath();
      ctx.roundRect(bx, barY, barW, 4, 2);
      ctx.fill();
      ctx.fillStyle = WHITE;
      ctx.beginPath();
      ctx.roundRect(bx, barY, b === 0 ? barW : barW * p, 4, 2);
      ctx.fill();
    }

    ctx.save();
    ctx.globalAlpha = enter(0.04, 0.22);
    ctx.textAlign = "left";
    ctx.fillStyle = WHITE;
    ctx.font = `800 ${Math.round(s * 0.088)}px ${SANS}`;
    ctx.fillText("That's a Wrap.", marginX, Math.round(height * 0.165));

    ctx.fillStyle = IG_PINK;
    ctx.font = `700 ${Math.round(ts * 0.042)}px ${SANS}`;
    ctx.fillText(sumSlide.stat, marginX, Math.round(height * 0.23));

    ctx.fillStyle = MUTED;
    ctx.font = `500 ${Math.round(ts * 0.032)}px ${SANS}`;
    ctx.fillText(`${userHandle}  ·  ${sumSlide.subtitle}`, marginX, Math.round(height * 0.28));

    ctx.fillStyle = LINE;
    ctx.fillRect(marginX, Math.round(height * 0.33), contentW, 1);
    ctx.restore();

    if (sumSlide.stats?.length) {
      const cells = sumSlide.stats.slice(0, 6);
      const cols = isPortrait ? 2 : 3;
      const colW = contentW / cols;
      const startY = Math.round(height * 0.45);
      const rowGap = Math.round(height * (isPortrait ? 0.145 : 0.22));

      cells.forEach((c, idx) => {
        const col = idx % cols;
        const row = Math.floor(idx / cols);
        const cx = marginX + col * colW;
        const cy = startY + row * rowGap;
        const rev = enter(0.12 + idx * 0.06, 0.38 + idx * 0.06);
        const valText = isAnimated ? animateNumericText(c.value, rev) : c.value;

        ctx.save();
        ctx.globalAlpha = rev;
        ctx.textAlign = "left";
        ctx.fillStyle = WHITE;
        ctx.font = `800 ${Math.round(ts * (isPortrait ? 0.072 : 0.082))}px ${SANS}`;
        ctx.fillText(valText, cx, cy);
        ctx.fillStyle = MUTED;
        ctx.font = `600 ${Math.round(ts * 0.03)}px ${SANS}`;
        ctx.fillText(c.label.toUpperCase(), cx, cy + Math.round(ts * 0.048));
        ctx.restore();
      });
    }

    ctx.save();
    ctx.globalAlpha = enter(0.4, 0.7);
    ctx.textAlign = "center";
    ctx.fillStyle = IG_BLUE;
    ctx.font = `600 ${Math.round(ts * 0.034)}px ${SANS}`;
    ctx.fillText("Your year. Your story.", width * 0.5, Math.round(height * 0.9));
    ctx.restore();
  }

  // Persistent subtle bottom-center branding
  ctx.save();
  ctx.globalAlpha = 0.85;
  const wmSize = Math.round(Math.max(15, s * 0.016));
  const wmY = height - Math.round(height * 0.032);
  ctx.font = `500 ${wmSize}px ${SANS}`;
  const byW = ctx.measureText("by ").width;
  ctx.font = `italic 700 ${wmSize}px ${SANS}`;
  const brandW = ctx.measureText("InstaWrapped").width;
  const totalWmW = byW + brandW;
  const wmStartX = width * 0.5 - totalWmW * 0.5;

  ctx.textAlign = "left";
  ctx.fillStyle = MUTED;
  ctx.font = `500 ${wmSize}px ${SANS}`;
  ctx.fillText("by ", wmStartX, wmY);

  const brandX = wmStartX + byW;
  const wmGrad = ctx.createLinearGradient(brandX, 0, brandX + brandW, 0);
  wmGrad.addColorStop(0, "#ffffff");
  wmGrad.addColorStop(0.35, "#ffffff");
  wmGrad.addColorStop(0.58, "#f5d0b5");
  wmGrad.addColorStop(0.8, "#ee5d7c");
  wmGrad.addColorStop(1, "#ec38bc");
  ctx.fillStyle = wmGrad;
  ctx.font = `italic 700 ${wmSize}px ${SANS}`;
  ctx.fillText("InstaWrapped", brandX, wmY);
  ctx.restore();
}
