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
  alpha: number
): number {
  const isPortrait = height > s;
  const eyY = Math.round(height * 0.075);
  const hY = Math.round(eyY + Math.max(height * 0.056, s * 0.098));
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.textAlign = "left";
  ctx.fillStyle = SILVER;
  ctx.font = `600 ${Math.round(s * (isPortrait ? 0.032 : 0.026))}px ${SANS}`;
  ctx.fillText(eyebrow.toUpperCase(), x, eyY);

  ctx.fillStyle = WHITE;
  ctx.font = `700 ${Math.round(s * (isPortrait ? 0.076 : 0.066))}px ${SANS}`;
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
      Math.round(s * (isPortrait ? 0.076 : 0.068)),
      Math.round(s * 0.04),
      (sz) => `700 ${sz}px ${SANS}`
    );
    ctx.fillStyle = WHITE;
    ctx.font = `700 ${titleSz}px ${SANS}`;
    ctx.fillText(
      "INSTAGRAM WRAPPED",
      width * 0.5,
      height * (isPortrait ? 0.56 : 0.6)
    );

    ctx.fillStyle = HAIRLINE;
    const ruleW = Math.round(s * 0.14);
    ctx.fillRect(
      width * 0.5 - ruleW * 0.5,
      height * (isPortrait ? 0.61 : 0.655),
      ruleW,
      1
    );

    ctx.fillStyle = PLATINUM;
    ctx.font = `500 ${Math.round(s * 0.032)}px ${SANS}`;
    ctx.fillText(
      `YOUR ${yearLabel} IN MOTION`,
      width * 0.5,
      height * (isPortrait ? 0.665 : 0.72)
    );

    ctx.fillStyle = SILVER;
    ctx.font = `600 ${Math.round(s * 0.03)}px ${SANS}`;
    ctx.fillText(
      userHandle,
      width * 0.5,
      height * (isPortrait ? 0.73 : 0.79)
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

    const y1 = Math.round(hY + height * (isPortrait ? 0.1 : 0.15));
    ctx.textAlign = "left";
    ctx.fillStyle = WHITE;
    ctx.font = `700 ${Math.round(s * (isPortrait ? 0.128 : 0.12))}px ${SANS}`;
    ctx.fillText(animFollowers, marginX, y1);
    ctx.fillStyle = PLATINUM;
    ctx.font = `500 ${Math.round(s * 0.036)}px ${SANS}`;
    ctx.fillText("Followers", marginX, y1 + s * 0.052);

    const y2 = isPortrait
      ? Math.round(y1 + height * 0.125)
      : Math.round(y1 + height * 0.215);
    ctx.fillStyle = WHITE;
    ctx.font = `700 ${Math.round(s * (isPortrait ? 0.1 : 0.096))}px ${SANS}`;
    ctx.fillText(animFollowing, marginX, y2);
    ctx.fillStyle = PLATINUM;
    ctx.font = `500 ${Math.round(s * 0.036)}px ${SANS}`;
    ctx.fillText("Following", marginX, y2 + s * 0.048);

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
          ? slotLeft + slotW
          : slotLeft;
      ctx.save();
      ctx.globalAlpha = alpha * stagger(120 + idx * 70);
      ctx.textAlign = isMid ? "center" : isLast ? "right" : "left";
      ctx.fillStyle = WHITE;
      ctx.font = `700 ${Math.round(s * 0.06)}px ${SANS}`;
      ctx.fillText(c.value, textX, rowY);
      const lblSz = fitSize(
        ctx,
        c.label.toUpperCase(),
        slotW * 0.88,
        Math.round(s * 0.025),
        Math.round(s * 0.015),
        (sz) => `600 ${sz}px ${SANS}`
      );
      ctx.fillStyle = SILVER;
      ctx.font = `600 ${lblSz}px ${SANS}`;
      ctx.fillText(c.label.toUpperCase(), textX, rowY + s * 0.042);
      ctx.restore();
    });
  }

  // =========================================================================
  // SCENE 2: YOUR LIKES
  // =========================================================================
  else if (chapterIdx === 2) {
    const engSlide = slides[2] ?? slides[0];
    const hY = drawChapterHeader(
      ctx,
      "02 · Engagement",
      "Your Likes",
      marginX,
      height,
      s,
      alpha
    );

    const { lead: likesVal } = splitLead(engSlide.title);
    const animLikes = animateNumericText(likesVal, numT);

    const heroY = Math.round(
      isPortrait ? hY + height * 0.14 : hY + height * 0.195
    );
    ctx.textAlign = "left";
    ctx.fillStyle = WHITE;
    ctx.font = `700 ${Math.round(s * (isPortrait ? 0.148 : 0.145))}px ${SANS}`;
    ctx.fillText(animLikes, marginX, heroY);
    ctx.fillStyle = PLATINUM;
    ctx.font = `500 ${Math.round(s * 0.038)}px ${SANS}`;
    ctx.fillText("Likes given", marginX, heroY + s * 0.056);

    const commentCell = engSlide.stats?.[2];
    if (commentCell) {
      const subY = Math.round(
        isPortrait ? heroY + height * 0.14 : heroY + height * 0.26
      );
      ctx.save();
      ctx.globalAlpha = alpha * stagger(140);
      ctx.fillStyle = HAIRLINE;
      ctx.fillRect(marginX, subY - height * 0.068, colW, 1);
      ctx.fillStyle = WHITE;
      ctx.font = `700 ${Math.round(s * 0.066)}px ${SANS}`;
      ctx.fillText(commentCell.value, marginX, subY);
      ctx.fillStyle = SILVER;
      ctx.font = `600 ${Math.round(s * 0.026)}px ${SANS}`;
      ctx.fillText(commentCell.label.toUpperCase(), marginX, subY + s * 0.044);
      ctx.restore();
    }
  }

  // =========================================================================
  // SCENE 3: SAVED POSTS (consistent left content, right sculpture)
  // =========================================================================
  else if (chapterIdx === 3) {
    const engSlide = slides[2] ?? slides[0];
    const hY = drawChapterHeader(
      ctx,
      "03 · Collection",
      "Saved Posts",
      marginX,
      height,
      s,
      alpha
    );

    const { lead: savedVal } = splitLead(engSlide.stat);
    const animSaved = animateNumericText(savedVal, numT);

    const heroY = Math.round(
      isPortrait ? hY + height * 0.14 : hY + height * 0.195
    );
    ctx.textAlign = "left";
    ctx.fillStyle = WHITE;
    ctx.font = `700 ${Math.round(s * (isPortrait ? 0.15 : 0.148))}px ${SANS}`;
    ctx.fillText(animSaved, marginX, heroY);
    ctx.fillStyle = PLATINUM;
    ctx.font = `500 ${Math.round(s * (isPortrait ? 0.042 : 0.038))}px ${SANS}`;
    ctx.fillText("Posts saved", marginX, heroY + s * 0.058);

    // Balance lower left area with Stories interaction stat
    const storiesCell = engSlide.stats?.[3];
    if (storiesCell) {
      const subY = Math.round(
        isPortrait ? heroY + height * 0.14 : heroY + height * 0.26
      );
      ctx.save();
      ctx.globalAlpha = alpha * stagger(120);
      ctx.fillStyle = HAIRLINE;
      ctx.fillRect(marginX, subY - height * 0.068, colW, 1);
      ctx.fillStyle = WHITE;
      ctx.font = `700 ${Math.round(s * (isPortrait ? 0.068 : 0.066))}px ${SANS}`;
      ctx.fillText(storiesCell.value, marginX, subY);
      ctx.fillStyle = SILVER;
      ctx.font = `600 ${Math.round(s * (isPortrait ? 0.028 : 0.026))}px ${SANS}`;
      ctx.fillText(storiesCell.label.toUpperCase(), marginX, subY + s * 0.044);
      ctx.restore();
    }
  }

  // =========================================================================
  // SCENE 4: TOP CREATORS
  // =========================================================================
  else if (chapterIdx === 4) {
    const crSlide = slides[4] ?? slides[0];
    const hY = drawChapterHeader(
      ctx,
      "04 · Favorites",
      "Top Creators",
      marginX,
      height,
      s,
      alpha
    );

    const listY = Math.round(hY + height * (isPortrait ? 0.08 : 0.13));
    if (crSlide.list?.length) {
      const items = crSlide.list.slice(0, 5);
      const stepY = Math.round(height * (isPortrait ? 0.072 : 0.128));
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
          Math.round(s * 0.04),
          Math.round(s * 0.026),
          (sz) => `500 ${sz}px ${SANS}`
        );
        return Math.min(minSz, fitted);
      }, Math.round(s * 0.04));

      parsed.forEach(({ rank, name, count }, idx) => {
        const rev = stagger(idx * 75, 320);
        const ry = listY + idx * stepY;
        const isFirst = idx === 0;

        ctx.save();
        ctx.globalAlpha = alpha * rev;
        ctx.textAlign = "left";
        ctx.fillStyle = isFirst ? WHITE : SILVER;
        ctx.font = `700 ${Math.round(s * (isFirst ? 0.042 : 0.034))}px ${SANS}`;
        ctx.fillText(rank, marginX, ry);

        const nameSz = isFirst
          ? fitSize(
              ctx,
              name,
              colW * 0.7,
              Math.round(s * 0.052),
              Math.round(s * 0.03),
              (sz) => `700 ${sz}px ${SANS}`
            )
          : restSz;
        ctx.fillStyle = isFirst ? WHITE : PLATINUM;
        ctx.font = `${isFirst ? 700 : 500} ${nameSz}px ${SANS}`;
        ctx.fillText(name, marginX + s * (isFirst ? 0.064 : 0.056), ry);

        if (count) {
          ctx.textAlign = "right";
          ctx.fillStyle = isFirst ? WHITE : PLATINUM;
          ctx.font = `700 ${Math.round(s * (isFirst ? 0.044 : 0.036))}px ${SANS}`;
          ctx.fillText(count, marginX + colW, ry);
        }

        ctx.fillStyle = HAIRLINE;
        ctx.fillRect(marginX, ry + stepY * 0.36, colW, 1);
        ctx.restore();
      });
    } else if (crSlide.stats?.length) {
      const cells = crSlide.stats.slice(0, 4);
      const cellW = colW / 2;
      cells.forEach((c, idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const cx = marginX + col * cellW;
        const cy = listY + row * Math.round(height * 0.15);
        ctx.save();
        ctx.globalAlpha = alpha * stagger(idx * 70);
        ctx.textAlign = "left";
        ctx.fillStyle = WHITE;
        ctx.font = `700 ${Math.round(s * 0.06)}px ${SANS}`;
        ctx.fillText(c.value, cx, cy);
        ctx.fillStyle = MUTED;
        ctx.font = `600 ${Math.round(s * 0.02)}px ${SANS}`;
        ctx.fillText(c.label.toUpperCase(), cx, cy + s * 0.04);
        ctx.restore();
      });
    }
  }

  // =========================================================================
  // SCENE 5: IN THE DMS
  // =========================================================================
  else if (chapterIdx === 5) {
    const dmSlide = slides[3] ?? slides[0];
    const hY = drawChapterHeader(
      ctx,
      "05 · Messages",
      "In the DMs",
      marginX,
      height,
      s,
      alpha
    );

    const { lead: totalMsgs } = splitLead(dmSlide.title);
    const animMsgs = animateNumericText(totalMsgs, numT);

    const heroY = Math.round(hY + height * (isPortrait ? 0.1 : 0.14));
    ctx.textAlign = "left";
    ctx.fillStyle = WHITE;
    ctx.font = `700 ${Math.round(s * (isPortrait ? 0.128 : 0.12))}px ${SANS}`;
    ctx.fillText(animMsgs, marginX, heroY);
    ctx.fillStyle = PLATINUM;
    ctx.font = `500 ${Math.round(s * 0.036)}px ${SANS}`;
    ctx.fillText("Messages", marginX, heroY + s * 0.052);

    const sentVal = dmSlide.stats?.[2]?.value ?? "0";
    const recvVal = dmSlide.stats?.[3]?.value ?? "0";
    const convVal = dmSlide.stats?.[0]?.value ?? "0";
    const topChat = dmSlide.stat.replace(/^Top Chat:\s*/i, "");

    const row1Y = Math.round(heroY + height * (isPortrait ? 0.115 : 0.18));
    const col2X = marginX + colW * 0.53;
    ctx.save();
    ctx.globalAlpha = alpha * stagger(110);
    ctx.fillStyle = WHITE;
    ctx.font = `700 ${Math.round(s * 0.066)}px ${SANS}`;
    ctx.fillText(sentVal, marginX, row1Y);
    ctx.fillStyle = SILVER;
    ctx.font = `600 ${Math.round(s * 0.025)}px ${SANS}`;
    ctx.fillText("SENT", marginX, row1Y + s * 0.042);

    ctx.fillStyle = WHITE;
    ctx.font = `700 ${Math.round(s * 0.066)}px ${SANS}`;
    ctx.fillText(recvVal, col2X, row1Y);
    ctx.fillStyle = SILVER;
    ctx.font = `600 ${Math.round(s * 0.025)}px ${SANS}`;
    ctx.fillText("RECEIVED", col2X, row1Y + s * 0.042);
    ctx.restore();

    const row2Y = Math.round(
      isPortrait ? row1Y + height * 0.11 : row1Y + height * 0.21
    );
    ctx.save();
    ctx.globalAlpha = alpha * stagger(210);
    ctx.fillStyle = HAIRLINE;
    ctx.fillRect(marginX, row2Y - height * 0.06, colW, 1);

    ctx.fillStyle = WHITE;
    ctx.font = `700 ${Math.round(s * 0.058)}px ${SANS}`;
    ctx.fillText(convVal, marginX, row2Y);
    const convLblSz = fitSize(
      ctx,
      "CONVERSATIONS",
      colW * 0.48,
      Math.round(s * 0.025),
      Math.round(s * 0.015),
      (sz) => `600 ${sz}px ${SANS}`
    );
    ctx.fillStyle = SILVER;
    ctx.font = `600 ${convLblSz}px ${SANS}`;
    ctx.fillText("CONVERSATIONS", marginX, row2Y + s * 0.042);

    const chatSz = fitSize(
      ctx,
      topChat,
      colW * 0.47,
      Math.round(s * 0.048),
      Math.round(s * 0.026),
      (sz) => `700 ${sz}px ${SANS}`
    );
    ctx.fillStyle = WHITE;
    ctx.font = `700 ${chatSz}px ${SANS}`;
    ctx.fillText(topChat, col2X, row2Y);
    ctx.fillStyle = SILVER;
    ctx.font = `600 ${convLblSz}px ${SANS}`;
    ctx.fillText("TOP CHAT", col2X, row2Y + s * 0.042);
    ctx.restore();
  }

  // =========================================================================
  // SCENE 6: TOP SEARCHES
  // =========================================================================
  else if (chapterIdx === 6) {
    const srSlide = slides[5] ?? slides[0];
    const hY = drawChapterHeader(
      ctx,
      "06 · Discovery",
      "Top Searches",
      marginX,
      height,
      s,
      alpha
    );

    const { lead: totalSr } = splitLead(srSlide.stat);
    const animSr = animateNumericText(totalSr, numT);

    const listY = Math.round(hY + height * (isPortrait ? 0.075 : 0.11));
    if (srSlide.list?.length) {
      const items = srSlide.list.slice(0, 4);
      const stepY = Math.round(height * (isPortrait ? 0.07 : 0.115));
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
          Math.round(s * 0.038),
          Math.round(s * 0.024),
          (sz) => `500 ${sz}px ${SANS}`
        );
        return Math.min(minSz, fitted);
      }, Math.round(s * 0.038));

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
              Math.round(s * 0.052),
              Math.round(s * 0.028),
              (sz) => `700 ${sz}px ${SANS}`
            )
          : restSz;
        ctx.fillStyle = isFirst ? WHITE : PLATINUM;
        ctx.font = `${isFirst ? 700 : 500} ${termSz}px ${SANS}`;
        ctx.fillText(term, marginX, ry);

        if (count) {
          ctx.textAlign = "right";
          ctx.fillStyle = isFirst ? WHITE : PLATINUM;
          ctx.font = `600 ${Math.round(s * (isFirst ? 0.04 : 0.036))}px ${SANS}`;
          ctx.fillText(count, marginX + colW, ry);
        }
        ctx.fillStyle = HAIRLINE;
        ctx.fillRect(marginX, ry + stepY * 0.36, colW, 1);
        ctx.restore();
      });
    } else if (srSlide.stats?.length) {
      const cells = srSlide.stats.slice(0, 4);
      const cellW = colW / 2;
      cells.forEach((c, idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const cx = marginX + col * cellW;
        const cy = listY + row * Math.round(height * 0.14);
        ctx.save();
        ctx.globalAlpha = alpha * stagger(idx * 70);
        ctx.textAlign = "left";
        ctx.fillStyle = WHITE;
        ctx.font = `700 ${Math.round(s * 0.058)}px ${SANS}`;
        ctx.fillText(c.value, cx, cy);
        ctx.fillStyle = MUTED;
        ctx.font = `600 ${Math.round(s * 0.02)}px ${SANS}`;
        ctx.fillText(c.label.toUpperCase(), cx, cy + s * 0.038);
        ctx.restore();
      });
    }

    const totY = Math.round(
      isPortrait ? hY + height * 0.41 : listY + Math.round(height * 0.52)
    );
    ctx.save();
    ctx.globalAlpha = alpha * stagger(180);
    ctx.textAlign = "left";
    ctx.fillStyle = WHITE;
    ctx.font = `700 ${Math.round(s * 0.078)}px ${SANS}`;
    ctx.fillText(animSr, marginX, totY);
    ctx.fillStyle = PLATINUM;
    ctx.font = `500 ${Math.round(s * 0.034)}px ${SANS}`;
    ctx.fillText("Total searches", marginX, totY + s * 0.046);
    ctx.restore();
  }

  // =========================================================================
  // SCENE 7: IG CHARACTER (Left text, Right sculpture; uses actual persona title)
  // =========================================================================
  else if (chapterIdx === 7) {
    const charSlide = slides[6] ?? slides[0];
    const hY = drawChapterHeader(
      ctx,
      "07 · Identity",
      "Your IG Character",
      marginX,
      height,
      s,
      alpha
    );

    const personaName = charSlide.title || "Digital Explorer";
    // Keep hero personality name crisp across max 2 lines
    const idealNameSz = Math.round(s * (isPortrait ? 0.092 : 0.06));
    const longestWord = personaName
      .split(/\s+/)
      .reduce((a, b) => (a.length >= b.length ? a : b), "");
    const nameSz = fitSize(
      ctx,
      longestWord,
      colW * 0.96,
      idealNameSz,
      Math.round(s * 0.04),
      (sz) => `700 ${sz}px ${SANS}`
    );
    ctx.font = `700 ${nameSz}px ${SANS}`;
    const nameLines = wrapText(ctx, personaName, colW).slice(0, 3);

    const nameY = Math.round(
      hY + Math.max(height * (isPortrait ? 0.095 : 0.135), nameSz * 1.35)
    );
    ctx.textAlign = "left";
    ctx.fillStyle = WHITE;
    ctx.font = `700 ${nameSz}px ${SANS}`;
    nameLines.forEach((line, idx) => {
      ctx.fillText(line, marginX, nameY + idx * nameSz * 1.15);
    });

    const descY = Math.round(
      nameY + nameLines.length * nameSz * 1.15 + s * (isPortrait ? 0.042 : 0.036)
    );
    const descSz = Math.round(s * (isPortrait ? 0.042 : 0.034));
    ctx.font = `400 ${descSz}px ${SANS}`;
    const descLines = wrapText(ctx, charSlide.subtitle, colW).slice(0, 3);
    ctx.fillStyle = PLATINUM;
    descLines.forEach((line, idx) => {
      ctx.fillText(line, marginX, descY + idx * descSz * 1.38);
    });

    if (charSlide.stats?.length) {
      const minTraitY = descY + descLines.length * descSz * 1.38 + s * (isPortrait ? 0.068 : 0.06);
      const traitY = Math.round(
        isPortrait ? minTraitY : Math.max(minTraitY, height * 0.79)
      );
      const traits = charSlide.stats.slice(0, 2);
      const cellW = colW / Math.max(1, traits.length);
      ctx.save();
      ctx.globalAlpha = alpha * stagger(180);
      ctx.fillStyle = HAIRLINE;
      ctx.fillRect(marginX, traitY - s * 0.045, colW, 1);

      traits.forEach((t, idx) => {
        const tx = marginX + idx * cellW;
        const valSz = fitSize(
          ctx,
          t.value,
          cellW * 0.92,
          Math.round(s * (isPortrait ? 0.046 : 0.038)),
          Math.round(s * 0.024),
          (sz) => `700 ${sz}px ${SANS}`
        );
        ctx.fillStyle = WHITE;
        ctx.font = `700 ${valSz}px ${SANS}`;
        ctx.fillText(t.value, tx, traitY + s * 0.006);

        ctx.fillStyle = SILVER;
        ctx.font = `600 ${Math.round(s * (isPortrait ? 0.026 : 0.022))}px ${SANS}`;
        ctx.fillText(t.label.toUpperCase(), tx, traitY + s * 0.044);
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
    ctx.font = `700 ${Math.round(s * (isPortrait ? 0.082 : 0.072))}px ${SANS}`;
    ctx.fillText("That's a Wrap.", marginX, Math.round(height * 0.13));

    ctx.fillStyle = SILVER;
    ctx.font = `500 ${Math.round(s * 0.03)}px ${SANS}`;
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
    const startY = Math.round(height * (isPortrait ? 0.315 : 0.355));
    const rowGap = Math.round(height * (isPortrait ? 0.12 : 0.19));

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
      ctx.font = `700 ${Math.round(s * (isPortrait ? 0.078 : 0.078))}px ${SANS}`;
      ctx.fillText(valText, cx, cy);
      ctx.fillStyle = SILVER;
      ctx.font = `600 ${Math.round(s * 0.026)}px ${SANS}`;
      ctx.fillText(c.label.toUpperCase(), cx, cy + s * 0.044);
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
  const morph = computeMercuryMorphState(tr, isPortrait, isAnimated);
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
