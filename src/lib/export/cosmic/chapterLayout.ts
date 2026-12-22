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
const TEXT_BODY = "rgba(244, 244, 245, 0.86)";
const TEXT_MUTED = "rgba(228, 228, 231, 0.74)";
const TEXT_SUBTLE = "rgba(212, 212, 216, 0.62)";
const HAIRLINE = "rgba(255, 255, 255, 0.14)";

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

function drawStatGrid(
  ctx: CanvasRenderingContext2D,
  cells: { value: string; label: string }[],
  x: number,
  y: number,
  totalWidth: number,
  cols: number,
  rowGap: number,
  valSize: number,
  lblSize: number,
  valColor: string,
  enterFn: (start: number, end: number) => number,
  globalExit: number,
  isAnimated: boolean,
  align: CanvasTextAlign = "left",
  centerValOverLabel = false
): void {
  const colW = totalWidth / cols;
  const fittedSizes = cells.map((cell, idx) => {
    const reveal = enterFn(0.24 + idx * 0.05, 0.52 + idx * 0.05);
    const valText = isAnimated ? animateNumericText(cell.value, reveal) : cell.value;
    return fitFontSize(
      ctx,
      valText,
      colW * 0.88,
      valSize,
      Math.round(valSize * 0.62),
      (s) => `600 ${s}px ${SANS_FONT}`
    );
  });
  const uniformValSz = Math.min(...fittedSizes);

  let equalGapX: number[] | null = null;
  let itemWidths: number[] | null = null;
  if (centerValOverLabel && align === "left" && cols === cells.length && cells.length > 1) {
    itemWidths = cells.map((cell, idx) => {
      const reveal = enterFn(0.24 + idx * 0.05, 0.52 + idx * 0.05);
      const valText = isAnimated ? animateNumericText(cell.value, reveal) : cell.value;
      ctx.font = `600 ${lblSize}px ${SANS_FONT}`;
      const lblW = ctx.measureText(cell.label.toUpperCase()).width;
      ctx.font = `600 ${uniformValSz}px ${SANS_FONT}`;
      const valW = ctx.measureText(valText).width;
      return Math.max(lblW, valW);
    });
    const sumW = itemWidths.reduce((a, b) => a + b, 0);
    const gap = Math.max(lblSize * 1.6, (totalWidth - sumW) / (cells.length - 1));
    equalGapX = [];
    let cur = x;
    for (let i = 0; i < cells.length; i++) {
      equalGapX.push(cur);
      cur += itemWidths[i] + gap;
    }
  }

  cells.forEach((cell, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const cx =
      equalGapX !== null
        ? equalGapX[idx]
        : align === "center"
          ? x + col * colW + colW * 0.5
          : x + col * colW;
    const cy = y + row * rowGap;
    const reveal = enterFn(0.24 + idx * 0.05, 0.52 + idx * 0.05);
    const valText = isAnimated ? animateNumericText(cell.value, reveal) : cell.value;

    ctx.save();
    ctx.globalAlpha = enterFn(0.22 + idx * 0.05, 0.42 + idx * 0.05) * globalExit;
    const labelText = cell.label.toUpperCase();
    if (centerValOverLabel && align === "left") {
      const boxW =
        itemWidths !== null
          ? itemWidths[idx]
          : (() => {
              ctx.font = `600 ${lblSize}px ${SANS_FONT}`;
              const lblW = ctx.measureText(labelText).width;
              ctx.font = `600 ${uniformValSz}px ${SANS_FONT}`;
              const valW = ctx.measureText(valText).width;
              return Math.max(lblW, valW);
            })();
      const valCx = cx + boxW * 0.5;
      ctx.textAlign = "center";
      ctx.fillStyle = valColor;
      ctx.font = `600 ${uniformValSz}px ${SANS_FONT}`;
      ctx.fillText(valText, valCx, cy);

      ctx.fillStyle = TEXT_SUBTLE;
      ctx.font = `600 ${lblSize}px ${SANS_FONT}`;
      ctx.fillText(labelText, valCx, cy + lblSize * 1.45);
    } else {
      ctx.textAlign = align;
      ctx.fillStyle = valColor;
      ctx.font = `600 ${uniformValSz}px ${SANS_FONT}`;
      ctx.fillText(valText, cx, cy);

      ctx.fillStyle = TEXT_SUBTLE;
      ctx.font = `600 ${lblSize}px ${SANS_FONT}`;
      ctx.fillText(labelText, cx, cy + lblSize * 1.45);
    }
    ctx.restore();
  });
}

function drawRankedRows(
  ctx: CanvasRenderingContext2D,
  items: string[],
  x: number,
  y: number,
  rowWidth: number,
  rowStep: number,
  rowSize: number,
  enterFn: (start: number, end: number) => number,
  globalExit: number
): void {
  const parsed = items.map((item, idx) => {
    const m = item.match(/^(\d+\.)\s*(.+?)\s*\(([^)]+)\)$/);
    return {
      rank: m ? m[1] : `${idx + 1}.`,
      name: m ? m[2] : item,
      count: m ? m[3] : "",
    };
  });

  ctx.save();
  ctx.font = `500 ${rowSize}px ${SANS_FONT}`;
  const maxCountW = parsed.reduce(
    (mx, it) => (it.count ? Math.max(mx, ctx.measureText(it.count).width) : mx),
    0
  );
  const nameX = x + rowSize * 1.65;
  const maxNameW =
    rowWidth - rowSize * 1.65 - (maxCountW > 0 ? maxCountW + rowSize * 0.9 : 0);
  const uniformNameSz = parsed.reduce(
    (sz, it) =>
      Math.min(
        sz,
        fitFontSize(
          ctx,
          it.name,
          maxNameW,
          rowSize,
          Math.round(rowSize * 0.72),
          (s) => `500 ${s}px ${SANS_FONT}`
        )
      ),
    rowSize
  );
  ctx.restore();

  parsed.forEach(({ rank, name, count }, idx) => {
    const ry = y + idx * rowStep;

    ctx.save();
    ctx.globalAlpha = enterFn(0.22 + idx * 0.05, 0.42 + idx * 0.05) * globalExit;

    if (idx > 0) {
      ctx.fillStyle = HAIRLINE;
      ctx.fillRect(x, ry - rowStep * 0.56, rowWidth, 1);
    }

    ctx.fillStyle = GOLD_ACCENT;
    ctx.font = `600 ${rowSize}px ${SANS_FONT}`;
    ctx.fillText(rank, x, ry);

    ctx.fillStyle = TEXT_WHITE;
    ctx.font = `500 ${uniformNameSz}px ${SANS_FONT}`;
    ctx.fillText(name, nameX, ry);

    if (count) {
      ctx.fillStyle = TEXT_MUTED;
      ctx.textAlign = "right";
      ctx.font = `500 ${rowSize}px ${SANS_FONT}`;
      ctx.fillText(count, x + rowWidth, ry);
    }
    ctx.restore();
  });
}

