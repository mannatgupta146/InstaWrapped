import type { WrappedSlide } from "../mediaExport";
import { formatCompactCount } from "@/lib/formatters";
import { drawAbyssOceanBackdrop } from "./oceanRenderer";
import {
  ABYSS_CHAPTERS,
  easeOutCubic,
  getAbyssTransition,
  segmentProgress,
} from "./timeline";

const FALLBACK_SERIF = '"Cormorant Garamond", Georgia, "Times New Roman", serif';
const FALLBACK_SANS =
  '"Quicksand", "Nunito", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';

let cachedFonts: { serif: string; sans: string } | null = null;

function getAbyssFonts(): { serif: string; sans: string } {
  if (cachedFonts) return cachedFonts;
  if (typeof window === "undefined" || typeof document === "undefined") {
    return { serif: FALLBACK_SERIF, sans: FALLBACK_SANS };
  }
  const bodyStyle = getComputedStyle(document.body);
  const rawSerif = bodyStyle.getPropertyValue("--font-abyss-serif").trim();
  const rawSans = bodyStyle.getPropertyValue("--font-abyss-sans").trim();
  cachedFonts = {
    serif: rawSerif ? `${rawSerif}, ${FALLBACK_SERIF}` : FALLBACK_SERIF,
    sans: rawSans ? `${rawSans}, ${FALLBACK_SANS}` : FALLBACK_SANS,
  };
  return cachedFonts;
}

const WHITE = "#f2fbff";
const MUTED = "rgba(188, 226, 240, 0.86)";
const SUBTLE = "rgba(148, 198, 218, 0.72)";
const ACCENT = "#80e5ff";
const WAVE_LINE = "rgba(128, 229, 255, 0.34)";

function splitLead(text: string): { lead: string; rest: string } {
  const m = text.match(/^([\d,.]+[KMB]?)\s+(.+)$/i);
  if (!m) return { lead: text, rest: "" };
  return { lead: m[1], rest: m[2] };
}

function formatAbyssStat(raw: string): string {
  const m = raw.trim().match(/^([\d,]+(?:\.\d+)?)(.*)$/);
  if (!m) return raw;
  const suffix = m[2] ?? "";
  // Skip if already compact (e.g. "10.2K", "1.5M") or multiplier ("3x")
  if (/^\s*[KMBx%]/i.test(suffix)) return raw;
  const num = parseFloat(m[1].replace(/,/g, ""));
  if (!Number.isFinite(num) || num < 10_000) return raw;
  if (num >= 1_000_000_000) {
    return `${(num / 1_000_000_000).toFixed(1).replace(/\.0$/, "")}B${suffix}`;
  }
  return `${formatCompactCount(Math.round(num))}${suffix}`;
}

function animateNumericText(raw: string, progress: number): string {
  const formatted = formatAbyssStat(raw);
  const p = Math.max(0, Math.min(1, progress));
  const m = formatted.match(/^([\d,]+(?:\.\d+)?)(.*)$/);
  if (!m) return formatted;
  const numStr = m[1].replace(/,/g, "");
  const suffix = m[2] ?? "";
  const target = parseFloat(numStr);
  if (!Number.isFinite(target)) return formatted;
  const cur = target * easeOutCubic(p);
  if (m[1].includes(".")) {
    const decimals = m[1].split(".")[1]?.length ?? 1;
    return `${cur.toFixed(decimals)}${suffix}`;
  }
  return `${Math.round(cur).toLocaleString("en-US")}${suffix}`;
}

function fitSize(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  ideal: number,
  min: number,
  fontFn: (sz: number) => string
): number {
  let sz = ideal;
  while (sz > min) {
    ctx.font = fontFn(sz);
    if (ctx.measureText(text).width <= maxWidth) break;
    sz = Math.floor(sz - 2);
  }
  return Math.max(min, sz);
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function applyAquaGlow(ctx: CanvasRenderingContext2D, blur = 14): void {
  ctx.shadowColor = "rgba(100, 220, 255, 0.28)";
  ctx.shadowBlur = blur;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 2;
}

function drawWaterDropletStat(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  value: string,
  label: string,
  valSz: number,
  idealLblSz: number,
  minLblSz: number,
  fonts: { serif: string; sans: string }
): void {
  const bGrad = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.1, cx, cy, r);
  bGrad.addColorStop(0, "rgba(180, 240, 255, 0.04)");
  bGrad.addColorStop(0.75, "rgba(128, 229, 255, 0.09)");
  bGrad.addColorStop(1, "rgba(128, 229, 255, 0.22)");
  ctx.fillStyle = bGrad;
  ctx.strokeStyle = "rgba(160, 236, 255, 0.38)";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Subtle top-left specular droplet highlight
  ctx.strokeStyle = "rgba(255, 255, 255, 0.36)";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.86, Math.PI * 1.12, Math.PI * 1.48);
  ctx.stroke();

  ctx.textAlign = "center";
  const fitValSz = fitSize(
    ctx,
    value,
    r * 1.72,
    valSz,
    Math.round(valSz * 0.68),
    (sz) => `700 ${sz}px ${fonts.sans}`
  );
  applyAquaGlow(ctx, 11);
  ctx.fillStyle = WHITE;
  ctx.font = `700 ${fitValSz}px ${fonts.sans}`;
  ctx.fillText(value, cx, cy + fitValSz * 0.12);
  ctx.shadowBlur = 0;

  const lblText = label.toUpperCase();
  const lblSz = fitSize(
    ctx,
    lblText,
    r * 1.68,
    idealLblSz,
    minLblSz,
    (sz) => `600 ${sz}px ${fonts.sans}`
  );
  ctx.fillStyle = MUTED;
  ctx.font = `600 ${lblSz}px ${fonts.sans}`;
  ctx.fillText(lblText, cx, cy + fitValSz * 0.12 + lblSz * 1.65);
}

