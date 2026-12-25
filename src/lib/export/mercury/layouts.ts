import type { WrappedSlide } from "../mediaExport";
import { animateNumericText, easeOutCubic, wrapText } from "../cosmic/types";
import { computeMercuryMorphState } from "./morphing";
import { renderMercuryObjectToCanvas } from "./renderer";
import {
  MERCURY_SCENES,
  getMercuryTransitionState,
} from "./timeline";

const SANS =
  '"Inter", -apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI", Roboto, sans-serif';

const BG = "#000000";
const WHITE = "#f8fafc";
const PLATINUM = "#d4d4d8";
const SILVER = "#a1a1aa";
const MUTED = "#71717a";
const HAIRLINE = "rgba(255, 255, 255, 0.14)";

function splitLead(text: string): { lead: string; rest: string } {
  const m = text.match(/^([\d,.]+[KMB]?)\s+(.+)$/i);
  if (!m) return { lead: text, rest: "" };
  return { lead: m[1], rest: m[2] };
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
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

function drawChapterHeader(
  ctx: CanvasRenderingContext2D,
  eyebrow: string,
  title: string,
  x: number,
  height: number,
  s: number,
  alpha: number,
  subduedTitle = false
): number {
  const isPortrait = height > s;
  const ts = isPortrait ? Math.max(s, Math.round(height * 0.66)) : s;
  const eyY = Math.round(height * 0.075);
  const titleSz = subduedTitle
    ? Math.round(ts * (isPortrait ? 0.046 : 0.038))
    : Math.round(ts * (isPortrait ? 0.076 : 0.066));
  const hY = Math.round(
    eyY +
      (subduedTitle
        ? Math.max(height * 0.045, s * 0.068)
        : isPortrait
          ? Math.max(height * 0.068, s * 0.112)
          : Math.max(height * 0.056, s * 0.098))
  );
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.textAlign = "left";
  ctx.fillStyle = SILVER;
  ctx.font = `600 ${Math.round(ts * (isPortrait ? 0.032 : 0.026))}px ${SANS}`;
  ctx.fillText(eyebrow.toUpperCase(), x, eyY);

  ctx.fillStyle = subduedTitle ? PLATINUM : WHITE;
  ctx.font = `${subduedTitle ? 600 : 700} ${titleSz}px ${SANS}`;
  ctx.fillText(title, x, hY);
  ctx.restore();
  return hY;
}

function drawChapterContent(
  ctx: CanvasRenderingContext2D,
  slides: WrappedSlide[],
  chapterIdx: number,
  alpha: number,
  contentMs: number,
  width: number,
  height: number,
  s: number,
  isPortrait: boolean,
  isAnimated: boolean
): void {
  if (alpha <= 0.01) return;

  const marginX = Math.round(width * 0.075);
  const contentW = width - marginX * 2;
  const ts = isPortrait ? Math.max(s, Math.round(height * 0.66)) : s;
  // Left 48% reserved for text in landscape/4:3; upper 60% in portrait
  const colW = isPortrait ? contentW : contentW * 0.48;
  const userHandle = slides[0]?.title ?? "@wrapped";
  const yearMatch = slides[0]?.eyebrow?.match(/\b(20\d\d)\b/);
  const yearLabel = yearMatch ? yearMatch[1] : `${new Date().getFullYear()}`;

  // Fast 550ms count-up / staggered reveal so final numbers stay visible longer
  const numT = isAnimated ? easeOutCubic(clamp01(contentMs / 550)) : 1;
  const stagger = (delayMs: number, durMs = 360) =>
    isAnimated ? easeOutCubic(clamp01((contentMs - delayMs) / durMs)) : 1;

  ctx.save();
  ctx.globalAlpha = alpha;

  // =========================================================================
  // SCENE 0: OPENING
  // =========================================================================
  if (chapterIdx === 0) {
    ctx.textAlign = "center";
    const titleSz = fitSize(
      ctx,
      "INSTAGRAM WRAPPED",
      contentW * 0.9,
      Math.round(ts * (isPortrait ? 0.078 : 0.068)),
      Math.round(ts * 0.04),
      (sz) => `700 ${sz}px ${SANS}`
    );
    ctx.fillStyle = WHITE;
    ctx.font = `700 ${titleSz}px ${SANS}`;
    ctx.fillText(
      "INSTAGRAM WRAPPED",
      width * 0.5,
      height * (isPortrait ? 0.62 : 0.6)
    );

    ctx.fillStyle = HAIRLINE;
    const ruleW = Math.round(ts * 0.16);
    ctx.fillRect(
      width * 0.5 - ruleW * 0.5,
      height * (isPortrait ? 0.665 : 0.655),
      ruleW,
      1
    );

    ctx.fillStyle = PLATINUM;
    ctx.font = `500 ${Math.round(ts * (isPortrait ? 0.04 : 0.032))}px ${SANS}`;
    ctx.fillText(
      `YOUR ${yearLabel} IN MOTION`,
      width * 0.5,
      height * (isPortrait ? 0.72 : 0.72)
    );

    ctx.fillStyle = PLATINUM;
    const handleSz = fitSize(
      ctx,
      userHandle,
      contentW * 0.9,
      Math.round(ts * (isPortrait ? 0.044 : 0.034)),
      Math.round(ts * 0.024),
      (sz) => `600 ${sz}px ${SANS}`
    );
    ctx.font = `600 ${handleSz}px ${SANS}`;
    ctx.fillText(
      userHandle,
      width * 0.5,
      height * (isPortrait ? 0.785 : 0.79)
    );
  }

  // =========================================================================
  // SCENE 1: YOUR CIRCLE
  // =========================================================================
  else if (chapterIdx === 1) {
    const circleSlide = slides[1] ?? slides[0];
    const hY = drawChapterHeader(
      ctx,
      "01 · Connections",
      "Your Circle",
      marginX,
      height,
      s,
      alpha
    );

    const { lead: followersVal } = splitLead(circleSlide.title);
    const animFollowers = animateNumericText(followersVal, numT);
    const followingVal = circleSlide.stats?.[0]?.value ?? "0";
    const animFollowing = animateNumericText(followingVal, numT);

    const y1 = Math.round(
      hY + (isPortrait ? Math.max(height * 0.125, s * 0.15) : height * 0.15)
    );
    ctx.textAlign = "left";
    ctx.fillStyle = WHITE;
    ctx.font = `700 ${Math.round(ts * (isPortrait ? 0.128 : 0.12))}px ${SANS}`;
    ctx.fillText(animFollowers, marginX, y1);
    ctx.fillStyle = PLATINUM;
    ctx.font = `500 ${Math.round(ts * 0.036)}px ${SANS}`;
    ctx.fillText("Followers", marginX, y1 + ts * 0.052);

    const y2 = isPortrait
      ? Math.round(y1 + Math.max(height * 0.145, s * 0.185))
      : Math.round(y1 + height * 0.215);
    ctx.fillStyle = WHITE;
    ctx.font = `700 ${Math.round(ts * (isPortrait ? 0.1 : 0.096))}px ${SANS}`;
    ctx.fillText(animFollowing, marginX, y2);
    ctx.fillStyle = PLATINUM;
    ctx.font = `500 ${Math.round(ts * 0.036)}px ${SANS}`;
    ctx.fillText("Following", marginX, y2 + ts * 0.048);

    const rest = circleSlide.stats?.slice(1, 4) ?? [];
    const rowY = isPortrait
      ? Math.round(y2 + height * 0.13)
      : Math.round(y2 + height * 0.21);
    if (rest.length) {
      ctx.save();
      ctx.globalAlpha = alpha * stagger(100);
      ctx.fillStyle = HAIRLINE;
      ctx.fillRect(marginX, rowY - height * 0.06, colW, 1);
      ctx.restore();
    }
    // Give wider middle share for "NON-MUTUALS" so labels never collide
    const weights = rest.length === 3 ? [0.31, 0.45, 0.24] : rest.map(() => 1 / Math.max(1, rest.length));
    let curX = marginX;
    rest.forEach((c, idx) => {
      const slotW = colW * weights[idx];
      const slotLeft = curX;
      curX += slotW;
      const isMid = rest.length === 3 && idx === 1;
      const isLast = rest.length === 3 && idx === 2;
      const textX = isMid
        ? slotLeft + slotW * 0.5
        : isLast
          ? slotLeft + slotW * 0.68
          : slotLeft;
      ctx.save();
      ctx.globalAlpha = alpha * stagger(120 + idx * 70);
      ctx.textAlign = isMid || isLast ? "center" : "left";
      ctx.fillStyle = WHITE;
      ctx.font = `700 ${Math.round(ts * (isPortrait ? 0.068 : 0.06))}px ${SANS}`;
      ctx.fillText(c.value, textX, rowY);
      const lblSz = fitSize(
        ctx,
        c.label.toUpperCase(),
        slotW * 0.88,
        Math.round(ts * (isPortrait ? 0.03 : 0.025)),
        Math.round(ts * 0.015),
        (sz) => `600 ${sz}px ${SANS}`
      );
      ctx.fillStyle = SILVER;
      ctx.font = `600 ${lblSz}px ${SANS}`;
      ctx.fillText(c.label.toUpperCase(), textX, rowY + ts * 0.044);
      ctx.restore();
    });
  }

  // =========================================================================
  // SCENE 2: LIKES & SAVES (Combined — Heart & Bookmark split & merge)
  // =========================================================================
  else if (chapterIdx === 2) {
    const engSlide = slides[2] ?? slides[0];
    const hY = drawChapterHeader(
      ctx,
      "02 · Engagement",
      "Likes & Saves",
      marginX,
      height,
      s,
      alpha
    );

    const { lead: likesVal } = splitLead(engSlide.title);
    const { lead: savedVal } = splitLead(engSlide.stat);
    const animLikes = animateNumericText(likesVal, numT);
    // Saved count & row reveal smoothly as Heart morphs into Bookmark (~2.1s into chapter)
    const savedReveal = stagger(2100, 480);
    const savedNumT = isAnimated
      ? easeOutCubic(clamp01((contentMs - 2100) / 520))
      : 1;
    const animSaved = animateNumericText(savedVal, savedNumT);

    const y1 = Math.round(
      hY + (isPortrait ? Math.max(height * 0.125, s * 0.15) : height * 0.145)
    );
    ctx.textAlign = "left";
    ctx.fillStyle = WHITE;
    ctx.font = `700 ${Math.round(ts * (isPortrait ? 0.128 : 0.12))}px ${SANS}`;
    ctx.fillText(animLikes, marginX, y1);
    ctx.fillStyle = PLATINUM;
    ctx.font = `500 ${Math.round(ts * 0.036)}px ${SANS}`;
    ctx.fillText("Likes given", marginX, y1 + ts * 0.05);

    const y2 = isPortrait
      ? Math.round(y1 + Math.max(height * 0.145, s * 0.185))
      : Math.round(y1 + height * 0.215);
    ctx.save();
    ctx.globalAlpha = alpha * savedReveal;
    ctx.fillStyle = WHITE;
    ctx.font = `700 ${Math.round(ts * (isPortrait ? 0.105 : 0.1))}px ${SANS}`;
    ctx.fillText(animSaved, marginX, y2);
    ctx.fillStyle = PLATINUM;
    ctx.font = `500 ${Math.round(ts * 0.036)}px ${SANS}`;
    ctx.fillText("Posts saved", marginX, y2 + ts * 0.048);
    ctx.restore();

    // Supporting breakdown: Comments & Stories
    const extra = engSlide.stats?.slice(2, 4) ?? [];
    if (extra.length) {
      const rowY = isPortrait
        ? Math.round(y2 + height * 0.13)
        : Math.round(y2 + height * 0.21);
      ctx.save();
      ctx.globalAlpha = alpha * stagger(2350, 480);
      ctx.fillStyle = HAIRLINE;
      ctx.fillRect(marginX, rowY - height * 0.06, colW, 1);

      const cellW = colW / extra.length;
      extra.forEach((c, idx) => {
        const cx = marginX + idx * cellW;
        ctx.fillStyle = WHITE;
        ctx.font = `700 ${Math.round(ts * (isPortrait ? 0.07 : 0.064))}px ${SANS}`;
        ctx.fillText(c.value, cx, rowY);
        ctx.fillStyle = SILVER;
        ctx.font = `600 ${Math.round(ts * (isPortrait ? 0.03 : 0.026))}px ${SANS}`;
        ctx.fillText(c.label.toUpperCase(), cx, rowY + ts * 0.044);
      });
      ctx.restore();
    }
  }

  // =========================================================================
  // SCENE 3: TOP CREATORS
  // =========================================================================
  else if (chapterIdx === 3) {
    const crSlide = slides[4] ?? slides[0];
    const hY = drawChapterHeader(
      ctx,
      "03 · Favorites",
      "Top Creators",
      marginX,
      height,
      s,
      alpha
    );

    const listY = Math.round(hY + height * (isPortrait ? 0.08 : 0.13));
    if (crSlide.list?.length) {
      const items = crSlide.list.slice(0, 5);
      const stepY = Math.round(height * (isPortrait ? 0.082 : 0.128));
      const parsed = items.map((item, idx) => {
        const m = item.match(/^(\d+\.)\s*(.+?)\s*\(([^)]+)\)$/);
        return {
          rank: m ? m[1] : `${idx + 1}.`,
          name: m ? m[2] : item,
          count: m ? m[3] : "",
        };
      });
      // Uniform font size across ranks 2..5 while keeping them crisp & readable
      const restSz = parsed.slice(1).reduce((minSz, row) => {
        const fitted = fitSize(
          ctx,
          row.name,
          colW * 0.73,
          Math.round(ts * 0.04),
          Math.round(ts * 0.026),
          (sz) => `500 ${sz}px ${SANS}`
        );
        return Math.min(minSz, fitted);
      }, Math.round(ts * 0.04));

      parsed.forEach(({ rank, name, count }, idx) => {
        const rev = stagger(idx * 75, 320);
        const ry = listY + idx * stepY;
        const isFirst = idx === 0;

        ctx.save();
        ctx.globalAlpha = alpha * rev;
        ctx.textAlign = "left";
        ctx.fillStyle = isFirst ? WHITE : SILVER;
        ctx.font = `700 ${Math.round(ts * (isFirst ? 0.042 : 0.034))}px ${SANS}`;
        ctx.fillText(rank, marginX, ry);

        const nameSz = isFirst
          ? fitSize(
              ctx,
              name,
              colW * 0.7,
              Math.round(ts * 0.052),
              Math.round(ts * 0.03),
              (sz) => `700 ${sz}px ${SANS}`
            )
          : restSz;
        ctx.fillStyle = isFirst ? WHITE : PLATINUM;
        ctx.font = `${isFirst ? 700 : 500} ${nameSz}px ${SANS}`;
        ctx.fillText(name, marginX + ts * (isFirst ? 0.064 : 0.056), ry);

        if (count) {
          ctx.textAlign = "right";
          ctx.fillStyle = isFirst ? WHITE : PLATINUM;
          ctx.font = `700 ${Math.round(ts * (isFirst ? 0.044 : 0.036))}px ${SANS}`;
          ctx.fillText(count, marginX + colW, ry);
        }

        ctx.fillStyle = HAIRLINE;
        ctx.fillRect(marginX, ry + stepY * 0.36, colW, 1);
        ctx.restore();
      });
    } else if (crSlide.stats?.length) {
      const cells = crSlide.stats.slice(0, 4);
      const slotW = colW * 0.46;
      const colOffsets = [0, colW * 0.54];
      const startY = Math.round(hY + height * (isPortrait ? 0.14 : 0.21));
      const rowGap = Math.round(height * (isPortrait ? 0.165 : 0.28));
      cells.forEach((c, idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const cx = marginX + colOffsets[col];
        const cy = startY + row * rowGap;
        const valSz = fitSize(
          ctx,
          c.value,
          slotW * 0.94,
          Math.round(ts * (isPortrait ? 0.098 : 0.068)),
          Math.round(ts * 0.042),
          (sz) => `700 ${sz}px ${SANS}`
        );
        const lblSz = fitSize(
          ctx,
          c.label.toUpperCase(),
          slotW * 0.94,
          Math.round(ts * (isPortrait ? 0.031 : 0.023)),
          Math.round(ts * 0.016),
          (sz) => `600 ${sz}px ${SANS}`
        );
        ctx.save();
        ctx.globalAlpha = alpha * stagger(idx * 70);
        ctx.textAlign = "left";
        ctx.fillStyle = WHITE;
        ctx.font = `700 ${valSz}px ${SANS}`;
        ctx.fillText(c.value, cx, cy);
        ctx.fillStyle = SILVER;
        ctx.font = `600 ${lblSz}px ${SANS}`;
        ctx.fillText(c.label.toUpperCase(), cx, cy + ts * 0.046);
        ctx.restore();
      });
    }
  }

  // =========================================================================
  // SCENE 4: IN THE DMS
  // =========================================================================
  else if (chapterIdx === 4) {
    const dmSlide = slides[3] ?? slides[0];
    const hY = drawChapterHeader(
      ctx,
      "04 · Messages",
      "In the DMs",
      marginX,
      height,
      s,
      alpha
    );

    const { lead: totalMsgs } = splitLead(dmSlide.title);
    const animMsgs = animateNumericText(totalMsgs, numT);

    const heroY = Math.round(
      hY + (isPortrait ? Math.max(height * 0.125, s * 0.15) : height * 0.14)
    );
    ctx.textAlign = "left";
    ctx.fillStyle = WHITE;
    ctx.font = `700 ${Math.round(ts * (isPortrait ? 0.128 : 0.12))}px ${SANS}`;
    ctx.fillText(animMsgs, marginX, heroY);
    ctx.fillStyle = PLATINUM;
    ctx.font = `500 ${Math.round(ts * 0.036)}px ${SANS}`;
    ctx.fillText("Messages", marginX, heroY + ts * 0.052);

    const sentVal = dmSlide.stats?.[2]?.value ?? "0";
    const recvVal = dmSlide.stats?.[3]?.value ?? "0";
    const convVal = dmSlide.stats?.[0]?.value ?? "0";
    const topChat = dmSlide.stat.replace(/^Top Chat:\s*/i, "");

    const row1Y = Math.round(
      heroY + (isPortrait ? Math.max(height * 0.135, s * 0.165) : height * 0.18)
    );
    const col2X = marginX + colW * 0.53;
    ctx.save();
    ctx.globalAlpha = alpha * stagger(110);
    ctx.fillStyle = WHITE;
    ctx.font = `700 ${Math.round(ts * (isPortrait ? 0.072 : 0.066))}px ${SANS}`;
    ctx.fillText(sentVal, marginX, row1Y);
    ctx.fillStyle = SILVER;
    ctx.font = `600 ${Math.round(ts * (isPortrait ? 0.03 : 0.025))}px ${SANS}`;
    ctx.fillText("SENT", marginX, row1Y + ts * 0.044);

    ctx.fillStyle = WHITE;
    ctx.font = `700 ${Math.round(ts * (isPortrait ? 0.072 : 0.066))}px ${SANS}`;
    ctx.fillText(recvVal, col2X, row1Y);
    ctx.fillStyle = SILVER;
    ctx.font = `600 ${Math.round(ts * (isPortrait ? 0.03 : 0.025))}px ${SANS}`;
    ctx.fillText("RECEIVED", col2X, row1Y + ts * 0.044);
    ctx.restore();

    const row2Y = Math.round(
      isPortrait ? row1Y + height * 0.11 : row1Y + height * 0.21
    );
    ctx.save();
    ctx.globalAlpha = alpha * stagger(210);
    ctx.fillStyle = HAIRLINE;
    ctx.fillRect(marginX, row2Y - height * 0.06, colW, 1);

    ctx.fillStyle = WHITE;
    ctx.font = `700 ${Math.round(ts * (isPortrait ? 0.068 : 0.058))}px ${SANS}`;
    ctx.fillText(convVal, marginX, row2Y);
    const convLblSz = fitSize(
      ctx,
      "CONVERSATIONS",
      colW * 0.48,
      Math.round(ts * (isPortrait ? 0.03 : 0.025)),
      Math.round(ts * 0.015),
      (sz) => `600 ${sz}px ${SANS}`
    );
    ctx.fillStyle = SILVER;
    ctx.font = `600 ${convLblSz}px ${SANS}`;
    ctx.fillText("CONVERSATIONS", marginX, row2Y + ts * 0.044);

    const chatSz = fitSize(
      ctx,
      topChat,
      colW * 0.47,
      Math.round(ts * (isPortrait ? 0.056 : 0.048)),
      Math.round(ts * 0.026),
      (sz) => `700 ${sz}px ${SANS}`
    );
    ctx.fillStyle = WHITE;
    ctx.font = `700 ${chatSz}px ${SANS}`;
    ctx.fillText(topChat, col2X, row2Y);
    ctx.fillStyle = SILVER;
    ctx.font = `600 ${convLblSz}px ${SANS}`;
    ctx.fillText("TOP CHAT", col2X, row2Y + ts * 0.044);
    ctx.restore();
  }

  // =========================================================================
  // SCENE 5: TOP SEARCHES
  // =========================================================================
  else if (chapterIdx === 5) {
    const srSlide = slides[5] ?? slides[0];
    const hY = drawChapterHeader(
      ctx,
      "05 · Discovery",
      "Top Searches",
      marginX,
      height,
      s,
      alpha
    );

    const { lead: totalSr, rest: totalSrLabel } = splitLead(srSlide.stat);
    const animSr = animateNumericText(totalSr, numT);
    const srBottomLabel = totalSrLabel || "Total searches";

    const listY = Math.round(hY + height * (isPortrait ? 0.075 : 0.11));
    if (srSlide.list?.length) {
      const items = srSlide.list.slice(0, 4);
      const stepY = Math.round(height * (isPortrait ? 0.08 : 0.115));
      const parsed = items.map((item) => {
        const m = item.match(/^(\d+\.)\s*(.+?)\s*\(([^)]+)\)$/);
        return {
          term: m ? m[2] : item,
          count: m ? m[3] : "",
        };
      });
      const restSz = parsed.slice(1).reduce((minSz, row) => {
        const fitted = fitSize(
          ctx,
          row.term,
          colW * 0.72,
          Math.round(ts * 0.038),
          Math.round(ts * 0.024),
          (sz) => `500 ${sz}px ${SANS}`
        );
        return Math.min(minSz, fitted);
      }, Math.round(ts * 0.038));

      parsed.forEach(({ term, count }, idx) => {
        const rev = stagger(idx * 75, 320);
        const ry = listY + idx * stepY;
        const isFirst = idx === 0;

        ctx.save();
        ctx.globalAlpha = alpha * rev;
        ctx.textAlign = "left";
        const termSz = isFirst
          ? fitSize(
              ctx,
              term,
              colW * 0.72,
              Math.round(ts * 0.052),
              Math.round(ts * 0.028),
              (sz) => `700 ${sz}px ${SANS}`
            )
          : restSz;
        ctx.fillStyle = isFirst ? WHITE : PLATINUM;
        ctx.font = `${isFirst ? 700 : 500} ${termSz}px ${SANS}`;
        ctx.fillText(term, marginX, ry);

        if (count) {
          ctx.textAlign = "right";
          ctx.fillStyle = isFirst ? WHITE : PLATINUM;
          ctx.font = `600 ${Math.round(ts * (isFirst ? 0.04 : 0.036))}px ${SANS}`;
          ctx.fillText(count, marginX + colW, ry);
        }
        ctx.fillStyle = HAIRLINE;
        ctx.fillRect(marginX, ry + stepY * 0.36, colW, 1);
        ctx.restore();
      });
    } else if (srSlide.stats?.length) {
      const cells = srSlide.stats.slice(0, 4);
      const slotW = colW * 0.46;
      const colOffsets = [0, colW * 0.54];
      const startY = Math.round(hY + height * (isPortrait ? 0.115 : 0.15));
      const rowGap = Math.round(height * (isPortrait ? 0.135 : 0.19));
      cells.forEach((c, idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const cx = marginX + colOffsets[col];
        const cy = startY + row * rowGap;
        const valSz = fitSize(
          ctx,
          c.value,
          slotW * 0.94,
          Math.round(ts * (isPortrait ? 0.092 : 0.066)),
          Math.round(ts * 0.04),
          (sz) => `700 ${sz}px ${SANS}`
        );
        const lblSz = fitSize(
          ctx,
          c.label.toUpperCase(),
          slotW * 0.94,
          Math.round(ts * (isPortrait ? 0.03 : 0.022)),
          Math.round(ts * 0.016),
          (sz) => `600 ${sz}px ${SANS}`
        );
        ctx.save();
        ctx.globalAlpha = alpha * stagger(idx * 70);
        ctx.textAlign = "left";
        ctx.fillStyle = WHITE;
        ctx.font = `700 ${valSz}px ${SANS}`;
        ctx.fillText(c.value, cx, cy);
        ctx.fillStyle = SILVER;
        ctx.font = `600 ${lblSz}px ${SANS}`;
        ctx.fillText(c.label.toUpperCase(), cx, cy + ts * 0.044);
        ctx.restore();
      });
    }

    const totY = Math.round(
      isPortrait ? hY + height * 0.43 : listY + Math.round(height * 0.52)
    );
    ctx.save();
    ctx.globalAlpha = alpha * stagger(180);
    ctx.fillStyle = HAIRLINE;
    ctx.fillRect(marginX, totY - height * 0.07, colW, 1);
    ctx.textAlign = "left";
    ctx.fillStyle = WHITE;
    ctx.font = `700 ${Math.round(ts * 0.078)}px ${SANS}`;
    ctx.fillText(animSr, marginX, totY);
    ctx.fillStyle = PLATINUM;
    ctx.font = `500 ${Math.round(ts * 0.034)}px ${SANS}`;
    ctx.fillText(srBottomLabel, marginX, totY + ts * 0.046);
    ctx.restore();
  }

  // =========================================================================
  // SCENE 6: IG CHARACTER (Left text, Right sculpture; uses actual persona title)
  // =========================================================================
  else if (chapterIdx === 6) {
    const charSlide = slides[6] ?? slides[0];
    const hY = drawChapterHeader(
      ctx,
      "06 · Identity",
      "Your IG Character",
      marginX,
      height,
      s,
      alpha,
      true
    );

    const personaName = charSlide.title || "Digital Explorer";
    // Keep 2 words on line 1 and remaining words on line 2 when 3+ words
    const words = personaName.trim().split(/\s+/);
    const nameLines =
      words.length >= 3
        ? [words.slice(0, 2).join(" "), words.slice(2).join(" ")]
        : words.length === 2
          ? [words[0], words[1]]
          : [personaName];

    const idealNameSz = Math.round(ts * (isPortrait ? 0.104 : 0.074));
    const nameSz = nameLines.reduce(
      (minSz, line) =>
        Math.min(
          minSz,
          fitSize(
            ctx,
            line,
            colW * 0.96,
            idealNameSz,
            Math.round(ts * 0.036),
            (sz) => `700 ${sz}px ${SANS}`
          )
        ),
      idealNameSz
    );

    const nameY = Math.round(
      hY + Math.max(height * (isPortrait ? 0.08 : 0.135), nameSz * 1.25)
    );
    ctx.textAlign = "left";
    ctx.fillStyle = WHITE;
    ctx.font = `700 ${nameSz}px ${SANS}`;
    nameLines.forEach((line, idx) => {
      ctx.fillText(line, marginX, nameY + idx * nameSz * 1.15);
    });

    const descY = Math.round(
      nameY + nameLines.length * nameSz * 1.15 + ts * (isPortrait ? 0.042 : 0.034)
    );
    const descSz = Math.round(ts * (isPortrait ? 0.04 : 0.031));
    ctx.font = `400 ${descSz}px ${SANS}`;
    const descLines = wrapText(ctx, charSlide.subtitle, colW).slice(0, 4);
    ctx.fillStyle = PLATINUM;
    descLines.forEach((line, idx) => {
      ctx.fillText(line, marginX, descY + idx * descSz * 1.36);
    });

    if (charSlide.stats?.length) {
      const traitY = Math.round(
        descY + descLines.length * descSz * 1.36 + ts * (isPortrait ? 0.05 : 0.058)
      );
      const isTallStory = height > width * 1.4;
      const traits = charSlide.stats.slice(0, 2);
      const rowStep = Math.round(
        ts * (isTallStory ? 0.14 : isPortrait ? 0.115 : 0.132)
      );
      const valIdeal = Math.round(ts * (isPortrait ? 0.052 : 0.044));

      ctx.save();
      ctx.globalAlpha = alpha * stagger(180);
      ctx.fillStyle = HAIRLINE;
      ctx.fillRect(marginX, traitY - ts * 0.045, colW, 1);

      traits.forEach((t, idx) => {
        const ry = traitY + ts * 0.015 + idx * rowStep;
        const valSz = fitSize(
          ctx,
          t.value,
          colW * 0.96,
          valIdeal,
          Math.round(ts * 0.026),
          (sz) => `700 ${sz}px ${SANS}`
        );
        ctx.textAlign = "left";
        ctx.fillStyle = WHITE;
        ctx.font = `700 ${valSz}px ${SANS}`;
        ctx.fillText(t.value, marginX, ry);

        ctx.fillStyle = SILVER;
        ctx.font = `600 ${Math.round(ts * (isPortrait ? 0.03 : 0.022))}px ${SANS}`;
        ctx.fillText(t.label.toUpperCase(), marginX, ry + ts * 0.044);
      });
      ctx.restore();
    }
  }

  // =========================================================================
  // SCENE 8: FINAL SUMMARY (Upper 64% grid, bottom 30% reserved for chrome base)
  // =========================================================================
  else {
    const sumSlide = slides[7] ?? slides[0];
    ctx.textAlign = "left";
    ctx.fillStyle = WHITE;
    ctx.font = `700 ${Math.round(ts * (isPortrait ? 0.082 : 0.072))}px ${SANS}`;
    ctx.fillText("That's a Wrap.", marginX, Math.round(height * 0.13));

    ctx.fillStyle = SILVER;
    ctx.font = `500 ${Math.round(ts * 0.03)}px ${SANS}`;
    ctx.fillText(
      `${userHandle}  ·  ${sumSlide.stat}`,
      marginX,
      Math.round(height * 0.19)
    );

    ctx.fillStyle = HAIRLINE;
    ctx.fillRect(marginX, Math.round(height * 0.23), contentW, 1);

    // 6-stat recap matching Universe & storyboard (Followers, Following, Likes, Saves, Messages, Searches)
    const recapCells = [
      slides[0]?.stats?.[0] ?? { value: "0", label: "Followers" },
      slides[1]?.stats?.[0] ?? { value: "0", label: "Following" },
      slides[0]?.stats?.[1] ?? { value: "0", label: "Likes" },
      slides[0]?.stats?.[3] ?? { value: "0", label: "Saved" },
      slides[0]?.stats?.[2] ?? { value: "0", label: "Messages" },
      sumSlide.stats?.[1] ?? { value: "0", label: "Searches" },
    ];

    const cols = isPortrait ? 2 : 3;
    const cellW = contentW / cols;
    const startY = Math.round(height * (isPortrait ? 0.335 : 0.355));
    const rowGap = Math.round(height * (isPortrait ? 0.145 : 0.19));

    recapCells.forEach((c, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const cx = marginX + col * cellW;
      const cy = startY + row * rowGap;
      const rev = stagger(idx * 55, 340);
      const valText = animateNumericText(c.value, numT);

      ctx.save();
      ctx.globalAlpha = alpha * rev;
      ctx.textAlign = "left";
      ctx.fillStyle = WHITE;
      ctx.font = `700 ${Math.round(ts * 0.078)}px ${SANS}`;
      ctx.fillText(valText, cx, cy);
      ctx.fillStyle = SILVER;
      ctx.font = `600 ${Math.round(ts * (isPortrait ? 0.03 : 0.026))}px ${SANS}`;
      ctx.fillText(c.label.toUpperCase(), cx, cy + ts * 0.044);
      ctx.restore();
    });
  }

  ctx.restore();
}