/**
 * Renders distinct, balanced editorial layouts across all 9 chapters,
 * preserving every dynamic slide field, ranking, and subtitle without
 * cluttering or hiding the cosmic background.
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
  const fullW = width - marginX * 2;
  const leftZoneW = isPortrait ? fullW : Math.round(width * 0.46);

  // Subtle readability gradient only on chapters with right-side celestial objects or left text
  if (!isPortrait && (chapter === 1 || chapter === 4)) {
    const vig = ctx.createLinearGradient(0, 0, width * 0.6, 0);
    vig.addColorStop(0, "rgba(0, 0, 0, 0.56)");
    vig.addColorStop(0.7, "rgba(0, 0, 0, 0.18)");
    vig.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, width * 0.6, height);
  }

  const enter = (start: number, end: number) =>
    isAnimated ? easeOutCubic(segmentProgress(p, start, end)) : 1;
  const globalExit = isAnimated && p > 0.92 ? 1 - (p - 0.92) / 0.08 : 1;

  // Consistent top chapter indicator (~7% margin, 2.2-2.5% height)
  const chNum = String(chapter + 1).padStart(2, "0");
  const cleanEyebrow = slide.eyebrow.replace(/•/g, "·");
  const eyebrowText = `${chNum}  ·  ${cleanEyebrow}`.toUpperCase();
  const eyebrowSize = Math.round(
    Math.max(15, height * (isPortrait ? 0.018 : 0.023))
  );
  const eyebrowY = Math.round(height * (isPortrait ? 0.068 : 0.085));

  ctx.save();
  ctx.globalAlpha = enter(0.0, 0.14) * globalExit;
  ctx.fillStyle = TEXT_MUTED;
  ctx.font = `600 ${eyebrowSize}px ${SANS_FONT}`;
  ctx.fillText(eyebrowText, marginX, eyebrowY);
  ctx.restore();

  // =========================================================================
  // 01 · INTRO — Strong opening editorial composition above Earth horizon
  // =========================================================================
  if (chapter === 0) {
    const titleSz = Math.round(height * (isPortrait ? 0.056 : 0.078));
    const titleY = Math.round(height * (isPortrait ? 0.155 : 0.21));
    const reveal = enter(0.04, 0.22);

    ctx.save();
    ctx.globalAlpha = reveal * globalExit;
    ctx.fillStyle = TEXT_WHITE;
    ctx.font = `italic 400 ${titleSz}px ${SERIF_FONT}`;
    ctx.fillText("Your", marginX, titleY);
    ctx.fillText("InstaWrapped", marginX, titleY + titleSz * 1.12);

    ctx.fillStyle = GOLD_ACCENT;
    ctx.fillRect(
      marginX,
      titleY + titleSz * 1.38,
      Math.round(width * 0.075 * reveal),
      2
    );
    ctx.restore();

    // Dynamic username + intro subtitle
    const handleSz = Math.round(height * (isPortrait ? 0.032 : 0.038));
    const handleY = Math.round(titleY + titleSz * 2.08);
    const subSz = Math.round(height * (isPortrait ? 0.025 : 0.03));
    ctx.save();
    ctx.globalAlpha = enter(0.1, 0.28) * globalExit;
    ctx.fillStyle = TEXT_WHITE;
    ctx.font = `600 ${handleSz}px ${SANS_FONT}`;
    ctx.fillText(slide.title, marginX, handleY);

    ctx.fillStyle = TEXT_MUTED;
    ctx.font = `400 ${subSz}px ${SANS_FONT}`;
    const subLines = wrapText(ctx, slide.subtitle, isPortrait ? fullW : width * 0.52);
    subLines.slice(0, 2).forEach((ln, i) => {
      ctx.fillText(ln, marginX, handleY + subSz * (1.45 + i * 1.3));
    });
    ctx.restore();

    // Oversized champagne-gold hero stat
    const { lead: rawLead, rest: statLabel } = splitLeadNumber(slide.stat);
    const animLead = isAnimated
      ? animateNumericText(rawLead, enter(0.16, 0.48))
      : rawLead;
    const heroSz = fitFontSize(
      ctx,
      animLead,
      leftZoneW,
      Math.round(height * (isPortrait ? 0.082 : 0.102)),
      Math.round(height * 0.055),
      (s) => `600 ${s}px ${SERIF_FONT}`
    );
    const heroY = Math.round(height * (isPortrait ? 0.46 : 0.56));

    ctx.save();
    ctx.globalAlpha = enter(0.16, 0.34) * globalExit;
    ctx.fillStyle = GOLD_HERO;
    ctx.font = `600 ${heroSz}px ${SERIF_FONT}`;
    ctx.fillText(animLead, marginX, heroY);
    if (statLabel) {
      const lblSz = Math.round(height * (isPortrait ? 0.022 : 0.027));
      ctx.fillStyle = TEXT_MUTED;
      ctx.font = `400 ${lblSz}px ${SANS_FONT}`;
      ctx.fillText(statLabel, marginX, heroY + lblSz * 1.45);
    }
    ctx.restore();

    // Full-width 4-stat bar above Earth horizon
    if (slide.stats?.length) {
      const rawStats = slide.stats.slice(0, 4);
      const orderedStats = [
        ...rawStats.filter((c) => !/top chat/i.test(c.label)),
        ...rawStats.filter((c) => /top chat/i.test(c.label)),
      ];
      drawStatGrid(
        ctx,
        orderedStats,
        marginX,
        Math.round(height * (isPortrait ? 0.59 : 0.74)),
        isPortrait ? fullW : width * 0.76,
        isPortrait ? 2 : 4,
        Math.round(height * 0.115),
        Math.round(height * (isPortrait ? 0.044 : 0.052)),
        Math.round(height * (isPortrait ? 0.019 : 0.022)),
        TEXT_WHITE,
        enter,
        globalExit,
        isAnimated
      );
    }
  }

  // =========================================================================
  // 02 · YOUR CIRCLE — Balanced Followers + Following + Relationship Metrics
  // =========================================================================
  else if (chapter === 1) {
    const headingSz = Math.round(height * (isPortrait ? 0.05 : 0.064));
    const headingY = Math.round(height * (isPortrait ? 0.145 : 0.19));
    const subSz = Math.round(height * (isPortrait ? 0.024 : 0.029));

    ctx.save();
    ctx.globalAlpha = enter(0.04, 0.2) * globalExit;
    ctx.fillStyle = TEXT_WHITE;
    ctx.font = `italic 400 ${headingSz}px ${SERIF_FONT}`;
    ctx.fillText("Your Circle", marginX, headingY);

    ctx.fillStyle = TEXT_MUTED;
    ctx.font = `400 ${subSz}px ${SANS_FONT}`;
    ctx.fillText(slide.subtitle, marginX, headingY + subSz * 1.7);
    ctx.restore();

    // Primary pair: Followers (Gold Hero) + Following (Ivory Hero)
    const { lead: followersVal, rest: followersLbl } = splitLeadNumber(slide.title);
    const followingCell = slide.stats?.[0] ?? { value: "0", label: "Following" };
    const restCells = slide.stats?.slice(1, 4) ?? [];

    const pairY = Math.round(height * (isPortrait ? 0.31 : 0.42));
    const heroIdeal = Math.round(height * (isPortrait ? 0.088 : 0.106));
    const colW = Math.round(leftZoneW * 0.62);

    const animFollowers = isAnimated
      ? animateNumericText(followersVal, enter(0.1, 0.44))
      : followersVal;
    const animFollowing = isAnimated
      ? animateNumericText(followingCell.value, enter(0.14, 0.48))
      : followingCell.value;

    const maxHeroW = isPortrait ? fullW * 0.9 : colW * 0.9;
    const fSz1 = fitFontSize(
      ctx,
      animFollowers,
      maxHeroW,
      heroIdeal,
      Math.round(height * 0.05),
      (s) => `600 ${s}px ${SERIF_FONT}`
    );
    const fSz2 = fitFontSize(
      ctx,
      animFollowing,
      maxHeroW,
      Math.round(heroIdeal * 0.88),
      Math.round(height * 0.045),
      (s) => `600 ${s}px ${SERIF_FONT}`
    );

    const lblSz = Math.round(height * (isPortrait ? 0.022 : 0.027));
    ctx.save();
    ctx.globalAlpha = enter(0.08, 0.28) * globalExit;

    if (isPortrait) {
      const y1 = Math.round(height * 0.315);
      const y2 = Math.round(height * 0.475);

      ctx.fillStyle = GOLD_HERO;
      ctx.font = `600 ${fSz1}px ${SERIF_FONT}`;
      ctx.fillText(animFollowers, marginX, y1);
      ctx.fillStyle = TEXT_MUTED;
      ctx.font = `500 ${lblSz}px ${SANS_FONT}`;
      ctx.fillText(followersLbl || "Followers", marginX, y1 + lblSz * 1.55);

      ctx.fillStyle = TEXT_WHITE;
      ctx.font = `600 ${fSz2}px ${SERIF_FONT}`;
      ctx.fillText(animFollowing, marginX, y2);
      ctx.fillStyle = TEXT_MUTED;
      ctx.font = `500 ${lblSz}px ${SANS_FONT}`;
      ctx.fillText(followingCell.label, marginX, y2 + lblSz * 1.55);

      ctx.fillStyle = HAIRLINE;
      ctx.fillRect(marginX, y2 + lblSz * 3.4, fullW * 0.92, 1);
    } else {
      ctx.fillStyle = GOLD_HERO;
      ctx.font = `600 ${fSz1}px ${SERIF_FONT}`;
      ctx.fillText(animFollowers, marginX, pairY);
      ctx.fillStyle = TEXT_MUTED;
      ctx.font = `500 ${lblSz}px ${SANS_FONT}`;
      ctx.fillText(followersLbl || "Followers", marginX, pairY + lblSz * 1.55);

      ctx.fillStyle = TEXT_WHITE;
      ctx.font = `600 ${fSz2}px ${SERIF_FONT}`;
      ctx.fillText(animFollowing, marginX + colW, pairY);
      ctx.fillStyle = TEXT_MUTED;
      ctx.font = `500 ${lblSz}px ${SANS_FONT}`;
      ctx.fillText(followingCell.label, marginX + colW, pairY + lblSz * 1.55);

      // Subtle hairline separator
      ctx.fillStyle = HAIRLINE;
      ctx.fillRect(marginX, pairY + lblSz * 2.8, leftZoneW * 0.98, 1);
    }
    ctx.restore();

    // Supporting relationship metrics (Mutuals, Non-Mutuals, Fans)
    if (restCells.length) {
      drawStatGrid(
        ctx,
        restCells,
        marginX,
        Math.round(height * (isPortrait ? 0.675 : 0.68)),
        isPortrait ? fullW : leftZoneW * 0.96,
        restCells.length,
        Math.round(height * 0.09),
        Math.round(height * (isPortrait ? 0.044 : 0.054)),
        Math.round(height * (isPortrait ? 0.019 : 0.024)),
        TEXT_WHITE,
        enter,
        globalExit,
        isAnimated,
        "left",
        true
      );
    }
  }

  // =========================================================================
  // 03 · LIKES & SAVES — Separate numerical heroes + clean engagement grid
  // =========================================================================
  else if (chapter === 2) {
    const headingSz = Math.round(height * (isPortrait ? 0.052 : 0.066));
    const headingY = Math.round(height * (isPortrait ? 0.145 : 0.19));
    const subSz = Math.round(height * (isPortrait ? 0.025 : 0.03));

    ctx.save();
    ctx.globalAlpha = enter(0.04, 0.2) * globalExit;
    ctx.fillStyle = TEXT_WHITE;
    ctx.font = `italic 400 ${headingSz}px ${SERIF_FONT}`;
    ctx.fillText("Likes & Saves", marginX, headingY);

    ctx.fillStyle = TEXT_MUTED;
    ctx.font = `400 ${subSz}px ${SANS_FONT}`;
    ctx.fillText(slide.subtitle, marginX, headingY + subSz * 1.65);
    ctx.restore();

    // Separate numerical statistics (Likes vs Saved)
    const { lead: likesVal } = splitLeadNumber(slide.title);
    const { lead: savedVal } = splitLeadNumber(slide.stat);

    const animLikes = isAnimated
      ? animateNumericText(likesVal, enter(0.1, 0.45))
      : likesVal;
    const animSaved = isAnimated
      ? animateNumericText(savedVal, enter(0.16, 0.5))
      : savedVal;

    const heroSz = Math.round(height * (isPortrait ? 0.095 : 0.125));
    const lblSz = Math.round(height * (isPortrait ? 0.024 : 0.03));

    if (isPortrait) {
      const y1 = Math.round(height * 0.34);
      const y2 = Math.round(height * 0.53);
      ctx.save();
      ctx.globalAlpha = enter(0.08, 0.28) * globalExit;
      ctx.fillStyle = GOLD_HERO;
      ctx.font = `600 ${heroSz}px ${SERIF_FONT}`;
      ctx.fillText(animLikes, marginX, y1);
      ctx.fillStyle = TEXT_MUTED;
      ctx.font = `500 ${lblSz}px ${SANS_FONT}`;
      ctx.fillText("Posts liked", marginX, y1 + lblSz * 1.5);

      ctx.fillStyle = HAIRLINE;
      ctx.fillRect(marginX, y1 + lblSz * 2.6, fullW, 1);

      ctx.fillStyle = TEXT_WHITE;
      ctx.font = `600 ${Math.round(heroSz * 0.9)}px ${SERIF_FONT}`;
      ctx.fillText(animSaved, marginX, y2);
      ctx.fillStyle = TEXT_MUTED;
      ctx.font = `500 ${lblSz}px ${SANS_FONT}`;
      ctx.fillText("Posts saved", marginX, y2 + lblSz * 1.5);
      ctx.restore();
    } else {
      const rowY = Math.round(height * 0.44);
      const col2X = marginX + Math.round(fullW * 0.5);
      ctx.save();
      ctx.globalAlpha = enter(0.08, 0.28) * globalExit;
      ctx.fillStyle = GOLD_HERO;
      ctx.font = `600 ${heroSz}px ${SERIF_FONT}`;
      ctx.fillText(animLikes, marginX, rowY);
      ctx.fillStyle = TEXT_MUTED;
      ctx.font = `500 ${lblSz}px ${SANS_FONT}`;
      ctx.fillText("Posts liked", marginX, rowY + lblSz * 1.55);

      // Subtle vertical divider
      ctx.fillStyle = HAIRLINE;
      ctx.fillRect(col2X - Math.round(width * 0.04), rowY - heroSz * 0.82, 1, heroSz * 1.25);

      ctx.fillStyle = TEXT_WHITE;
      ctx.font = `600 ${Math.round(heroSz * 0.94)}px ${SERIF_FONT}`;
      ctx.fillText(animSaved, col2X, rowY);
      ctx.fillStyle = TEXT_MUTED;
      ctx.font = `500 ${lblSz}px ${SANS_FONT}`;
      ctx.fillText("Posts saved", col2X, rowY + lblSz * 1.55);

      ctx.fillStyle = HAIRLINE;
      ctx.fillRect(marginX, Math.round(height * 0.61), fullW, 1);
      ctx.restore();
    }

    if (slide.stats?.length) {
      const rawStats = slide.stats.slice(0, 4);
      const orderedStats = [
        ...rawStats.filter((c) => !/top chat/i.test(c.label)),
        ...rawStats.filter((c) => /top chat/i.test(c.label)),
      ];
      drawStatGrid(
        ctx,
        orderedStats,
        marginX,
        Math.round(height * (isPortrait ? 0.69 : 0.74)),
        fullW,
        isPortrait ? 2 : 4,
        Math.round(height * 0.115),
        Math.round(height * (isPortrait ? 0.048 : 0.058)),
        Math.round(height * (isPortrait ? 0.02 : 0.024)),
        TEXT_WHITE,
        enter,
        globalExit,
        isAnimated
      );
    }
  }

  // =========================================================================
  // 04 · IN THE DMs — Central hero messages + top conversation + 4-stat bar
  // =========================================================================
  else if (chapter === 3) {
    const headingSz = Math.round(height * (isPortrait ? 0.05 : 0.064));
    const headingY = Math.round(height * (isPortrait ? 0.145 : 0.19));

    ctx.save();
    ctx.globalAlpha = enter(0.04, 0.2) * globalExit;
    ctx.fillStyle = TEXT_WHITE;
    ctx.font = `italic 400 ${headingSz}px ${SERIF_FONT}`;
    ctx.fillText("In the DMs", marginX, headingY);
    ctx.restore();

    const { lead: msgVal, rest: msgLbl } = splitLeadNumber(slide.title);
    const animMsgs = isAnimated
      ? animateNumericText(msgVal, enter(0.1, 0.45))
      : msgVal;
    const heroSz = Math.round(height * (isPortrait ? 0.095 : 0.125));
    const heroY = Math.round(height * (isPortrait ? 0.34 : 0.42));
    const lblSz = Math.round(height * (isPortrait ? 0.027 : 0.032));

    ctx.save();
    ctx.globalAlpha = enter(0.08, 0.28) * globalExit;
    ctx.fillStyle = GOLD_HERO;
    ctx.font = `600 ${heroSz}px ${SERIF_FONT}`;
    ctx.fillText(animMsgs, marginX, heroY);
    ctx.fillStyle = TEXT_MUTED;
    ctx.font = `500 ${lblSz}px ${SANS_FONT}`;
    ctx.fillText(msgLbl || "Messages", marginX, heroY + lblSz * 1.5);

    // Top Conversation callout (right side on wide, below hero on portrait)
    const topChatText = slide.stat.replace(/^Top Chat:\s*/i, "");
    const chatLabel = /^Top Chat:/i.test(slide.stat)
      ? "TOP CONVERSATION"
      : "ACTIVE INBOX";
    const chatX = isPortrait ? marginX : marginX + Math.round(fullW * 0.5);
    const chatY = isPortrait ? Math.round(height * 0.49) : heroY - heroSz * 0.32;
    const chatSz = fitFontSize(
      ctx,
      topChatText,
      isPortrait ? fullW : fullW * 0.46,
      Math.round(height * (isPortrait ? 0.054 : 0.064)),
      Math.round(height * 0.032),
      (s) => `600 ${s}px ${SANS_FONT}`
    );

    ctx.fillStyle = GOLD_ACCENT;
    ctx.font = `600 ${Math.round(lblSz * 0.92)}px ${SANS_FONT}`;
    ctx.fillText(chatLabel, chatX, chatY - chatSz * 1.05);

    ctx.fillStyle = TEXT_WHITE;
    ctx.font = `600 ${chatSz}px ${SANS_FONT}`;
    ctx.fillText(topChatText, chatX, chatY);

    ctx.fillStyle = TEXT_MUTED;
    ctx.font = `400 ${lblSz}px ${SANS_FONT}`;
    ctx.fillText(slide.subtitle, chatX, chatY + lblSz * 1.55);

    ctx.fillStyle = HAIRLINE;
    ctx.fillRect(marginX, Math.round(height * 0.61), fullW, 1);
    ctx.restore();

    if (slide.stats?.length) {
      const rawStats = slide.stats.slice(0, 4);
      const orderedStats = [
        ...rawStats.filter((c) => !/top chat/i.test(c.label)),
        ...rawStats.filter((c) => /top chat/i.test(c.label)),
      ];
      drawStatGrid(
        ctx,
        orderedStats,
        marginX,
        Math.round(height * (isPortrait ? 0.68 : 0.74)),
        fullW,
        isPortrait ? 2 : 4,
        Math.round(height * 0.115),
        Math.round(height * (isPortrait ? 0.048 : 0.058)),
        Math.round(height * (isPortrait ? 0.02 : 0.024)),
        TEXT_WHITE,
        enter,
        globalExit,
        isAnimated
      );
    }
  }

  // =========================================================================
  // 05 · TOP LIKED CREATORS — #1 2x prominence + ranks #2–#5 with separators
  // =========================================================================
  else if (chapter === 4) {
    const headingSz = Math.round(height * (isPortrait ? 0.048 : 0.062));
    const headingY = Math.round(height * (isPortrait ? 0.14 : 0.185));

    ctx.save();
    ctx.globalAlpha = enter(0.04, 0.2) * globalExit;
    ctx.fillStyle = TEXT_WHITE;
    ctx.font = `italic 400 ${headingSz}px ${SERIF_FONT}`;
    ctx.fillText("Top Liked Creators", marginX, headingY);
    ctx.restore();

    // #1 Dominant Creator (~2x visual prominence)
    const creatorY = Math.round(height * (isPortrait ? 0.265 : 0.305));
    const topCreatorSz = fitFontSize(
      ctx,
      `#1  ${slide.title}`,
      leftZoneW * 0.92,
      Math.round(height * (isPortrait ? 0.042 : 0.052)),
      Math.round(height * 0.028),
      (s) => `700 ${s}px ${SANS_FONT}`
    );

    const { lead: rawLikes, rest: likesWord } = splitLeadNumber(slide.stat);
    const likesNum = isAnimated
      ? animateNumericText(rawLikes, enter(0.14, 0.48))
      : rawLikes;
    const heroSz = fitFontSize(
      ctx,
      likesNum,
      leftZoneW * 0.72,
      Math.round(height * (isPortrait ? 0.088 : 0.112)),
      Math.round(height * 0.055),
      (s) => `600 ${s}px ${SERIF_FONT}`
    );
    const heroY = Math.round(creatorY + heroSz * (isPortrait ? 1.32 : 1.22));
    const lblSz = Math.round(height * (isPortrait ? 0.024 : 0.03));

    ctx.save();
    ctx.globalAlpha = enter(0.08, 0.28) * globalExit;
    ctx.fillStyle = GOLD_ACCENT;
    ctx.font = `700 ${Math.round(topCreatorSz * 0.78)}px ${SANS_FONT}`;
    ctx.fillText("#1", marginX, creatorY);
    const rankW = ctx.measureText("#1  ").width;

    ctx.fillStyle = TEXT_WHITE;
    ctx.font = `600 ${topCreatorSz}px ${SANS_FONT}`;
    ctx.fillText(slide.title, marginX + rankW, creatorY);

    ctx.fillStyle = GOLD_HERO;
    ctx.font = `600 ${heroSz}px ${SERIF_FONT}`;
    ctx.fillText(likesNum, marginX, heroY);

    const numW = ctx.measureText(likesNum).width;
    ctx.fillStyle = TEXT_MUTED;
    ctx.font = `400 ${lblSz}px ${SANS_FONT}`;
    ctx.fillText(likesWord || "likes", marginX + numW + 14, heroY);

    ctx.fillStyle = HAIRLINE;
    ctx.fillRect(
      marginX,
      heroY + height * (isPortrait ? 0.055 : 0.05),
      leftZoneW * (isPortrait ? 0.84 : 0.86),
      1
    );
    ctx.restore();

    if (slide.list?.length && slide.list.length > 1) {
      drawRankedRows(
        ctx,
        slide.list.slice(1, 5),
        marginX,
        Math.round(heroY + height * (isPortrait ? 0.125 : 0.115)),
        leftZoneW * (isPortrait ? 0.84 : 0.86),
        Math.round(height * (isPortrait ? 0.095 : 0.088)),
        Math.round(height * (isPortrait ? 0.026 : 0.031)),
        enter,
        globalExit
      );
    } else if (slide.stats?.length) {
      drawStatGrid(
        ctx,
        slide.stats.slice(0, 4),
        marginX,
        Math.round(heroY + height * (isPortrait ? 0.14 : 0.13)),
        leftZoneW * 0.9,
        2,
        Math.round(height * (isPortrait ? 0.16 : 0.165)),
        Math.round(height * (isPortrait ? 0.044 : 0.054)),
        Math.round(height * (isPortrait ? 0.02 : 0.024)),
        TEXT_WHITE,
        enter,
        globalExit,
        isAnimated
      );
    }
  }

  // =========================================================================
  // 06 · TOP CHATS & SEARCHES — 2-column split (Hero Query + Ranked List)
  // =========================================================================
  else if (chapter === 5) {
    const headingSz = Math.round(height * (isPortrait ? 0.05 : 0.064));
    const headingY = Math.round(height * (isPortrait ? 0.145 : 0.19));

    ctx.save();
    ctx.globalAlpha = enter(0.04, 0.2) * globalExit;
    ctx.fillStyle = TEXT_WHITE;
    ctx.font = `italic 400 ${headingSz}px ${SERIF_FONT}`;
    ctx.fillText("Top Searches", marginX, headingY);
    ctx.restore();

    const isAnonSearch = !slide.list?.length && Boolean(slide.stats?.length);
    const isStory = isPortrait && height / width > 1.5;
    const colW = isPortrait || isAnonSearch ? fullW : Math.round(fullW * 0.42);
    const termSz = fitFontSize(
      ctx,
      slide.title,
      colW,
      Math.round(height * (isPortrait ? 0.044 : 0.054)),
      Math.round(height * 0.03),
      (s) => `600 ${s}px ${SANS_FONT}`
    );
    const termY = Math.round(
      height * (isAnonSearch ? (isPortrait ? 0.25 : 0.305) : isPortrait ? 0.26 : 0.34)
    );

    const { lead: searchCount, rest: searchLbl } = splitLeadNumber(slide.stat);
    const animSearchCount = isAnimated
      ? animateNumericText(searchCount, enter(0.14, 0.48))
      : searchCount;
    const heroSz = Math.round(height * (isPortrait ? 0.082 : 0.102));
    const heroY = isAnonSearch
      ? Math.round(height * (isStory ? 0.405 : isPortrait ? 0.45 : 0.625))
      : Math.round(termY + heroSz * (isPortrait ? 1.45 : 2.25));
    const lblSz = Math.round(height * (isPortrait ? 0.026 : 0.031));

    ctx.save();
    ctx.globalAlpha = enter(0.08, 0.28) * globalExit;
    ctx.fillStyle = GOLD_ACCENT;
    ctx.font = `600 ${Math.round(lblSz * 0.92)}px ${SANS_FONT}`;
    ctx.fillText("MOST SEARCHED", marginX, termY - termSz * 0.95);

    ctx.fillStyle = TEXT_WHITE;
    ctx.font = `600 ${termSz}px ${SANS_FONT}`;
    const termLines = wrapText(ctx, slide.title, colW);
    termLines.slice(0, 2).forEach((ln, i) => {
      ctx.fillText(ln, marginX, termY + i * termSz * 1.18);
    });

    if (isAnonSearch) {
      ctx.fillStyle = HAIRLINE;
      ctx.fillRect(
        marginX,
        Math.round(height * (isStory ? 0.295 : isPortrait ? 0.325 : 0.43)),
        fullW,
        1
      );
    }

    ctx.fillStyle = GOLD_HERO;
    ctx.font = `600 ${heroSz}px ${SERIF_FONT}`;
    ctx.fillText(animSearchCount, marginX, heroY);
    ctx.fillStyle = TEXT_MUTED;
    ctx.font = `500 ${lblSz}px ${SANS_FONT}`;
    ctx.fillText(searchLbl || "Total Searches", marginX, heroY + lblSz * 1.5);
    ctx.restore();

    const rightX = isPortrait
      ? marginX
      : marginX + Math.round(fullW * (isAnonSearch ? 0.38 : 0.52));
    const rightY = isAnonSearch
      ? Math.round(height * (isStory ? 0.545 : isPortrait ? 0.59 : 0.53))
      : isPortrait
        ? Math.round(height * 0.485)
        : Math.round(height * 0.37);
    const rightW = isPortrait
      ? fullW
      : Math.round(fullW * (isAnonSearch ? 0.62 : 0.48));

    if (!isAnonSearch) {
      if (isPortrait) {
        ctx.save();
        ctx.globalAlpha = enter(0.12, 0.3) * globalExit;
        ctx.fillStyle = HAIRLINE;
        ctx.fillRect(marginX, heroY + lblSz * 2.75, fullW, 1);
        ctx.restore();
      } else {
        ctx.save();
        ctx.globalAlpha = enter(0.12, 0.3) * globalExit;
        ctx.fillStyle = HAIRLINE;
        ctx.fillRect(rightX - Math.round(width * 0.035), Math.round(height * 0.36), 1, Math.round(height * 0.5));
        ctx.restore();
      }
    }

    if (slide.list?.length) {
      drawRankedRows(
        ctx,
        slide.list.slice(0, 5),
        rightX,
        rightY + Math.round(height * (isPortrait ? 0.03 : 0.04)),
        rightW,
        Math.round(height * (isPortrait ? 0.064 : 0.12)),
        Math.round(height * (isPortrait ? 0.025 : 0.034)),
        enter,
        globalExit
      );
    } else if (slide.stats?.length) {
      drawStatGrid(
        ctx,
        slide.stats.slice(0, 4),
        rightX,
        rightY + Math.round(height * (isPortrait ? 0.02 : 0.04)),
        rightW,
        2,
        Math.round(height * (isStory ? 0.165 : isPortrait ? 0.155 : 0.165)),
        Math.round(height * (isPortrait ? 0.046 : 0.056)),
        Math.round(height * (isPortrait ? 0.02 : 0.024)),
        TEXT_WHITE,
        enter,
        globalExit,
        isAnimated
      );
    }
  }

  // =========================================================================
  // 07 · YOUR IG CHARACTER — Actual personality name as hero + description
  // =========================================================================
  else if (chapter === 6) {
    const isStory = isPortrait && height / width > 1.5;
    const isReel = isPortrait && height / width <= 1.5;
    const isWide = width > height;
    const heroSz = Math.round(height * (isPortrait ? 0.068 : 0.09));
    const heroY = Math.round(height * (isPortrait ? 0.24 : 0.27));
    const reveal = enter(0.06, 0.26);

    ctx.save();
    ctx.globalAlpha = reveal * globalExit;
    ctx.fillStyle = GOLD_HERO;
    ctx.font = `italic 400 ${heroSz}px ${SERIF_FONT}`;
    const titleLines = wrapText(ctx, slide.title, fullW * 0.88);
    titleLines.slice(0, 3).forEach((ln, i) => {
      ctx.fillText(ln, marginX, heroY + i * heroSz * 1.15);
    });

    const afterTitleY = heroY + Math.min(3, titleLines.length) * heroSz * 1.15;
    ctx.fillStyle = GOLD_ACCENT;
    ctx.fillRect(marginX, afterTitleY + height * 0.015, Math.round(width * 0.08 * reveal), 2);
    ctx.restore();

    // Meaningful personality description
    const descSz = Math.round(
      height * (isStory ? 0.026 : isReel ? 0.033 : isWide ? 0.042 : 0.035)
    );
    const descY = Math.round(afterTitleY + height * (isPortrait ? 0.068 : 0.068));
    ctx.save();
    ctx.globalAlpha = enter(0.16, 0.36) * globalExit;
    ctx.fillStyle = TEXT_BODY;
    ctx.font = `400 ${descSz}px ${SANS_FONT}`;
    const descLines = wrapText(
      ctx,
      slide.subtitle,
      fullW * (isPortrait ? 0.88 : isWide ? 0.78 : 0.86)
    );
    descLines.slice(0, 3).forEach((ln, i) => {
      ctx.fillText(ln, marginX, descY + i * descSz * 1.48);
    });

    const afterDescY = descY + Math.min(3, descLines.length) * descSz * 1.48;
    const hairlineY = Math.round(afterDescY + height * (isPortrait ? 0.035 : 0.042));
    ctx.fillStyle = HAIRLINE;
    ctx.fillRect(marginX, hairlineY, fullW, 1);
    ctx.restore();

    if (slide.stats?.length) {
      drawStatGrid(
        ctx,
        slide.stats.slice(0, 2),
        marginX,
        Math.round(hairlineY + height * (isPortrait ? 0.062 : 0.085)),
        fullW * (isPortrait ? 0.92 : 0.8),
        2,
        Math.round(height * 0.09),
        Math.round(height * (isPortrait ? 0.046 : 0.056)),
        Math.round(height * (isPortrait ? 0.02 : 0.024)),
        TEXT_WHITE,
        enter,
        globalExit,
        isAnimated
      );
    }
  }

  // =========================================================================
  // 08 · THAT'S A WRAP — Centered cinematic composition above Earth horizon
  // =========================================================================
  else if (chapter === 7) {
    const cx = width * 0.5;
    const isReel = isPortrait && height / width < 1.4;

    ctx.save();
    ctx.textAlign = "center";

    const titleSz = Math.round(
      height * (isReel ? 0.08 : isPortrait ? 0.072 : 0.095)
    );
    const titleY = Math.round(
      height * (isReel ? 0.235 : isPortrait ? 0.265 : 0.3)
    );
    ctx.globalAlpha = enter(0.06, 0.24) * globalExit;
    ctx.fillStyle = TEXT_WHITE;
    ctx.font = `italic 400 ${titleSz}px ${SERIF_FONT}`;
    ctx.fillText(slide.title, cx, titleY);

    const nameSz = Math.round(
      height * (isReel ? 0.052 : isPortrait ? 0.04 : 0.056)
    );
    const nameY = Math.round(titleY + titleSz * 0.85);
    ctx.globalAlpha = enter(0.14, 0.34) * globalExit;
    ctx.fillStyle = GOLD_HERO;
    ctx.font = `600 ${nameSz}px ${SANS_FONT}`;
    ctx.fillText(slide.stat, cx, nameY);

    const subSz = Math.round(
      height * (isReel ? 0.031 : isPortrait ? 0.023 : 0.033)
    );
    const subY = Math.round(nameY + subSz * 1.75);
    ctx.fillStyle = TEXT_MUTED;
    ctx.font = `400 ${subSz}px ${SANS_FONT}`;
    ctx.fillText(slide.subtitle, cx, subY);
    ctx.restore();

    if (slide.stats?.length) {
      const rawStats = slide.stats.slice(0, 4);
      const orderedStats = [
        ...rawStats.filter((c) => !/top chat/i.test(c.label)),
        ...rawStats.filter((c) => /top chat/i.test(c.label)),
      ];
      drawStatGrid(
        ctx,
        orderedStats,
        isPortrait ? marginX + fullW * 0.09 : marginX,
        Math.round(
          isReel
            ? subY + height * 0.13
            : isPortrait
              ? height * 0.52
              : height * 0.64
        ),
        isPortrait ? fullW * 0.82 : fullW,
        isPortrait ? 2 : 4,
        Math.round(height * (isReel ? 0.135 : isPortrait ? 0.15 : 0.1)),
        Math.round(height * (isReel ? 0.058 : isPortrait ? 0.052 : 0.054)),
        Math.round(height * (isReel ? 0.023 : isPortrait ? 0.021 : 0.022)),
        TEXT_WHITE,
        enter,
        globalExit,
        isAnimated,
        "center"
      );
    }
  }

  // =========================================================================
  // 09 · EXPORT SUMMARY — Full 3×2 statistical recap + persona highlight
  // =========================================================================
  else {
    const stackHeader = isPortrait || width <= height * 1.05;
    const isReelOrSquare =
      (isPortrait && height / width <= 1.5) || (!isPortrait && width <= height * 1.05);
    const headingSz = Math.round(height * (isPortrait ? 0.056 : 0.062));
    const headingY = Math.round(
      height * (isPortrait ? 0.16 : stackHeader ? 0.185 : 0.19)
    );

    ctx.save();
    ctx.globalAlpha = enter(0.04, 0.2) * globalExit;
    ctx.fillStyle = TEXT_WHITE;
    ctx.font = `italic 400 ${headingSz}px ${SERIF_FONT}`;
    ctx.fillText(slide.title, marginX, headingY);

    // Personality & scan info as supporting header element
    const personaSz = Math.round(height * (isReelOrSquare ? 0.044 : 0.036));
    const subSz = Math.round(
      height * (isReelOrSquare ? 0.029 : isPortrait ? 0.024 : 0.025)
    );
    if (stackHeader) {
      const personaY = headingY + personaSz * (isReelOrSquare ? 1.45 : 1.55);
      ctx.fillStyle = GOLD_HERO;
      ctx.font = `italic 600 ${personaSz}px ${SERIF_FONT}`;
      ctx.fillText(slide.stat, marginX, personaY);
      ctx.fillStyle = TEXT_MUTED;
      ctx.font = `400 ${subSz}px ${SANS_FONT}`;
      ctx.fillText(slide.subtitle, marginX, personaY + subSz * 1.5);
    } else {
      ctx.textAlign = "right";
      ctx.fillStyle = GOLD_HERO;
      ctx.font = `italic 600 ${personaSz}px ${SERIF_FONT}`;
      ctx.fillText(slide.stat, marginX + fullW, headingY - subSz * 0.4);
      ctx.fillStyle = TEXT_MUTED;
      ctx.font = `400 ${subSz}px ${SANS_FONT}`;
      ctx.fillText(slide.subtitle, marginX + fullW, headingY + subSz * 1.05);
    }

    ctx.fillStyle = HAIRLINE;
    ctx.fillRect(
      marginX,
      Math.round(height * (isPortrait ? 0.33 : stackHeader ? 0.355 : 0.28)),
      fullW,
      1
    );
    ctx.restore();

    if (slide.stats?.length) {
      drawStatGrid(
        ctx,
        slide.stats.slice(0, 6),
        marginX,
        Math.round(height * (isPortrait ? 0.42 : stackHeader ? 0.455 : 0.44)),
        fullW,
        isPortrait ? 2 : 3,
        Math.round(height * (isPortrait ? 0.165 : 0.23)),
        Math.round(height * (isPortrait ? 0.056 : 0.072)),
        Math.round(height * (isPortrait ? 0.02 : 0.025)),
        GOLD_HERO,
        enter,
        globalExit,
        isAnimated
      );
    }
  }

  // Persistent bottom-center branding footer
  ctx.save();
  ctx.globalAlpha = 0.86;
  ctx.fillStyle = "rgba(244, 244, 245, 0.88)";
  ctx.shadowColor = "rgba(0, 0, 0, 0.85)";
  ctx.shadowBlur = 8;
  ctx.font = `600 ${Math.round(Math.max(16, baseScale * 0.017))}px ${SANS_FONT}`;
  ctx.textAlign = "center";
  ctx.fillText("by InstaWrapped", width / 2, height - Math.round(height * 0.032));
  ctx.restore();
}