function drawWaveLine(
  ctx: CanvasRenderingContext2D,
  x1: number,
  x2: number,
  y: number,
  phase: number,
  amp = 3.2
): void {
  const steps = 28;
  ctx.save();
  ctx.strokeStyle = WAVE_LINE;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const px = x1 + (x2 - x1) * t;
    const py = y + Math.sin(t * Math.PI * 4 + phase) * amp;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.restore();
}

function drawChapterHeader(
  ctx: CanvasRenderingContext2D,
  eyebrow: string,
  title: string,
  x: number,
  height: number,
  s: number,
  alpha: number,
  align: CanvasTextAlign = "left",
  fonts = getAbyssFonts()
): number {
  const ebY = Math.round(height * 0.088);
  const ebSz = Math.round(Math.max(14, s * 0.024));
  const titleSz = Math.round(s * 0.082);
  const titleY = Math.round(ebY + ebSz * 1.15 + titleSz * 0.88);

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.textAlign = align;
  ctx.fillStyle = ACCENT;
  ctx.font = `600 ${ebSz}px ${fonts.sans}`;
  ctx.fillText(eyebrow.toUpperCase(), x, ebY);

  applyAquaGlow(ctx, 16);
  ctx.fillStyle = WHITE;
  ctx.font = `italic 600 ${titleSz}px ${fonts.serif}`;
  ctx.fillText(title, x, titleY);
  ctx.restore();

  return titleY;
}

