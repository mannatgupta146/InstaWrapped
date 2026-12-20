import type { WrappedSlide } from "../mediaExport";
import {
  animateNumericText,
  easeOutCubic,
  segmentProgress,
  wrapText,
} from "./types";

const SERIF_FONT = 'Georgia, "Times New Roman", serif';
const SANS_FONT =
  '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';

const GOLD_HERO = "#f5d7b0";
const GOLD_ACCENT = "#dfa970";
const TEXT_WHITE = "#f5f5f4";
const TEXT_MUTED = "rgba(228, 228, 231, 0.72)";
const TEXT_SUBTLE = "rgba(212, 212, 216, 0.56)";

function splitLeadNumber(text: string): { lead: string; rest: string } {
  const m = text.match(/^([\d,.]+[KMB]?)\s+(.+)$/i);
  if (!m) return { lead: text, rest: "" };
  return { lead: m[1], rest: m[2] };
}

function fitFontSize(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  idealSize: number,
  minSize: number,
  fontTemplate: (sz: number) => string
): number {
  let sz = idealSize;
  while (sz > minSize) {
    ctx.font = fontTemplate(sz);
    if (ctx.measureText(text).width <= maxWidth) break;
    sz = Math.floor(sz - 2);
  }
  return Math.max(minSize, sz);
}

/**
 * Renders the Interstellar editorial typography & dynamic content layer
 * with large, legible scale proportions and distinct chapter compositions.
 */
