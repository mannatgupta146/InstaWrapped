import type { WrappedSlide } from "../mediaExport";
import {
  animateNumericText,
  easeOutCubic,
  segmentProgress,
  wrapText,
} from "../cosmic/types";
import { computeMercuryMorphState } from "./morphing";
import { renderMercuryObjectToCanvas } from "./renderer";
import { MERCURY_SCENES } from "./timeline";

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
  const eyY = Math.round(height * 0.08);
  const hY = Math.round(eyY + Math.max(height * 0.056, s * 0.088));
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.textAlign = "left";
  ctx.fillStyle = SILVER;
  ctx.font = `600 ${Math.round(s * 0.022)}px ${SANS}`;
  ctx.fillText(eyebrow.toUpperCase(), x, eyY);

  ctx.fillStyle = WHITE;
  ctx.font = `700 ${Math.round(s * 0.056)}px ${SANS}`;
  ctx.fillText(title, x, hY);
  ctx.restore();
  return hY;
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
  const isPortrait = height > width;
  const marginX = Math.round(width * 0.075);
  const contentW = width - marginX * 2;
  const enter = (start: number, end: number) =>
    isAnimated ? easeOutCubic(segmentProgress(p, start, end)) : 1;

  // Compute total elapsed seconds for continuous liquid shimmer
  let elapsedAcc = 0;
  for (let i = 0; i < sceneIndex && i < MERCURY_SCENES.length; i++) {
    elapsedAcc += MERCURY_SCENES[i].durationMs;
  }
  const curDur = MERCURY_SCENES[sceneIndex]?.durationMs ?? 4000;
  const elapsedSec = (elapsedAcc + p * curDur) / 1000;

  // 1) Pure black studio background
  ctx.fillStyle = BG;
  ctx.fillRect(0, 0, width, height);

  // 2) Render continuous Three.js liquid-chrome object
  const morph = computeMercuryMorphState(sceneIndex, p, isPortrait, isAnimated);
  renderMercuryObjectToCanvas(ctx, width, height, morph, elapsedSec);

  const userHandle = slides[0]?.title ?? "@wrapped";
  const yearMatch = slides[0]?.eyebrow?.match(/\b(20\d\d)\b/);
  const yearLabel = yearMatch ? yearMatch[1] : `${new Date().getFullYear()}`;

  // =========================================================================
  // SCENE 0 (00–04s): OPENING — Sphere -> Ribbon -> Title
  // =========================================================================
  if (sceneIndex === 0) {
    const rev = enter(0.42, 0.85);
    ctx.save();
    ctx.globalAlpha = rev;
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
    ctx.restore();
  }

  // =========================================================================
  // SCENE 1 (04–08s): YOUR CIRCLE — Ribbon -> Silhouettes + Relationship stats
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
      enter(0.05, 0.28)
    );

    const colW = isPortrait ? contentW : contentW * 0.54;
    const { lead: followersVal } = splitLead(circleSlide.title);
    const animFollowers = isAnimated
      ? animateNumericText(followersVal, enter(0.2, 0.62))
      : followersVal;
    const followingVal = circleSlide.stats?.[0]?.value ?? "0";
    const animFollowing = isAnimated
      ? animateNumericText(followingVal, enter(0.28, 0.68))
      : followingVal;

    const y1 = Math.round(hY + height * (isPortrait ? 0.12 : 0.14));
    ctx.save();
    ctx.globalAlpha = enter(0.18, 0.42);
    ctx.textAlign = "left";
    ctx.fillStyle = WHITE;
    ctx.font = `700 ${Math.round(s * (isPortrait ? 0.118 : 0.108))}px ${SANS}`;
    ctx.fillText(animFollowers, marginX, y1);
    ctx.fillStyle = SILVER;
    ctx.font = `500 ${Math.round(s * 0.03)}px ${SANS}`;
    ctx.fillText("Followers", marginX, y1 + s * 0.048);

    const y2 = isPortrait
      ? Math.round(y1 + height * 0.14)
      : Math.round(y1 + height * 0.21);
    ctx.fillStyle = WHITE;
    ctx.font = `700 ${Math.round(s * (isPortrait ? 0.092 : 0.088))}px ${SANS}`;
    ctx.fillText(animFollowing, marginX, y2);
    ctx.fillStyle = SILVER;
    ctx.font = `500 ${Math.round(s * 0.03)}px ${SANS}`;
    ctx.fillText("Following", marginX, y2 + s * 0.046);
    ctx.restore();

    // Supporting breakdown: Mutuals, Non-Mutuals, Fans
    const rest = circleSlide.stats?.slice(1, 4) ?? [];
    const rowY = isPortrait ? Math.round(height * 0.8) : Math.round(height * 0.82);
    const cellW = colW / Math.max(1, rest.length);
    rest.forEach((c, idx) => {
      const cx = marginX + idx * cellW;
      ctx.save();
      ctx.globalAlpha = enter(0.35 + idx * 0.08, 0.6 + idx * 0.08);
      ctx.textAlign = "left";
      ctx.fillStyle = PLATINUM;
      ctx.font = `700 ${Math.round(s * 0.052)}px ${SANS}`;
      ctx.fillText(c.value, cx, rowY);
      ctx.fillStyle = MUTED;
      ctx.font = `600 ${Math.round(s * 0.02)}px ${SANS}`;
      ctx.fillText(c.label.toUpperCase(), cx, rowY + s * 0.038);
      ctx.restore();
    });
  }

  // =========================================================================
  // SCENE 2 (08–12s): LIKES — Silhouettes melt -> Heart + Likes & Engagement
  // =========================================================================
  else if (sceneIndex === 2) {
    const engSlide = slides[2] ?? slides[0];
    const hY = drawChapterHeader(
      ctx,
      "02 · Engagement",
      "Your Likes",
      marginX,
      height,
      s,
      enter(0.05, 0.28)
    );

    const { lead: likesVal } = splitLead(engSlide.title);
    const animLikes = isAnimated
      ? animateNumericText(likesVal, enter(0.22, 0.64))
      : likesVal;

    const heroY = Math.round(
      isPortrait ? height * 0.66 : hY + height * 0.24
    );
    ctx.save();
    ctx.globalAlpha = enter(0.2, 0.44);
    ctx.textAlign = "left";
    ctx.fillStyle = WHITE;
    ctx.font = `700 ${Math.round(s * (isPortrait ? 0.135 : 0.125))}px ${SANS}`;
    ctx.fillText(animLikes, marginX, heroY);
    ctx.fillStyle = SILVER;
    ctx.font = `500 ${Math.round(s * 0.032)}px ${SANS}`;
    ctx.fillText("Likes given", marginX, heroY + s * 0.052);
    ctx.restore();

    // Supporting engagement: Comments & Stories
    const extra = engSlide.stats?.slice(2, 4) ?? [];
    const subY = Math.round(heroY + height * (isPortrait ? 0.13 : 0.2));
    const colW = (isPortrait ? contentW : contentW * 0.52) / Math.max(1, extra.length);
    extra.forEach((c, idx) => {
      const cx = marginX + idx * colW;
      ctx.save();
      ctx.globalAlpha = enter(0.4 + idx * 0.1, 0.66 + idx * 0.1);
      ctx.textAlign = "left";
      ctx.fillStyle = PLATINUM;
      ctx.font = `700 ${Math.round(s * 0.056)}px ${SANS}`;
      ctx.fillText(c.value, cx, subY);
      ctx.fillStyle = MUTED;
      ctx.font = `600 ${Math.round(s * 0.02)}px ${SANS}`;
      ctx.fillText(c.label.toUpperCase(), cx, subY + s * 0.038);
      ctx.restore();
    });
  }

  // =========================================================================
  // SCENE 3 (12–15s): SAVES — Heart folds -> Bookmark + Saved Posts
  // =========================================================================
  else if (sceneIndex === 3) {
    const engSlide = slides[2] ?? slides[0];
    const hY = drawChapterHeader(
      ctx,
      "03 · Collection",
      "Saved Posts",
      marginX,
      height,
      s,
      enter(0.05, 0.3)
    );

    const { lead: savedVal } = splitLead(engSlide.stat);
    const animSaved = isAnimated
      ? animateNumericText(savedVal, enter(0.22, 0.68))
      : savedVal;

    const textX = isPortrait ? marginX : marginX + contentW * 0.46;
    const heroY = Math.round(isPortrait ? height * 0.68 : hY + height * 0.26);

    ctx.save();
    ctx.globalAlpha = enter(0.2, 0.45);
    ctx.textAlign = "left";
    ctx.fillStyle = WHITE;
    ctx.font = `700 ${Math.round(s * (isPortrait ? 0.135 : 0.125))}px ${SANS}`;
    ctx.fillText(animSaved, textX, heroY);
    ctx.fillStyle = SILVER;
    ctx.font = `500 ${Math.round(s * 0.032)}px ${SANS}`;
    ctx.fillText("Posts saved", textX, heroY + s * 0.052);
    ctx.restore();
  }

  // =========================================================================
  // SCENE 4 (15–20s): TOP CREATORS — Bookmark melts -> Crown + Rankings
  // =========================================================================
  else if (sceneIndex === 4) {
    const crSlide = slides[4] ?? slides[0];
    const hY = drawChapterHeader(
      ctx,
      "04 · Favorites",
      "Top Creators",
      marginX,
      height,
      s,
      enter(0.04, 0.24)
    );

    const listW = isPortrait ? contentW : contentW * 0.54;
    const listY = Math.round(hY + height * (isPortrait ? 0.09 : 0.12));

    if (crSlide.list?.length) {
      const items = crSlide.list.slice(0, 5);
      const stepY = Math.round(height * (isPortrait ? 0.088 : 0.12));
      items.forEach((item, idx) => {
        const rev = enter(0.16 + idx * 0.08, 0.42 + idx * 0.08);
        const ry = listY + idx * stepY;
        const m = item.match(/^(\d+\.)\s*(.+?)\s*\(([^)]+)\)$/);
        const rank = m ? m[1] : `${idx + 1}.`;
        const name = m ? m[2] : item;
        const count = m ? m[3] : "";
        const isFirst = idx === 0;

        ctx.save();
        ctx.globalAlpha = rev;
        ctx.textAlign = "left";
        ctx.fillStyle = isFirst ? WHITE : MUTED;
        ctx.font = `700 ${Math.round(s * (isFirst ? 0.038 : 0.03))}px ${SANS}`;
        ctx.fillText(rank, marginX, ry);

        const nameSz = fitSize(
          ctx,
          name,
          listW * 0.64,
          Math.round(s * (isFirst ? 0.048 : 0.036)),
          Math.round(s * 0.024),
          (sz) => `${isFirst ? 700 : 500} ${sz}px ${SANS}`
        );
        ctx.fillStyle = isFirst ? WHITE : PLATINUM;
        ctx.font = `${isFirst ? 700 : 500} ${nameSz}px ${SANS}`;
        ctx.fillText(name, marginX + s * 0.072, ry);

        if (count) {
          ctx.textAlign = "right";
          ctx.fillStyle = isFirst ? WHITE : SILVER;
          ctx.font = `700 ${Math.round(s * (isFirst ? 0.04 : 0.032))}px ${SANS}`;
          ctx.fillText(count, marginX + listW, ry);
        }

        ctx.fillStyle = HAIRLINE;
        ctx.fillRect(marginX, ry + stepY * 0.38, listW, 1);
        ctx.restore();
      });
    } else if (crSlide.stats?.length) {
      const cells = crSlide.stats.slice(0, 4);
      const colW = listW / 2;
      cells.forEach((c, idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const cx = marginX + col * colW;
        const cy = listY + row * Math.round(height * 0.16);
        ctx.save();
        ctx.globalAlpha = enter(0.2 + idx * 0.08, 0.45 + idx * 0.08);
        ctx.textAlign = "left";
        ctx.fillStyle = WHITE;
        ctx.font = `700 ${Math.round(s * 0.064)}px ${SANS}`;
        ctx.fillText(c.value, cx, cy);
        ctx.fillStyle = MUTED;
        ctx.font = `600 ${Math.round(s * 0.022)}px ${SANS}`;
        ctx.fillText(c.label.toUpperCase(), cx, cy + s * 0.042);
        ctx.restore();
      });
    }
  }

  // =========================================================================
  // SCENE 5 (20–25s): IN THE DMS — Crown folds -> Paper Plane + Messaging
  // =========================================================================
  else if (sceneIndex === 5) {
    const dmSlide = slides[3] ?? slides[0];
    const hY = drawChapterHeader(
      ctx,
      "05 · Messages",
      "In the DMs",
      marginX,
      height,
      s,
      enter(0.04, 0.24)
    );

    const panelW = isPortrait ? contentW : contentW * 0.54;
    const { lead: totalMsgs } = splitLead(dmSlide.title);
    const animMsgs = isAnimated
      ? animateNumericText(totalMsgs, enter(0.18, 0.58))
      : totalMsgs;

    const heroY = Math.round(hY + height * (isPortrait ? 0.12 : 0.14));
    ctx.save();
    ctx.globalAlpha = enter(0.14, 0.36);
    ctx.textAlign = "left";
    ctx.fillStyle = WHITE;
    ctx.font = `700 ${Math.round(s * (isPortrait ? 0.118 : 0.108))}px ${SANS}`;
    ctx.fillText(animMsgs, marginX, heroY);
    ctx.fillStyle = SILVER;
    ctx.font = `500 ${Math.round(s * 0.03)}px ${SANS}`;
    ctx.fillText("Messages", marginX, heroY + s * 0.048);
    ctx.restore();

    const sentVal = dmSlide.stats?.[2]?.value ?? "0";
    const recvVal = dmSlide.stats?.[3]?.value ?? "0";
    const convVal = dmSlide.stats?.[0]?.value ?? "0";
    const topChat = dmSlide.stat.replace(/^Top Chat:\s*/i, "");

    const row1Y = Math.round(heroY + height * (isPortrait ? 0.12 : 0.17));
    ctx.save();
    ctx.globalAlpha = enter(0.28, 0.54);
    ctx.textAlign = "left";
    ctx.fillStyle = PLATINUM;
    ctx.font = `700 ${Math.round(s * 0.058)}px ${SANS}`;
    ctx.fillText(sentVal, marginX, row1Y);
    ctx.fillStyle = MUTED;
    ctx.font = `600 ${Math.round(s * 0.02)}px ${SANS}`;
    ctx.fillText("SENT", marginX, row1Y + s * 0.038);

    const col2X = marginX + panelW * 0.5;
    ctx.fillStyle = PLATINUM;
    ctx.font = `700 ${Math.round(s * 0.058)}px ${SANS}`;
    ctx.fillText(recvVal, col2X, row1Y);
    ctx.fillStyle = MUTED;
    ctx.font = `600 ${Math.round(s * 0.02)}px ${SANS}`;
    ctx.fillText("RECEIVED", col2X, row1Y + s * 0.038);
    ctx.restore();

    const row2Y = Math.round(row1Y + height * (isPortrait ? 0.11 : 0.17));
    ctx.save();
    ctx.globalAlpha = enter(0.42, 0.68);
    ctx.fillStyle = HAIRLINE;
    ctx.fillRect(marginX, row2Y - height * 0.05, panelW, 1);

    ctx.textAlign = "left";
    ctx.fillStyle = WHITE;
    ctx.font = `700 ${Math.round(s * 0.05)}px ${SANS}`;
    ctx.fillText(convVal, marginX, row2Y);
    ctx.fillStyle = MUTED;
    ctx.font = `600 ${Math.round(s * 0.02)}px ${SANS}`;
    ctx.fillText("CONVERSATIONS", marginX, row2Y + s * 0.038);

    const chatSz = fitSize(
      ctx,
      topChat,
      panelW * 0.52,
      Math.round(s * 0.044),
      Math.round(s * 0.024),
      (sz) => `700 ${sz}px ${SANS}`
    );
    ctx.fillStyle = WHITE;
    ctx.font = `700 ${chatSz}px ${SANS}`;
    ctx.fillText(topChat, col2X, row2Y);
    ctx.fillStyle = MUTED;
    ctx.font = `600 ${Math.round(s * 0.02)}px ${SANS}`;
    ctx.fillText("TOP CHAT", col2X, row2Y + s * 0.038);
    ctx.restore();
  }

  // =========================================================================
  // SCENE 6 (25–29s): TOP SEARCHES — Paper Plane -> Magnifier + Searches
  // =========================================================================
  else if (sceneIndex === 6) {
    const srSlide = slides[5] ?? slides[0];
    const hY = drawChapterHeader(
      ctx,
      "06 · Discovery",
      "Top Searches",
      marginX,
      height,
      s,
      enter(0.04, 0.24)
    );

    const listW = isPortrait ? contentW : contentW * 0.54;
    const { lead: totalSr } = splitLead(srSlide.stat);
    const animSr = isAnimated
      ? animateNumericText(totalSr, enter(0.16, 0.52))
      : totalSr;

    const listY = Math.round(hY + height * (isPortrait ? 0.08 : 0.11));
    if (srSlide.list?.length) {
      const items = srSlide.list.slice(0, 4);
      const stepY = Math.round(height * (isPortrait ? 0.086 : 0.118));
      items.forEach((item, idx) => {
        const rev = enter(0.2 + idx * 0.08, 0.45 + idx * 0.08);
        const ry = listY + idx * stepY;
        const m = item.match(/^(\d+\.)\s*(.+?)\s*\(([^)]+)\)$/);
        const term = m ? m[2] : item;
        const count = m ? m[3] : "";
        const isFirst = idx === 0;

        ctx.save();
        ctx.globalAlpha = rev;
        ctx.textAlign = "left";
        const termSz = fitSize(
          ctx,
          term,
          listW * 0.72,
          Math.round(s * (isFirst ? 0.048 : 0.036)),
          Math.round(s * 0.024),
          (sz) => `${isFirst ? 700 : 500} ${sz}px ${SANS}`
        );
        ctx.fillStyle = isFirst ? WHITE : PLATINUM;
        ctx.font = `${isFirst ? 700 : 500} ${termSz}px ${SANS}`;
        ctx.fillText(term, marginX, ry);

        if (count) {
          ctx.textAlign = "right";
          ctx.fillStyle = SILVER;
          ctx.font = `600 ${Math.round(s * 0.032)}px ${SANS}`;
          ctx.fillText(count, marginX + listW, ry);
        }
        ctx.fillStyle = HAIRLINE;
        ctx.fillRect(marginX, ry + stepY * 0.38, listW, 1);
        ctx.restore();
      });
    } else if (srSlide.stats?.length) {
      const cells = srSlide.stats.slice(0, 4);
      const colW = listW / 2;
      cells.forEach((c, idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const cx = marginX + col * colW;
        const cy = listY + row * Math.round(height * 0.15);
        ctx.save();
        ctx.globalAlpha = enter(0.2 + idx * 0.08, 0.45 + idx * 0.08);
        ctx.textAlign = "left";
        ctx.fillStyle = WHITE;
        ctx.font = `700 ${Math.round(s * 0.06)}px ${SANS}`;
        ctx.fillText(c.value, cx, cy);
        ctx.fillStyle = MUTED;
        ctx.font = `600 ${Math.round(s * 0.02)}px ${SANS}`;
        ctx.fillText(c.label.toUpperCase(), cx, cy + s * 0.038);
        ctx.restore();
      });
    }

    const totY = Math.round(
      isPortrait ? height * 0.56 : listY + Math.round(height * 0.52)
    );
    ctx.save();
    ctx.globalAlpha = enter(0.35, 0.65);
    ctx.textAlign = "left";
    ctx.fillStyle = WHITE;
    ctx.font = `700 ${Math.round(s * 0.072)}px ${SANS}`;
    ctx.fillText(animSr, marginX, totY);
    ctx.fillStyle = SILVER;
    ctx.font = `500 ${Math.round(s * 0.028)}px ${SANS}`;
    ctx.fillText("Total searches", marginX, totY + s * 0.042);
    ctx.restore();
  }

  // =========================================================================
  // SCENE 7 (29–34s): IG CHARACTER — Abstract Sculpture + Actual Personality
  // =========================================================================
  else if (sceneIndex === 7) {
    const charSlide = slides[6] ?? slides[0];
    const textX = isPortrait ? marginX : marginX + contentW * 0.44;
    const textW = isPortrait ? contentW : contentW * 0.56;

    const hY = drawChapterHeader(
      ctx,
      "07 · Identity",
      "Your IG Character",
      textX,
      height,
      s,
      enter(0.04, 0.24)
    );

    const personaName = charSlide.stat || "Digital Explorer";
    const nameSz = fitSize(
      ctx,
      personaName,
      textW,
      Math.round(s * (isPortrait ? 0.088 : 0.078)),
      Math.round(s * 0.042),
      (sz) => `700 ${sz}px ${SANS}`
    );
    ctx.font = `700 ${nameSz}px ${SANS}`;
    const nameLines = wrapText(ctx, personaName, textW).slice(0, 3);

    const nameY = Math.round(hY + height * (isPortrait ? 0.08 : 0.12));
    ctx.save();
    ctx.globalAlpha = enter(0.16, 0.42);
    ctx.textAlign = "left";
    ctx.fillStyle = WHITE;
    ctx.font = `700 ${nameSz}px ${SANS}`;
    nameLines.forEach((line, idx) => {
      ctx.fillText(line, textX, nameY + idx * nameSz * 1.12);
    });

    const descY = Math.round(nameY + nameLines.length * nameSz * 1.12 + s * 0.04);
    const descSz = Math.round(s * 0.03);
    ctx.font = `400 ${descSz}px ${SANS}`;
    const descLines = wrapText(ctx, charSlide.subtitle, textW).slice(0, 3);
    ctx.fillStyle = PLATINUM;
    ctx.font = `400 ${descSz}px ${SANS}`;
    descLines.forEach((line, idx) => {
      ctx.fillText(line, textX, descY + idx * descSz * 1.38);
    });

    if (charSlide.stats?.length) {
      const traitY = Math.round(descY + descLines.length * descSz * 1.38 + s * 0.055);
      const traits = charSlide.stats.slice(0, 3).map((t) => `${t.label}: ${t.value}`);
      ctx.fillStyle = SILVER;
      ctx.font = `600 ${Math.round(s * 0.025)}px ${SANS}`;
      ctx.fillText(traits.join("   ·   "), textX, traitY);
    }
    ctx.restore();
  }

  // =========================================================================
  // SCENE 8 (34–38s): FINAL SUMMARY — Camera -> Flowing Chrome Base + Grid
  // =========================================================================
  else {
    const sumSlide = slides[7] ?? slides[0];
    const headerRev = enter(0.38, 0.65);

    ctx.save();
    ctx.globalAlpha = headerRev;
    ctx.textAlign = "left";
    ctx.fillStyle = WHITE;
    ctx.font = `700 ${Math.round(s * (isPortrait ? 0.088 : 0.076))}px ${SANS}`;
    ctx.fillText("That's a Wrap.", marginX, Math.round(height * 0.145));

    ctx.fillStyle = SILVER;
    ctx.font = `500 ${Math.round(s * 0.032)}px ${SANS}`;
    ctx.fillText(
      `${userHandle}  ·  ${sumSlide.stat}`,
      marginX,
      Math.round(height * 0.21)
    );

    ctx.fillStyle = HAIRLINE;
    ctx.fillRect(marginX, Math.round(height * 0.255), contentW, 1);
    ctx.restore();

    if (sumSlide.stats?.length) {
      const cells = sumSlide.stats.slice(0, 6);
      const cols = isPortrait ? 2 : 3;
      const colW = contentW / cols;
      const startY = Math.round(height * (isPortrait ? 0.36 : 0.39));
      const rowGap = Math.round(height * (isPortrait ? 0.13 : 0.21));

      cells.forEach((c, idx) => {
        const col = idx % cols;
        const row = Math.floor(idx / cols);
        const cx = marginX + col * colW;
        const cy = startY + row * rowGap;
        const rev = enter(0.45 + idx * 0.05, 0.72 + idx * 0.05);
        const valText = isAnimated ? animateNumericText(c.value, rev) : c.value;

        ctx.save();
        ctx.globalAlpha = rev;
        ctx.textAlign = "left";
        ctx.fillStyle = WHITE;
        ctx.font = `700 ${Math.round(s * (isPortrait ? 0.076 : 0.074))}px ${SANS}`;
        ctx.fillText(valText, cx, cy);
        ctx.fillStyle = MUTED;
        ctx.font = `600 ${Math.round(s * 0.02)}px ${SANS}`;
        ctx.fillText(c.label.toUpperCase(), cx, cy + s * 0.042);
        ctx.restore();
      });
    }
  }

  // Persistent subtle bottom-center branding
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