export function drawAbyssScene(
  ctx: CanvasRenderingContext2D,
  slides: WrappedSlide[],
  sceneIndex: number,
  width: number,
  height: number,
  p: number,
  isAnimated: boolean
): void {
  const ch = ABYSS_CHAPTERS[sceneIndex] ?? ABYSS_CHAPTERS[0];
  const timeMs = isAnimated
    ? ch.startMs + p * (ch.endMs - ch.startMs)
    : ch.startMs + (ch.endMs - ch.startMs) * 0.58;
  const tSec = timeMs / 1000;
  const depthM =
    ch.depthStartM +
    (ch.depthEndM - ch.depthStartM) * (isAnimated ? p : 0.58);

  // 1. Continuous Real-Footage Ocean Backdrop
  drawAbyssOceanBackdrop(ctx, width, height, sceneIndex, p, depthM, timeMs, isAnimated);

  const fonts = getAbyssFonts();
  const isPortrait = height > width;
  const isTall = height / Math.max(1, width) > 1.5;
  const s = Math.min(width, height);
  // Portrait-calibrated typography scale so Story 9:16 & Reel 4:5 stay readable
  const ty = isTall
    ? Math.round(height * 0.74)
    : isPortrait
      ? Math.round(height * 0.9)
      : s;
  const marginX = Math.round(width * 0.07);
  const contentW = isPortrait ? width - marginX * 2 : Math.round(width * 0.48);
  const bob = (phase: number, amp = 3) =>
    isAnimated ? Math.sin(tSec * 1.4 + phase) * amp : 0;

  const trans = getAbyssTransition(sceneIndex, p, isAnimated);
  const enter = (a: number, b: number) =>
    isAnimated
      ? Math.min(trans.outOpacity, easeOutCubic(segmentProgress(p, a, b)))
      : 1;

  // =========================================================================
  // SCENE 0 (0–3s): OPENING — Centered Floating Surface Title + Wave Horizon
  // =========================================================================
  if (sceneIndex === 0) {
    const introSlide = slides[0];
    const cx = width * 0.5;
    const yearMatch = introSlide?.eyebrow.match(/\b(20\d{2})\b/);
    const yearLabel = yearMatch ? yearMatch[1] : `${new Date().getFullYear()}`;
    const titleY = Math.round(height * 0.47 + bob(0, 4));
    const titleSz = Math.round(
      Math.min(width * 0.145, ty * (isPortrait ? 0.12 : 0.14))
    );

    ctx.save();
    ctx.textAlign = "center";
    ctx.globalAlpha = trans.combinedOpacity;

    ctx.fillStyle = ACCENT;
    ctx.font = `italic 600 ${Math.round(ty * 0.036)}px ${fonts.serif}`;
    ctx.fillText("Beneath the Surface", cx, titleY - titleSz * 0.85);

    applyAquaGlow(ctx, 20);
    ctx.fillStyle = WHITE;
    ctx.font = `italic 700 ${titleSz}px ${fonts.serif}`;
    ctx.fillText("InstaWrapped", cx, titleY);

    ctx.shadowBlur = 0;
    const waveHalf = Math.round(s * 0.18);
    drawWaveLine(ctx, cx - waveHalf, cx + waveHalf, titleY + ty * 0.036, tSec * 1.8, 3);

    ctx.fillStyle = MUTED;
    ctx.font = `600 ${Math.round(ty * 0.033)}px ${fonts.sans}`;
    ctx.fillText(
      `${introSlide?.title ?? "@user"}  ·  ${yearLabel}`,
      cx,
      titleY + Math.round(ty * 0.086)
    );
    ctx.restore();
  }

  // =========================================================================
  // SCENE 1 (3–7s): YOUR CIRCLE — Lower-Left Hero + Floating Tide Bubbles
  // =========================================================================
  else if (sceneIndex === 1) {
    const circleSlide = slides[1] ?? slides[0];
    const hY = drawChapterHeader(
      ctx,
      "01 · Connections",
      "Your Circle",
      marginX,
      height,
      ty,
      enter(0.06, 0.22),
      "left",
      fonts
    );

    const { lead: rawFollowers } = splitLead(circleSlide.title);
    const animFollowers = isAnimated
      ? animateNumericText(rawFollowers, enter(0.12, 0.42))
      : formatAbyssStat(rawFollowers);
    const followingVal = circleSlide.stats?.[0]?.value ?? "0";
    const animFollowing = isAnimated
      ? animateNumericText(followingVal, enter(0.16, 0.46))
      : formatAbyssStat(followingVal);

    const heroY1 = Math.round(
      hY + height * (isTall ? 0.15 : isPortrait ? 0.12 : 0.15) + bob(0.4, 3)
    );
    const heroY2 = Math.round(
      heroY1 + height * (isTall ? 0.16 : isPortrait ? 0.15 : 0.18)
    );
    const numSz = Math.round(Math.min(width * 0.13, ty * 0.112));

    ctx.save();
    ctx.globalAlpha = enter(0.1, 0.28);
    ctx.textAlign = "left";
    applyAquaGlow(ctx, 14);
    ctx.fillStyle = WHITE;
    ctx.font = `700 ${numSz}px ${fonts.sans}`;
    ctx.fillText(animFollowers, marginX, heroY1);
    ctx.shadowBlur = 0;
    ctx.fillStyle = MUTED;
    ctx.font = `600 ${Math.round(ty * 0.03)}px ${fonts.sans}`;
    ctx.fillText("Followers", marginX, heroY1 + ty * 0.044);

    applyAquaGlow(ctx, 14);
    ctx.fillStyle = WHITE;
    ctx.font = `700 ${Math.round(numSz * 0.92)}px ${fonts.sans}`;
    ctx.fillText(animFollowing, marginX, heroY2);
    ctx.shadowBlur = 0;
    ctx.fillStyle = MUTED;
    ctx.font = `600 ${Math.round(ty * 0.03)}px ${fonts.sans}`;
    ctx.fillText("Following", marginX, heroY2 + ty * 0.044);
    ctx.restore();

    // Floating translucent water-droplet callouts for Mutuals / Non-Mutuals / Fans
    const subStats = circleSlide.stats?.slice(1, 4) ?? [];
    if (subStats.length) {
      const isSquare = Math.abs(width - height) < 40;
      const bubbleY = Math.round(
        heroY2 + height * (isTall ? 0.18 : isPortrait ? 0.2 : 0.22)
      );
      const gap = Math.round(s * 0.032);
      const bubbleAreaW = isPortrait
        ? contentW
        : isSquare
          ? Math.round(width * 0.72)
          : contentW;
      const maxAvail = (bubbleAreaW - gap * Math.max(0, subStats.length - 1)) / subStats.length;
      const bubbleR = Math.min(
        Math.round(s * (isTall ? 0.13 : isPortrait ? 0.122 : isSquare ? 0.112 : 0.095)),
        Math.floor(maxAvail * 0.49)
      );

      subStats.forEach((st, idx) => {
        const bx = marginX + bubbleR + idx * (bubbleR * 2 + gap);
        const by = bubbleY + bob(idx * 1.4, 3.5);
        ctx.save();
        ctx.globalAlpha = enter(0.22 + idx * 0.06, 0.44 + idx * 0.06);
        drawWaterDropletStat(
          ctx,
          bx,
          by,
          bubbleR,
          formatAbyssStat(st.value),
          st.label,
          Math.round(ty * 0.048),
          Math.round(ty * 0.02),
          Math.round(ty * 0.015),
          fonts
        );
        ctx.restore();
      });
    }
  }

  // =========================================================================
  // SCENE 2 (7–12s): LIKES & SAVES — Right-Aligned Reef Composition
  // =========================================================================
  else if (sceneIndex === 2) {
    const engSlide = slides[2] ?? slides[0];
    const alignRight = !isPortrait;
    const anchorX = alignRight ? width - marginX : marginX;
    const textAlign: CanvasTextAlign = alignRight ? "right" : "left";

    const hY = drawChapterHeader(
      ctx,
      "02 · Engagement",
      "Likes & Saves",
      anchorX,
      height,
      ty,
      enter(0.06, 0.22),
      textAlign,
      fonts
    );

    const { lead: rawLikes } = splitLead(engSlide.title);
    const { lead: rawSaved } = splitLead(engSlide.stat);
    const animLikes = isAnimated
      ? animateNumericText(rawLikes, enter(0.12, 0.42))
      : formatAbyssStat(rawLikes);
    const animSaved = isAnimated
      ? animateNumericText(rawSaved, enter(0.18, 0.48))
      : formatAbyssStat(rawSaved);

    const y1 = Math.round(
      hY + height * (isTall ? 0.14 : isPortrait ? 0.13 : 0.17) + bob(0.7, 3)
    );
    const y2 = Math.round(
      y1 + height * (isTall ? 0.18 : isPortrait ? 0.16 : 0.19)
    );

    ctx.save();
    ctx.globalAlpha = enter(0.1, 0.28);
    ctx.textAlign = textAlign;

    applyAquaGlow(ctx, 16);
    ctx.fillStyle = WHITE;
    ctx.font = `700 ${Math.round(Math.min(width * 0.13, ty * 0.115))}px ${fonts.sans}`;
    ctx.fillText(animLikes, anchorX, y1);
    ctx.shadowBlur = 0;
    ctx.fillStyle = MUTED;
    ctx.font = `600 ${Math.round(ty * 0.03)}px ${fonts.sans}`;
    ctx.fillText("Posts liked", anchorX, y1 + ty * 0.044);

    applyAquaGlow(ctx, 14);
    ctx.fillStyle = WHITE;
    ctx.font = `700 ${Math.round(Math.min(width * 0.118, ty * 0.102))}px ${fonts.sans}`;
    ctx.fillText(animSaved, anchorX, y2);
    ctx.shadowBlur = 0;
    ctx.fillStyle = MUTED;
    ctx.font = `600 ${Math.round(ty * 0.03)}px ${fonts.sans}`;
    ctx.fillText("Posts saved", anchorX, y2 + ty * 0.044);
    ctx.restore();

    const extraStats = engSlide.stats?.slice(2, 4) ?? [];
    if (extraStats.length) {
      const botY = Math.round(
        y2 + height * (isTall ? 0.23 : isPortrait ? 0.2 : 0.2)
      );
      const waveStart = alignRight ? width - marginX - contentW * 0.85 : marginX;
      const waveEnd = alignRight ? width - marginX : marginX + contentW * 0.85;

      ctx.save();
      ctx.globalAlpha = enter(0.28, 0.5);
      drawWaveLine(ctx, waveStart, waveEnd, botY - height * 0.088, tSec * 1.5, 2.8);

      ctx.textAlign = textAlign;
      extraStats.forEach((st, idx) => {
        const cx = alignRight
          ? anchorX - idx * (contentW * 0.44)
          : anchorX + idx * (contentW * 0.44);
        ctx.fillStyle = WHITE;
        ctx.font = `700 ${Math.round(ty * 0.056)}px ${fonts.sans}`;
        ctx.fillText(formatAbyssStat(st.value), cx, botY);
        ctx.fillStyle = SUBTLE;
        ctx.font = `600 ${Math.round(ty * 0.022)}px ${fonts.sans}`;
        ctx.fillText(st.label.toUpperCase(), cx, botY + ty * 0.036);
      });
      ctx.restore();
    }
  }

  // =========================================================================
  // SCENE 3 (12–17s): TOP CREATORS — Spotlight #1 + Fluid Current Wave Bars
  // =========================================================================
  else if (sceneIndex === 3) {
    const crSlide = slides[4] ?? slides[0];
    const hY = drawChapterHeader(
      ctx,
      "03 · Favorites",
      "Top Creators",
      marginX,
      height,
      ty,
      enter(0.06, 0.22),
      "left",
      fonts
    );

    const heroY = Math.round(
      hY + height * (isTall ? 0.11 : isPortrait ? 0.1 : 0.11) + bob(0.2, 2.5)
    );
    ctx.save();
    ctx.globalAlpha = enter(0.1, 0.3);
    ctx.textAlign = "left";
    ctx.fillStyle = ACCENT;
    ctx.font = `600 ${Math.round(ty * 0.024)}px ${fonts.sans}`;
    ctx.fillText(crSlide.list?.length ? "#1 CREATOR" : "TOTAL LIKES", marginX, heroY);

    const topSz = fitSize(
      ctx,
      crSlide.title,
      contentW * 0.95,
      Math.round(Math.min(width * 0.11, ty * 0.084)),
      Math.round(ty * 0.042),
      (sz) => `italic 700 ${sz}px ${fonts.serif}`
    );
    applyAquaGlow(ctx, 16);
    ctx.fillStyle = WHITE;
    ctx.font = `italic 700 ${topSz}px ${fonts.serif}`;
    ctx.fillText(crSlide.title, marginX, heroY + topSz * 1.05);
    ctx.shadowBlur = 0;

    ctx.fillStyle = MUTED;
    ctx.font = `600 ${Math.round(ty * 0.032)}px ${fonts.sans}`;
    ctx.fillText(formatAbyssStat(crSlide.stat), marginX, heroY + topSz * 1.05 + ty * 0.046);
    ctx.restore();

    const listStartY = Math.round(
      heroY + topSz * 1.05 + height * (isTall ? 0.14 : isPortrait ? 0.12 : 0.13)
    );
    if (crSlide.list?.length && crSlide.list.length > 1) {
      const items = crSlide.list.slice(1, 5);
      const parsed = items.map((item, idx) => {
        const m = item.match(/^(\d+\.)\s*(.+?)\s*\(([^)]+)\)$/);
        const countStr = m ? m[3] : "";
        const numVal = parseFloat(countStr.replace(/[^\d.]/g, "")) || (4 - idx);
        return {
          rank: m ? m[1] : `${idx + 2}.`,
          name: m ? m[2] : item,
          count: formatAbyssStat(countStr),
          numVal,
        };
      });
      const maxVal = Math.max(1, ...parsed.map((it) => it.numVal));
      const rowSz = Math.round(ty * 0.035);
      const stepY = Math.round(height * (isTall ? 0.105 : isPortrait ? 0.095 : 0.1));

      ctx.save();
      ctx.font = `600 ${rowSz}px ${fonts.sans}`;
      const maxCountW = parsed.reduce(
        (mx, it) => (it.count ? Math.max(mx, ctx.measureText(it.count).width) : mx),
        0
      );
      const uniformNameSz = parsed.reduce(
        (sz, it) =>
          Math.min(
            sz,
            fitSize(
              ctx,
              it.name,
              contentW - s * 0.07 - maxCountW - s * 0.04,
              rowSz,
              Math.round(rowSz * 0.72),
              (k) => `600 ${k}px ${fonts.sans}`
            )
          ),
        rowSz
      );
      ctx.restore();

      parsed.forEach(({ rank, name, count, numVal }, idx) => {
        const ry = listStartY + idx * stepY;
        const barFrac = Math.max(0.18, numVal / maxVal);
        const barProg = enter(0.2 + idx * 0.06, 0.45 + idx * 0.06);

        ctx.save();
        ctx.globalAlpha = barProg;
        ctx.textAlign = "left";
        ctx.fillStyle = ACCENT;
        ctx.font = `700 ${rowSz}px ${fonts.sans}`;
        ctx.fillText(rank, marginX, ry);

        ctx.fillStyle = WHITE;
        ctx.font = `600 ${uniformNameSz}px ${fonts.sans}`;
        ctx.fillText(name, marginX + s * 0.07, ry);

        if (count) {
          ctx.textAlign = "right";
          ctx.fillStyle = MUTED;
          ctx.font = `600 ${rowSz}px ${fonts.sans}`;
          ctx.fillText(count, marginX + contentW, ry);
        }

        // Flowing translucent current bar
        const barY = ry + stepY * 0.34;
        ctx.fillStyle = "rgba(128, 229, 255, 0.14)";
        ctx.beginPath();
        ctx.roundRect(marginX, barY, contentW, 4, 2);
        ctx.fill();

        const fillGrad = ctx.createLinearGradient(marginX, barY, marginX + contentW * barFrac, barY);
        fillGrad.addColorStop(0, "rgba(128, 229, 255, 0.85)");
        fillGrad.addColorStop(1, "rgba(242, 251, 255, 0.45)");
        ctx.fillStyle = fillGrad;
        ctx.beginPath();
        ctx.roundRect(marginX, barY, Math.max(12, contentW * barFrac * barProg), 4, 2);
        ctx.fill();
        ctx.restore();
      });
    } else if (crSlide.stats?.length) {
      const cells = crSlide.stats.slice(0, 4);
      const colW = contentW / 2;
      const gridY = Math.round(
        listStartY + height * (isPortrait ? 0.07 : 0.055)
      );
      const rowGap = Math.round(
        height * (isTall ? 0.155 : isPortrait ? 0.145 : 0.165)
      );
      drawWaveLine(ctx, marginX, marginX + contentW * 0.9, gridY - height * 0.088, tSec * 1.4, 2.5);
      cells.forEach((c, idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const cx = marginX + col * colW;
        const cy = gridY + row * rowGap;
        ctx.save();
        ctx.globalAlpha = enter(0.2 + idx * 0.06, 0.42 + idx * 0.06);
        ctx.textAlign = "left";
        applyAquaGlow(ctx, 10);
        ctx.fillStyle = WHITE;
        ctx.font = `700 ${Math.round(ty * 0.058)}px ${fonts.sans}`;
        ctx.fillText(formatAbyssStat(c.value), cx, cy);
        ctx.shadowBlur = 0;
        ctx.fillStyle = SUBTLE;
        ctx.font = `600 ${Math.round(ty * 0.021)}px ${fonts.sans}`;
        ctx.fillText(c.label.toUpperCase(), cx, cy + ty * 0.036);
        ctx.restore();
      });
    }
  }

  // =========================================================================
  // SCENE 4 (17–22s): IN THE DMs — Clean Left-Side 2-Tier Flow (Dolphins Clear)
  // =========================================================================
  else if (sceneIndex === 4) {
    const dmSlide = slides[3] ?? slides[0];
    const hY = drawChapterHeader(
      ctx,
      "04 · Messages",
      "In the DMs",
      marginX,
      height,
      ty,
      enter(0.06, 0.22),
      "left",
      fonts
    );

    const { lead: rawMsgs } = splitLead(dmSlide.title);
    const animMsgs = isAnimated
      ? animateNumericText(rawMsgs, enter(0.12, 0.42))
      : formatAbyssStat(rawMsgs);

    const sentVal = formatAbyssStat(dmSlide.stats?.[2]?.value ?? "0");
    const recvVal = formatAbyssStat(dmSlide.stats?.[3]?.value ?? "0");
    const convVal = formatAbyssStat(dmSlide.stats?.[0]?.value ?? "0");
    const topChat = dmSlide.stat.replace(/^Top Chat:\s*/i, "");

    const heroY = Math.round(
      hY + height * (isTall ? 0.14 : isPortrait ? 0.13 : 0.14) + bob(0.5, 3)
    );
    ctx.save();
    ctx.globalAlpha = enter(0.1, 0.28);
    ctx.textAlign = "left";
    applyAquaGlow(ctx, 16);
    ctx.fillStyle = WHITE;
    ctx.font = `700 ${Math.round(Math.min(width * 0.135, ty * 0.12))}px ${fonts.sans}`;
    ctx.fillText(animMsgs, marginX, heroY);
    ctx.shadowBlur = 0;
    ctx.fillStyle = MUTED;
    ctx.font = `600 ${Math.round(ty * 0.032)}px ${fonts.sans}`;
    ctx.fillText("Messages", marginX, heroY + ty * 0.046);
    ctx.restore();

    const row1Y = Math.round(
      heroY + height * (isTall ? 0.22 : isPortrait ? 0.2 : 0.2)
    );
    const row2Y = Math.round(
      row1Y + height * (isTall ? 0.18 : isPortrait ? 0.16 : 0.17)
    );
    const c2x = marginX + contentW * 0.5;

    ctx.save();
    ctx.globalAlpha = enter(0.22, 0.46);
    ctx.textAlign = "left";
    drawWaveLine(ctx, marginX, marginX + contentW * 0.92, row1Y - height * 0.088, tSec * 1.5, 2.6);

    applyAquaGlow(ctx, 10);
    ctx.fillStyle = WHITE;
    ctx.font = `700 ${Math.round(ty * 0.06)}px ${fonts.sans}`;
    ctx.fillText(sentVal, marginX, row1Y);
    ctx.shadowBlur = 0;
    ctx.fillStyle = SUBTLE;
    ctx.font = `600 ${Math.round(ty * 0.022)}px ${fonts.sans}`;
    ctx.fillText("SENT", marginX, row1Y + ty * 0.036);

    applyAquaGlow(ctx, 10);
    ctx.fillStyle = WHITE;
    ctx.font = `700 ${Math.round(ty * 0.06)}px ${fonts.sans}`;
    ctx.fillText(recvVal, c2x, row1Y);
    ctx.shadowBlur = 0;
    ctx.fillStyle = SUBTLE;
    ctx.font = `600 ${Math.round(ty * 0.022)}px ${fonts.sans}`;
    ctx.fillText("RECEIVED", c2x, row1Y + ty * 0.036);

    applyAquaGlow(ctx, 10);
    ctx.fillStyle = WHITE;
    ctx.font = `700 ${Math.round(ty * 0.058)}px ${fonts.sans}`;
    ctx.fillText(convVal, marginX, row2Y);
    ctx.shadowBlur = 0;
    ctx.fillStyle = SUBTLE;
    ctx.font = `600 ${Math.round(ty * 0.022)}px ${fonts.sans}`;
    ctx.fillText("CONVERSATIONS", marginX, row2Y + ty * 0.036);

    const chatSz = fitSize(
      ctx,
      topChat,
      contentW * 0.45,
      Math.round(ty * 0.048),
      Math.round(ty * 0.026),
      (sz) => `700 ${sz}px ${fonts.sans}`
    );
    applyAquaGlow(ctx, 10);
    ctx.fillStyle = ACCENT;
    ctx.font = `700 ${chatSz}px ${fonts.sans}`;
    ctx.fillText(topChat, c2x, row2Y);
    ctx.shadowBlur = 0;
    ctx.fillStyle = SUBTLE;
    ctx.font = `600 ${Math.round(ty * 0.022)}px ${fonts.sans}`;
    ctx.fillText(
      /^Top Chat:/i.test(dmSlide.stat) ? "TOP CHAT" : "ACTIVE INBOX",
      c2x,
      row2Y + ty * 0.036
    );
    ctx.restore();
  }

  // =========================================================================
  // SCENE 5 (22–27s): TOP SEARCHES — Right-Aligned Cascade + Sonar Rank Rings
  // =========================================================================
  else if (sceneIndex === 5) {
    const srSlide = slides[5] ?? slides[0];
    const alignRight = !isPortrait;
    const anchorX = alignRight ? width - marginX : marginX;
    const colLeft = alignRight ? width - marginX - contentW : marginX;
    const textAlign: CanvasTextAlign = alignRight ? "right" : "left";

    const hY = drawChapterHeader(
      ctx,
      "05 · Discovery",
      "Top Searches",
      anchorX,
      height,
      ty,
      enter(0.06, 0.22),
      textAlign,
      fonts
    );

    const { lead: rawTotal, rest: totalLbl } = splitLead(srSlide.stat);
    const animTotal = isAnimated
      ? animateNumericText(rawTotal, enter(0.12, 0.42))
      : formatAbyssStat(rawTotal);
    const heroY = Math.round(hY + height * (isPortrait ? 0.11 : 0.13) + bob(0.3, 2.5));

    ctx.save();
    ctx.globalAlpha = enter(0.1, 0.28);
    ctx.textAlign = textAlign;
    applyAquaGlow(ctx, 15);
    ctx.fillStyle = WHITE;
    ctx.font = `700 ${Math.round(Math.min(width * 0.12, ty * 0.105))}px ${fonts.sans}`;
    ctx.fillText(animTotal, anchorX, heroY);
    ctx.shadowBlur = 0;
    ctx.fillStyle = MUTED;
    ctx.font = `600 ${Math.round(ty * 0.03)}px ${fonts.sans}`;
    ctx.fillText(totalLbl || "Total Searches", anchorX, heroY + ty * 0.044);
    ctx.restore();

    const listY = Math.round(
      heroY + height * (isTall ? 0.16 : isPortrait ? 0.15 : 0.16)
    );
    if (srSlide.list?.length) {
      const stepY = Math.round(
        height * (isTall ? 0.115 : isPortrait ? 0.105 : 0.095)
      );
      srSlide.list.slice(0, 5).forEach((item, idx) => {
        const ry = listY + idx * stepY;
        const m = item.match(/^(\d+\.)\s*(.+?)\s*\(([^)]+)\)$/);
        const rank = `${idx + 1}`;
        const term = m ? m[2] : item;
        const count = m ? m[3] : "";

        ctx.save();
        ctx.globalAlpha = enter(0.18 + idx * 0.06, 0.4 + idx * 0.06);

        // Soft sonar-ripple rank ring
        const ringR = Math.round(ty * 0.02);
        const ringCx = colLeft + ringR;
        const ringCy = ry - ty * 0.01;
        ctx.strokeStyle = idx === 0 ? ACCENT : "rgba(128, 229, 255, 0.35)";
        ctx.lineWidth = idx === 0 ? 1.8 : 1.2;
        ctx.beginPath();
        ctx.arc(ringCx, ringCy, ringR, 0, Math.PI * 2);
        ctx.stroke();

        ctx.textAlign = "center";
        ctx.fillStyle = idx === 0 ? ACCENT : SUBTLE;
        ctx.font = `700 ${Math.round(ty * 0.022)}px ${fonts.sans}`;
        ctx.fillText(rank, ringCx, ry - ty * 0.002);

        const termSz = fitSize(
          ctx,
          term,
          contentW * 0.62,
          Math.round(ty * (idx === 0 ? 0.042 : 0.035)),
          Math.round(ty * 0.026),
          (sz) => `${idx === 0 ? 700 : 600} ${sz}px ${fonts.sans}`
        );
        ctx.textAlign = "left";
        ctx.fillStyle = WHITE;
        ctx.font = `${idx === 0 ? 700 : 600} ${termSz}px ${fonts.sans}`;
        ctx.fillText(term, colLeft + ty * 0.06, ry);

        if (count) {
          ctx.textAlign = "right";
          ctx.fillStyle = MUTED;
          ctx.font = `600 ${Math.round(ty * 0.03)}px ${fonts.sans}`;
          ctx.fillText(count, colLeft + contentW, ry);
        }
        ctx.restore();
      });
    } else if (srSlide.stats?.length) {
      const cells = srSlide.stats.slice(0, 4);
      const gridY = Math.round(
        listY + height * (isPortrait ? 0.07 : 0.055)
      );
      const rowGap = Math.round(
        height * (isTall ? 0.155 : isPortrait ? 0.145 : 0.165)
      );
      const waveStart = alignRight ? width - marginX - contentW * 0.85 : marginX;
      const waveEnd = alignRight ? width - marginX : marginX + contentW * 0.85;
      drawWaveLine(ctx, waveStart, waveEnd, gridY - height * 0.088, tSec * 1.4, 2.5);

      cells.forEach((c, idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const cx = alignRight
          ? anchorX - (1 - col) * (contentW * 0.48)
          : anchorX + col * (contentW * 0.5);
        const cy = gridY + row * rowGap;
        ctx.save();
        ctx.globalAlpha = enter(0.2 + idx * 0.06, 0.42 + idx * 0.06);
        ctx.textAlign = textAlign;
        applyAquaGlow(ctx, 10);
        ctx.fillStyle = WHITE;
        ctx.font = `700 ${Math.round(ty * 0.058)}px ${fonts.sans}`;
        ctx.fillText(formatAbyssStat(c.value), cx, cy);
        ctx.shadowBlur = 0;
        ctx.fillStyle = SUBTLE;
        ctx.font = `600 ${Math.round(ty * 0.021)}px ${fonts.sans}`;
        ctx.fillText(c.label.toUpperCase(), cx, cy + ty * 0.036);
        ctx.restore();
      });
    }
  }

  // =========================================================================
  // SCENE 6 (27–32s): IG CHARACTER — Flowing Cormorant Editorial Spotlight
  // =========================================================================
  else if (sceneIndex === 6) {
    const charSlide = slides[6] ?? slides[0];
    const ebY = Math.round(height * 0.088);
    ctx.save();
    ctx.globalAlpha = enter(0.06, 0.22);
    ctx.textAlign = "left";
    ctx.fillStyle = ACCENT;
    ctx.font = `600 ${Math.round(Math.max(14, ty * 0.022))}px ${fonts.sans}`;
    ctx.fillText("06 · YOUR IG CHARACTER", marginX, ebY);

    const pSz = Math.round(Math.min(width * 0.11, ty * 0.092));
    const titleY = Math.round(
      ebY + height * (isPortrait ? 0.12 : 0.1) + bob(0.4, 3)
    );
    applyAquaGlow(ctx, 18);
    ctx.fillStyle = WHITE;
    ctx.font = `italic 700 ${pSz}px ${fonts.serif}`;
    const pLines = wrapText(ctx, charSlide.title, contentW);
    pLines.slice(0, 3).forEach((ln, i) => {
      ctx.fillText(ln, marginX, titleY + i * pSz * 1.06);
    });
    ctx.shadowBlur = 0;

    const afterTitleY = titleY + Math.min(3, pLines.length) * pSz * 1.06;
    const descSz = Math.round(ty * 0.034);
    ctx.fillStyle = MUTED;
    ctx.font = `500 ${descSz}px ${fonts.sans}`;
    const dLines = wrapText(ctx, charSlide.subtitle, contentW);
    const descGap = height * (isPortrait ? 0.04 : 0.03);
    dLines.slice(0, 4).forEach((ln, i) => {
      ctx.fillText(ln, marginX, afterTitleY + descGap + i * descSz * 1.42);
    });

    const afterDescY =
      afterTitleY + descGap + Math.min(4, dLines.length) * descSz * 1.42;
    if (charSlide.stats?.length) {
      const isSquare = Math.abs(width - height) < 40;
      const traits = charSlide.stats.slice(0, 2);
      const traitsY = Math.round(
        isPortrait
          ? afterDescY + height * 0.125
          : Math.max(height * 0.65, afterDescY + height * 0.11)
      );
      const traitStep = Math.round(height * (isPortrait ? 0.125 : 0.125));
      drawWaveLine(ctx, marginX, marginX + contentW * 0.9, traitsY - height * 0.075, tSec * 1.4, 2.5);

      const targetTraitSz = Math.round(ty * (isSquare ? 0.048 : 0.056));
      const uniformTraitSz = traits.reduce((sz, c) => {
        const val = formatAbyssStat(c.value);
        return Math.min(
          sz,
          fitSize(
            ctx,
            val,
            contentW * 0.92,
            targetTraitSz,
            Math.round(ty * 0.03),
            (k) => `700 ${k}px ${fonts.sans}`
          )
        );
      }, targetTraitSz);

      traits.forEach((c, idx) => {
        const rowY = traitsY + idx * traitStep;
        const val = formatAbyssStat(c.value);
        applyAquaGlow(ctx, 10);
        ctx.fillStyle = WHITE;
        ctx.font = `700 ${uniformTraitSz}px ${fonts.sans}`;
        ctx.fillText(val, marginX, rowY);
        ctx.shadowBlur = 0;
        ctx.fillStyle = SUBTLE;
        ctx.font = `600 ${Math.round(ty * 0.023)}px ${fonts.sans}`;
        ctx.fillText(c.label.toUpperCase(), marginX, rowY + ty * 0.036);
      });
    }
    ctx.restore();
  }

  // =========================================================================
  // SCENE 7 (32–39s): FINAL SUMMARY — Buoyant Aqua Constellation
  // =========================================================================
  else {
    const sumSlide = slides[8] ?? slides[7] ?? slides[0];
    const introSlide = slides[0];
    const cx = width * 0.5;
    const gridW = isPortrait ? width - marginX * 2 : Math.round(width * 0.8);
    const gridLeft = Math.round((width - gridW) * 0.5);

    ctx.save();
    ctx.globalAlpha = enter(0.06, 0.24);
    ctx.textAlign = "center";
    applyAquaGlow(ctx, 18);
    ctx.fillStyle = WHITE;
    ctx.font = `italic 700 ${Math.round(Math.min(width * 0.12, ty * 0.09))}px ${fonts.serif}`;
    ctx.fillText("That's a Wrap", cx, Math.round(height * 0.16 + bob(0, 3)));
    ctx.shadowBlur = 0;

    ctx.fillStyle = ACCENT;
    ctx.font = `600 ${Math.round(ty * 0.03)}px ${fonts.sans}`;
    ctx.fillText(
      `${introSlide?.title ?? "@user"}  ·  ${sumSlide.stat}`,
      cx,
      Math.round(height * 0.22)
    );
    drawWaveLine(ctx, cx - s * 0.16, cx + s * 0.16, Math.round(height * 0.255), tSec * 1.6, 2.4);
    ctx.restore();

    if (sumSlide.stats?.length) {
      const cells = sumSlide.stats.slice(0, 6);
      const cols = isPortrait ? 2 : 3;
      const colW = gridW / cols;
      const startY = Math.round(height * (isPortrait ? 0.37 : 0.43));
      const rowGap = Math.round(height * (isPortrait ? 0.195 : 0.24));

      const haloR = Math.min(
        Math.round(ty * 0.095),
        Math.floor(Math.min(colW, rowGap) * 0.42)
      );

      cells.forEach((c, idx) => {
        const col = idx % cols;
        const row = Math.floor(idx / cols);
        const cellCx = gridLeft + col * colW + colW * 0.5;
        const cellCy = startY + row * rowGap + bob(idx * 0.9, 2.5);
        const val = isAnimated
          ? animateNumericText(c.value, enter(0.14 + idx * 0.04, 0.38 + idx * 0.04))
          : formatAbyssStat(c.value);

        ctx.save();
        ctx.globalAlpha = enter(0.12 + idx * 0.04, 0.32 + idx * 0.04);
        drawWaterDropletStat(
          ctx,
          cellCx,
          cellCy,
          haloR,
          val,
          c.label,
          Math.round(ty * 0.052),
          Math.round(ty * 0.021),
          Math.round(ty * 0.016),
          fonts
        );
        ctx.restore();
      });
    }
  }

  // Bottom branding
  ctx.save();
  ctx.globalAlpha = 0.7;
  ctx.textAlign = "center";
  ctx.fillStyle = MUTED;
  ctx.font = `600 ${Math.round(Math.max(12, ty * 0.019))}px ${fonts.sans}`;
  ctx.fillText("by InstaWrapped", width * 0.5, Math.round(height * 0.966));
  ctx.restore();
}