export function drawInterstellarChapterLayout(
  ctx: CanvasRenderingContext2D,
  slide: WrappedSlide,
  chapter: number,
  width: number,
  height: number,
  baseScale: number,
  p: number,
  isAnimated: boolean
): void {
  const isPortrait = height > width;
  const marginX = Math.round(width * 0.07);
  const leftZoneW = isPortrait ? width - marginX * 2 : Math.round(width * 0.48);

  // Subtle dark left-side readability vignette (never hides celestial rim lights)
  if (!isPortrait) {
    const vig = ctx.createLinearGradient(0, 0, width * 0.62, 0);
    vig.addColorStop(0, "rgba(0, 0, 0, 0.58)");
    vig.addColorStop(0.65, "rgba(0, 0, 0, 0.22)");
    vig.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, width * 0.62, height);
  }

  // Smooth fade-in and gentle end fade (never full-blackout)
  const enter = (start: number, end: number) =>
    isAnimated ? easeOutCubic(segmentProgress(p, start, end)) : 1;
  const globalExit = isAnimated && p > 0.91 ? 1 - (p - 0.91) / 0.09 : 1;

  // --- Eyebrow (Top Left, 2.2-2.6% of height) ---
  const chNum = String(chapter + 1).padStart(2, "0");
  const cleanEyebrow = slide.eyebrow.replace(/•/g, "·");
  const eyebrowText = `${chNum}  ·  ${cleanEyebrow}`.toUpperCase();
  const eyebrowSize = Math.round(
    Math.max(15, height * (isPortrait ? 0.019 : 0.025))
  );
  const eyebrowY = Math.round(height * (isPortrait ? 0.072 : 0.095));

  ctx.save();
  ctx.globalAlpha = enter(0.0, 0.14) * globalExit;
  ctx.fillStyle = TEXT_MUTED;
  ctx.font = `600 ${eyebrowSize}px ${SANS_FONT}`;
  ctx.fillText(eyebrowText, marginX, eyebrowY);
  ctx.restore();

  // --- CHAPTER 0: 01 · INTRO ---
  if (chapter === 0) {
    const titleIdeal = Math.round(height * (isPortrait ? 0.056 : 0.074));
    const titleY = Math.round(height * (isPortrait ? 0.155 : 0.215));
    const titleReveal = enter(0.04, 0.22);

    ctx.save();
    ctx.globalAlpha = titleReveal * globalExit;
    ctx.fillStyle = TEXT_WHITE;
    ctx.font = `italic 400 ${titleIdeal}px ${SERIF_FONT}`;
    ctx.fillText("Your", marginX, titleY);
    ctx.fillText("InstaWrapped", marginX, titleY + titleIdeal * 1.12);

    // Subtle warm gold hairline
    ctx.fillStyle = GOLD_ACCENT;
    ctx.fillRect(
      marginX,
      titleY + titleIdeal * 1.4,
      Math.round(width * 0.065 * titleReveal),
      2
    );
    ctx.restore();

    // Dynamic @username
    const handleSize = Math.round(height * (isPortrait ? 0.032 : 0.038));
    const handleY = Math.round(titleY + titleIdeal * 1.85);
    ctx.save();
    ctx.globalAlpha = enter(0.12, 0.3) * globalExit;
    ctx.fillStyle = TEXT_MUTED;
    ctx.font = `500 ${handleSize}px ${SANS_FONT}`;
    ctx.fillText(slide.title, marginX, handleY);
    ctx.restore();

    // Primary hero stat (9-12% of height)
    const { lead: rawLead, rest: statLabel } = splitLeadNumber(slide.stat);
    const statReveal = enter(0.18, 0.48);
    const animatedLead = isAnimated
      ? animateNumericText(rawLead, statReveal)
      : rawLead;
    const heroIdeal = Math.round(height * (isPortrait ? 0.082 : 0.105));
    const heroSz = fitFontSize(
      ctx,
      animatedLead,
      leftZoneW,
      heroIdeal,
      Math.round(height * 0.055),
      (s) => `600 ${s}px ${SERIF_FONT}`
    );
    const heroY = Math.round(handleY + heroSz * 1.28);

    ctx.save();
    ctx.globalAlpha = enter(0.16, 0.36) * globalExit;
    ctx.fillStyle = GOLD_HERO;
    ctx.font = `600 ${heroSz}px ${SERIF_FONT}`;
    ctx.fillText(animatedLead, marginX, heroY);

    if (statLabel) {
      const lblSize = Math.round(height * (isPortrait ? 0.022 : 0.028));
      ctx.fillStyle = TEXT_MUTED;
      ctx.font = `400 ${lblSize}px ${SANS_FONT}`;
      ctx.fillText(statLabel, marginX, heroY + lblSize * 1.35);
    }
    ctx.restore();

    // Supporting 4 stats cleanly spaced above horizon
    if (slide.stats?.length) {
      const cells = slide.stats.slice(0, 4);
      const rowY = Math.round(height * (isPortrait ? 0.56 : 0.72));
      const colW = isPortrait ? leftZoneW / 2 : (width * 0.52) / cells.length;
      const valSz = Math.round(height * (isPortrait ? 0.032 : 0.038));
      const lblSz = Math.round(height * (isPortrait ? 0.017 : 0.021));

      cells.forEach((cell, idx) => {
        const cellAlpha = enter(0.28 + idx * 0.06, 0.48 + idx * 0.06) * globalExit;
        const cx = isPortrait
          ? marginX + (idx % 2) * colW
          : marginX + idx * colW;
        const cy = isPortrait
          ? rowY + Math.floor(idx / 2) * (valSz * 2.3)
          : rowY;
        const valText = isAnimated
          ? animateNumericText(cell.value, enter(0.28 + idx * 0.06, 0.6))
          : cell.value;

        ctx.save();
        ctx.globalAlpha = cellAlpha;
        ctx.fillStyle = TEXT_WHITE;
        ctx.font = `600 ${valSz}px ${SANS_FONT}`;
        ctx.fillText(valText, cx, cy);
        ctx.fillStyle = TEXT_SUBTLE;
        ctx.font = `500 ${lblSz}px ${SANS_FONT}`;
        ctx.fillText(cell.label.toUpperCase(), cx, cy + lblSz * 1.35);
        ctx.restore();
      });
    }
  }

  // --- CHAPTER 1: 02 · YOUR CIRCLE ---
  else if (chapter === 1) {
    const headingSz = Math.round(height * (isPortrait ? 0.052 : 0.065));
    const headingY = Math.round(height * (isPortrait ? 0.15 : 0.21));

    ctx.save();
    ctx.globalAlpha = enter(0.04, 0.22) * globalExit;
    ctx.fillStyle = TEXT_WHITE;
    ctx.font = `italic 400 ${headingSz}px ${SERIF_FONT}`;
    ctx.fillText("Your Circle", marginX, headingY);

    ctx.fillStyle = GOLD_ACCENT;
    ctx.fillRect(marginX, headingY + headingSz * 0.34, Math.round(width * 0.055), 2);
    ctx.restore();

    // Primary hero stat: Followers count (9-12% of height)
    const { lead: rawFollowers, rest: followersLbl } = splitLeadNumber(slide.title);
    const numProgress = enter(0.1, 0.45);
    const heroNum = isAnimated
      ? animateNumericText(rawFollowers, numProgress)
      : rawFollowers;
    const heroIdeal = Math.round(height * (isPortrait ? 0.095 : 0.118));
    const heroSz = fitFontSize(
      ctx,
      heroNum,
      leftZoneW,
      heroIdeal,
      Math.round(height * 0.06),
      (s) => `600 ${s}px ${SERIF_FONT}`
    );
    const heroY = Math.round(headingY + headingSz * 0.9 + heroSz * 0.95);

    ctx.save();
    ctx.globalAlpha = enter(0.08, 0.28) * globalExit;
    ctx.fillStyle = GOLD_HERO;
    ctx.font = `600 ${heroSz}px ${SERIF_FONT}`;
    ctx.fillText(heroNum, marginX, heroY);

    const lblSz = Math.round(height * (isPortrait ? 0.025 : 0.032));
    ctx.fillStyle = TEXT_MUTED;
    ctx.font = `400 ${lblSz}px ${SANS_FONT}`;
    ctx.fillText(followersLbl || "Followers", marginX, heroY + lblSz * 1.45);
    ctx.restore();

    // Supporting 2x2 stats grid on left side (Following, Mutuals, Non-Mutuals, Fans)
    if (slide.stats?.length) {
      const cells = slide.stats.slice(0, 4);
      const gridTop = Math.round(heroY + lblSz * 3.1);
      const colW = Math.round(leftZoneW * 0.5);
      const valSz = Math.round(height * (isPortrait ? 0.036 : 0.044));
      const subSz = Math.round(height * (isPortrait ? 0.018 : 0.022));

      cells.forEach((cell, idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const cx = marginX + col * colW;
        const cy = gridTop + row * Math.round(valSz * 2.4);
        const cReveal = enter(0.22 + idx * 0.06, 0.52 + idx * 0.06);
        const valText = isAnimated
          ? animateNumericText(cell.value, cReveal)
          : cell.value;

        ctx.save();
        ctx.globalAlpha = enter(0.2 + idx * 0.05, 0.38 + idx * 0.05) * globalExit;
        ctx.fillStyle = TEXT_WHITE;
        ctx.font = `600 ${valSz}px ${SANS_FONT}`;
        ctx.fillText(valText, cx, cy);
        ctx.fillStyle = TEXT_SUBTLE;
        ctx.font = `500 ${subSz}px ${SANS_FONT}`;
        ctx.fillText(cell.label.toUpperCase(), cx, cy + subSz * 1.4);
        ctx.restore();
      });
    }
  }

  // --- CHAPTER 4: 05 · TOP LIKED CREATORS ---
  else if (chapter === 4) {
    const headingSz = Math.round(height * (isPortrait ? 0.048 : 0.062));
    const headingY = Math.round(height * (isPortrait ? 0.14 : 0.195));

    ctx.save();
    ctx.globalAlpha = enter(0.04, 0.2) * globalExit;
    ctx.fillStyle = TEXT_WHITE;
    ctx.font = `italic 400 ${headingSz}px ${SERIF_FONT}`;
    ctx.fillText("Top Liked Creators", marginX, headingY);

    ctx.fillStyle = GOLD_ACCENT;
    ctx.fillRect(marginX, headingY + headingSz * 0.34, Math.round(width * 0.055), 2);
    ctx.restore();

    // Dominant #1 Creator handle + oversized likes stat
    const topCreatorSz = fitFontSize(
      ctx,
      slide.title,
      leftZoneW,
      Math.round(height * (isPortrait ? 0.036 : 0.046)),
      Math.round(height * 0.024),
      (s) => `600 ${s}px ${SANS_FONT}`
    );
    const creatorY = Math.round(headingY + headingSz * 1.25);

    const { lead: rawLikes, rest: likesWord } = splitLeadNumber(slide.stat);
    const likesProgress = enter(0.14, 0.48);
    const likesNum = isAnimated
      ? animateNumericText(rawLikes, likesProgress)
      : rawLikes;
    const heroSz = fitFontSize(
      ctx,
      likesNum,
      leftZoneW,
      Math.round(height * (isPortrait ? 0.088 : 0.11)),
      Math.round(height * 0.055),
      (s) => `600 ${s}px ${SERIF_FONT}`
    );
    const heroY = Math.round(creatorY + heroSz * 1.1);

    ctx.save();
    ctx.globalAlpha = enter(0.1, 0.3) * globalExit;
    ctx.fillStyle = TEXT_WHITE;
    ctx.font = `600 ${topCreatorSz}px ${SANS_FONT}`;
    ctx.fillText(slide.title, marginX, creatorY);

    ctx.fillStyle = GOLD_HERO;
    ctx.font = `600 ${heroSz}px ${SERIF_FONT}`;
    ctx.fillText(likesNum, marginX, heroY);

    const lblSz = Math.round(height * (isPortrait ? 0.024 : 0.03));
    const numW = ctx.measureText(likesNum).width;
    ctx.fillStyle = TEXT_MUTED;
    ctx.font = `400 ${lblSz}px ${SANS_FONT}`;
    ctx.fillText(likesWord || "likes", marginX + numW + 14, heroY);
    ctx.restore();

    // Secondary rankings (#2-#5) or hideNames stats
    if (slide.list?.length && slide.list.length > 1) {
      const secondary = slide.list.slice(1, 5);
      const listTop = Math.round(heroY + height * 0.075);
      const rowStep = Math.round(height * (isPortrait ? 0.042 : 0.058));
      const rowSz = Math.round(height * (isPortrait ? 0.023 : 0.029));

      secondary.forEach((item, idx) => {
        const y = listTop + idx * rowStep;
        const m = item.match(/^(\d+\.)\s*(.+?)\s*\(([^)]+)\)$/);
        const rank = m ? m[1] : `${idx + 2}.`;
        const name = m ? m[2] : item;
        const count = m ? m[3] : "";

        ctx.save();
        ctx.globalAlpha = enter(0.24 + idx * 0.06, 0.44 + idx * 0.06) * globalExit;
        ctx.fillStyle = GOLD_ACCENT;
        ctx.font = `600 ${rowSz}px ${SANS_FONT}`;
        ctx.fillText(rank, marginX, y);

        ctx.fillStyle = TEXT_WHITE;
        ctx.font = `500 ${rowSz}px ${SANS_FONT}`;
        ctx.fillText(name, marginX + rowSz * 1.6, y);

        if (count) {
          ctx.fillStyle = TEXT_MUTED;
          ctx.textAlign = "right";
          ctx.fillText(count, marginX + leftZoneW * 0.92, y);
        }
        ctx.restore();
      });
    } else if (slide.stats?.length) {
      const cells = slide.stats.slice(0, 4);
      const gridTop = Math.round(heroY + height * 0.08);
      const colW = Math.round(leftZoneW * 0.5);
      const valSz = Math.round(height * (isPortrait ? 0.032 : 0.04));
      const subSz = Math.round(height * (isPortrait ? 0.017 : 0.021));

      cells.forEach((cell, idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const cx = marginX + col * colW;
        const cy = gridTop + row * Math.round(valSz * 2.3);
        ctx.save();
        ctx.globalAlpha = enter(0.24 + idx * 0.05, 0.42 + idx * 0.05) * globalExit;
        ctx.fillStyle = TEXT_WHITE;
        ctx.font = `600 ${valSz}px ${SANS_FONT}`;
        ctx.fillText(cell.value, cx, cy);
        ctx.fillStyle = TEXT_SUBTLE;
        ctx.font = `500 ${subSz}px ${SANS_FONT}`;
        ctx.fillText(cell.label.toUpperCase(), cx, cy + subSz * 1.35);
        ctx.restore();
      });
    }
  }

  // --- REMAINING CHAPTERS (Clean editorial fallback until next phase) ---
  else {
    const headingSz = Math.round(height * (isPortrait ? 0.048 : 0.062));
    const headingY = Math.round(height * 0.21);
    const { lead, rest } = splitLeadNumber(slide.stat);
    const heroSz = Math.round(height * (isPortrait ? 0.085 : 0.105));
    const heroY = Math.round(headingY + heroSz * 1.25);

    ctx.save();
    ctx.globalAlpha = enter(0.05, 0.22) * globalExit;
    ctx.fillStyle = TEXT_WHITE;
    ctx.font = `italic 400 ${headingSz}px ${SERIF_FONT}`;
    const lines = wrapText(ctx, slide.title, leftZoneW);
    lines.slice(0, 2).forEach((ln, i) => {
      ctx.fillText(ln, marginX, headingY + i * headingSz * 1.12);
    });

    ctx.fillStyle = GOLD_HERO;
    ctx.font = `600 ${heroSz}px ${SERIF_FONT}`;
    ctx.fillText(
      isAnimated ? animateNumericText(lead, enter(0.14, 0.48)) : lead,
      marginX,
      heroY
    );
    if (rest) {
      const lblSz = Math.round(height * 0.028);
      ctx.fillStyle = TEXT_MUTED;
      ctx.font = `400 ${lblSz}px ${SANS_FONT}`;
      ctx.fillText(rest, marginX, heroY + lblSz * 1.4);
    }
    ctx.restore();
  }

  // Persistent subtle watermark footer
  ctx.save();
  ctx.globalAlpha = 0.42;
  ctx.fillStyle = TEXT_SUBTLE;
  ctx.font = `500 ${Math.round(Math.max(12, baseScale * 0.014))}px ${SANS_FONT}`;
  ctx.textAlign = "center";
  ctx.fillText("by InstaWrapped", width / 2, height - Math.round(height * 0.03));
  ctx.restore();
}