export function drawMercuryScene(
  ctx: CanvasRenderingContext2D,
  slides: WrappedSlide[],
  sceneIndex: number,
  p: number,
  width: number,
  height: number,
  isAnimated: boolean
): void {
  const s = Math.min(width, height);
  const isPortrait = height > s;

  // Derive absolute deterministic elapsedMs from (sceneIndex, p)
  const sc = MERCURY_SCENES[sceneIndex] ?? MERCURY_SCENES[0];
  const elapsedMs = sc.startMs + Math.max(0, Math.min(1, p)) * sc.durationMs;
  const elapsedSec = elapsedMs / 1000;

  // Unified transition state
  const tr = getMercuryTransitionState(elapsedMs, isAnimated);

  // 1) Pure black studio background
  ctx.fillStyle = BG;
  ctx.fillRect(0, 0, width, height);

  // 2) Render continuous Three.js liquid-chrome object
  const morph = computeMercuryMorphState(
    tr,
    width / Math.max(1, height),
    isAnimated
  );
  renderMercuryObjectToCanvas(ctx, width, height, morph, elapsedSec);

  // 3) Outgoing chapter text (fades out cleanly before morph completes)
  if (tr.outgoingScene !== null && tr.outgoingAlpha > 0.01) {
    drawChapterContent(
      ctx,
      slides,
      tr.outgoingScene,
      tr.outgoingAlpha,
      9999,
      width,
      height,
      s,
      isPortrait,
      false
    );
  }

  // 4) Incoming / current chapter text (fades in once new shape is recognizable)
  if (tr.incomingAlpha > 0.01) {
    drawChapterContent(
      ctx,
      slides,
      tr.incomingScene,
      tr.incomingAlpha,
      tr.chapterContentMs,
      width,
      height,
      s,
      isPortrait,
      isAnimated
    );
  }

  // 5) Persistent subtle bottom-center branding
  ctx.save();
  ctx.globalAlpha = 0.72;
  ctx.fillStyle = PLATINUM;
  ctx.font = `600 ${Math.round(Math.max(14, s * 0.015))}px ${SANS}`;
  ctx.textAlign = "center";
  ctx.fillText(
    "by InstaWrapped",
    width * 0.5,
    height - Math.round(height * 0.03)
  );
  ctx.restore();
}
