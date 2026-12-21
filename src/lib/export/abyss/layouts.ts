import type { WrappedSlide } from "../mediaExport";
import { drawAbyssOceanBackdrop } from "./oceanRenderer";
import {
  ABYSS_CHAPTERS,
  ABYSS_TOTAL_MS,
  easeOutCubic,
  getAbyssTransition,
  segmentProgress,
} from "./timeline";

const SANS =
  '-apple-system, BlinkMacSystemFont, "Segoe UI", Inter, Roboto, sans-serif';
const WHITE = "#f4fbff";
const MUTED = "rgba(182, 218, 232, 0.82)";
const SUBTLE = "rgba(140, 186, 206, 0.65)";
const ACCENT = "#7dd3fc";
const LINE = "rgba(165, 224, 245, 0.2)";

function splitLead(text: string): { lead: string; rest: string } {
  const m = text.match(/^([\d,.]+[KMB]?)\s+(.+)$/i);
  if (!m) return { lead: text, rest: "" };
  return { lead: m[1], rest: m[2] };
}

function animateNumericText(raw: string, progress: number): string {
  const p = Math.max(0, Math.min(1, progress));
  const m = raw.match(/^([\d,]+(?:\.\d+)?)(.*)$/);
  if (!m) return raw;
  const numStr = m[1].replace(/,/g, "");
  const suffix = m[2] ?? "";
  const target = parseFloat(numStr);
  if (!Number.isFinite(target)) return raw;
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

function drawChapterHeader(
  ctx: CanvasRenderingContext2D,
  eyebrow: string,
  title: string,
  x: number,
  height: number,
  s: number,
  alpha: number
): number {
  const ebY = Math.round(height * 0.088);
  const ebSz = Math.round(Math.max(13, s * 0.022));
  const titleSz = Math.round(s * 0.068);
  const titleY = Math.round(ebY + ebSz * 1.15 + titleSz * 0.92);

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.textAlign = "left";
  ctx.fillStyle = ACCENT;
  ctx.font = `700 ${ebSz}px ${SANS}`;
  ctx.fillText(eyebrow.toUpperCase(), x, ebY);

  ctx.fillStyle = WHITE;
  ctx.font = `800 ${titleSz}px ${SANS}`;
  ctx.fillText(title, x, titleY);
  ctx.restore();

  return titleY;
}

function drawExplorationHud(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  s: number,
  sceneIndex: number,
  p: number,
  isAnimated: boolean
) {
  const ch = ABYSS_CHAPTERS[sceneIndex] ?? ABYSS_CHAPTERS[0];
  const depthM = Math.round(
    ch.depthStartM +
      (ch.depthEndM - ch.depthStartM) * (isAnimated ? p : 0.6)
  );
  const hudSz = Math.round(Math.max(11, s * 0.017));
  const marginX = Math.round(width * 0.07);
  const hudY = Math.round(height * 0.088);

  ctx.save();
  ctx.globalAlpha = 0.72;
  ctx.textAlign = "right";
  ctx.fillStyle = MUTED;
  ctx.font = `600 ${hudSz}px ${SANS}`;
  ctx.fillText(`DEPTH ${depthM}M  ·  ${ch.name.toUpperCase()}`, width - marginX, hudY);

  // Minimal exploration progress bar at very bottom
  const globalP = isAnimated
    ? (ch.startMs + p * (ch.endMs - ch.startMs)) / ABYSS_TOTAL_MS
    : (sceneIndex + 0.6) / ABYSS_CHAPTERS.length;
  const barW = Math.round(width * 0.24);
  const barX = (width - barW) * 0.5;
  const barY = Math.round(height * 0.942);
  ctx.fillStyle = "rgba(165, 224, 245, 0.2)";
  ctx.fillRect(barX, barY, barW, 2);
  ctx.fillStyle = ACCENT;
  ctx.fillRect(barX, barY, Math.round(barW * Math.max(0, Math.min(1, globalP))), 2);
  ctx.restore();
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
  const depthM =
    ch.depthStartM +
    (ch.depthEndM - ch.depthStartM) * (isAnimated ? p : 0.58);

  // 1. Continuous 3D Ocean + Creatures + Boids Backdrop
  drawAbyssOceanBackdrop(ctx, width, height, sceneIndex, p, depthM, timeMs);

  const isPortrait = height > width;
  const s = Math.min(width, height);
  const marginX = Math.round(width * 0.07);
  const contentW = isPortrait ? width - marginX * 2 : Math.round(width * 0.5);

  const trans = getAbyssTransition(sceneIndex, p, isAnimated);
  const enter = (a: number, b: number) =>
    isAnimated
      ? Math.min(trans.outOpacity, easeOutCubic(segmentProgress(p, a, b)))
      : 1;

  // =========================================================================
  // SCENE 0 (0–3s): OPENING — Sunlit Ocean Surface Descent
  // =========================================================================
  if (sceneIndex === 0) {
    const introSlide = slides[0];
    const cx = width * 0.5;
    const yearMatch = introSlide?.eyebrow.match(/\b(20\d{2})\b/);
    const yearLabel = yearMatch ? yearMatch[1] : `${new Date().getFullYear()}`;

    ctx.save();
    ctx.textAlign = "center";
    ctx.globalAlpha = trans.combinedOpacity;

    const titleSz = Math.round(s * (isPortrait ? 0.11 : 0.125));
    const titleY = Math.round(height * 0.46);
    ctx.fillStyle = WHITE;
    ctx.font = `800 ${titleSz}px ${SANS}`;
    ctx.fillText("InstaWrapped", cx, titleY);

    ctx.fillStyle = ACCENT;
    ctx.font = `600 ${Math.round(s * 0.036)}px ${SANS}`;
    ctx.fillText(
      `${introSlide?.title ?? "@user"}  ·  ${yearLabel}`,
      cx,
      titleY + Math.round(s * 0.068)
    );

    ctx.fillStyle = MUTED;
    ctx.font = `500 ${Math.round(s * 0.024)}px ${SANS}`;
    ctx.fillText(
      "BENEATH THE SURFACE",
      cx,
      titleY - titleSz * 0.92
    );
    ctx.restore();
  }

  // =========================================================================
  // SCENE 1 (3–7s): YOUR CIRCLE — Pelagic Fish School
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
      enter(0.06, 0.22)
    );

    const { lead: rawFollowers } = splitLead(circleSlide.title);
    const animFollowers = isAnimated
      ? animateNumericText(rawFollowers, enter(0.12, 0.42))
      : rawFollowers;
    const followingVal = circleSlide.stats?.[0]?.value ?? "0";
    const animFollowing = isAnimated
      ? animateNumericText(followingVal, enter(0.16, 0.46))
      : followingVal;

    const heroY = Math.round(hY + height * (isPortrait ? 0.12 : 0.16));
    const numSz = Math.round(s * (isPortrait ? 0.115 : 0.11));

    ctx.save();
    ctx.globalAlpha = enter(0.1, 0.28);
    ctx.textAlign = "left";
    ctx.fillStyle = WHITE;
    ctx.font = `800 ${numSz}px ${SANS}`;
    ctx.fillText(animFollowers, marginX, heroY);
    ctx.fillStyle = MUTED;
    ctx.font = `500 ${Math.round(s * 0.032)}px ${SANS}`;
    ctx.fillText("Followers", marginX, heroY + s * 0.048);

    const col2X = marginX + contentW * 0.5;
    ctx.fillStyle = WHITE;
    ctx.font = `800 ${numSz}px ${SANS}`;
    ctx.fillText(animFollowing, col2X, heroY);
    ctx.fillStyle = MUTED;
    ctx.font = `500 ${Math.round(s * 0.032)}px ${SANS}`;
    ctx.fillText("Following", col2X, heroY + s * 0.048);
    ctx.restore();

    const subStats = circleSlide.stats?.slice(1, 4) ?? [];
    if (subStats.length) {
      const botY = Math.round(heroY + height * (isPortrait ? 0.18 : 0.22));
      ctx.save();
      ctx.globalAlpha = enter(0.24, 0.46);
      ctx.fillStyle = LINE;
      ctx.fillRect(marginX, botY - height * 0.055, contentW * 0.94, 1);

      const stepW = (contentW * 0.96) / subStats.length;
      subStats.forEach((st, idx) => {
        const cx = marginX + idx * stepW;
        ctx.fillStyle = WHITE;
        ctx.font = `700 ${Math.round(s * 0.055)}px ${SANS}`;
        ctx.fillText(st.value, cx, botY);
        ctx.fillStyle = SUBTLE;
        ctx.font = `600 ${Math.round(s * 0.022)}px ${SANS}`;
        ctx.fillText(st.label.toUpperCase(), cx, botY + s * 0.038);
      });
      ctx.restore();
    }
  }

  // =========================================================================
  // SCENE 2 (7–12s): LIKES & SAVES — Sea Turtle & Coral Reef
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
      enter(0.06, 0.22)
    );

    const { lead: rawLikes } = splitLead(engSlide.title);
    const { lead: rawSaved } = splitLead(engSlide.stat);
    const animLikes = isAnimated
      ? animateNumericText(rawLikes, enter(0.12, 0.42))
      : rawLikes;
    const animSaved = isAnimated
      ? animateNumericText(rawSaved, enter(0.18, 0.48))
      : rawSaved;

    const y1 = Math.round(hY + height * (isPortrait ? 0.12 : 0.16));
    const y2 = Math.round(y1 + height * (isPortrait ? 0.14 : 0.18));

    ctx.save();
    ctx.globalAlpha = enter(0.1, 0.28);
    ctx.textAlign = "left";
    ctx.fillStyle = WHITE;
    ctx.font = `800 ${Math.round(s * 0.11)}px ${SANS}`;
    ctx.fillText(animLikes, marginX, y1);
    ctx.fillStyle = MUTED;
    ctx.font = `500 ${Math.round(s * 0.032)}px ${SANS}`;
    ctx.fillText("Posts liked", marginX, y1 + s * 0.048);

    ctx.fillStyle = WHITE;
    ctx.font = `800 ${Math.round(s * 0.1)}px ${SANS}`;
    ctx.fillText(animSaved, marginX, y2);
    ctx.fillStyle = MUTED;
    ctx.font = `500 ${Math.round(s * 0.032)}px ${SANS}`;
    ctx.fillText("Posts saved", marginX, y2 + s * 0.048);
    ctx.restore();

    const extraStats = engSlide.stats?.slice(2, 4) ?? [];
    if (extraStats.length) {
      const botY = Math.round(y2 + height * (isPortrait ? 0.14 : 0.18));
      ctx.save();
      ctx.globalAlpha = enter(0.28, 0.5);
      ctx.fillStyle = LINE;
      ctx.fillRect(marginX, botY - height * 0.05, contentW * 0.9, 1);
      extraStats.forEach((st, idx) => {
        const cx = marginX + idx * (contentW * 0.48);
        ctx.fillStyle = WHITE;
        ctx.font = `700 ${Math.round(s * 0.056)}px ${SANS}`;
        ctx.fillText(st.value, cx, botY);
        ctx.fillStyle = SUBTLE;
        ctx.font = `600 ${Math.round(s * 0.022)}px ${SANS}`;
        ctx.fillText(st.label.toUpperCase(), cx, botY + s * 0.038);
      });
      ctx.restore();
    }
  }

  // =========================================================================
  // SCENE 3 (12–17s): TOP CREATORS — Humpback Whale
  // =========================================================================
  else if (sceneIndex === 3) {
    const crSlide = slides[4] ?? slides[0];
    const hY = drawChapterHeader(
      ctx,
      "03 · Favorites",
      "Top Creators",
      marginX,
      height,
      s,
      enter(0.06, 0.22)
    );

    const heroY = Math.round(hY + height * (isPortrait ? 0.08 : 0.11));
    ctx.save();
    ctx.globalAlpha = enter(0.1, 0.3);
    ctx.textAlign = "left";
    ctx.fillStyle = ACCENT;
    ctx.font = `700 ${Math.round(s * 0.026)}px ${SANS}`;
    ctx.fillText("#1 CREATOR", marginX, heroY);

    const topSz = fitSize(
      ctx,
      crSlide.title,
      contentW * 0.95,
      Math.round(s * 0.068),
      Math.round(s * 0.036),
      (sz) => `800 ${sz}px ${SANS}`
    );
    ctx.fillStyle = WHITE;
    ctx.font = `800 ${topSz}px ${SANS}`;
    ctx.fillText(crSlide.title, marginX, heroY + topSz * 1.15);

    ctx.fillStyle = MUTED;
    ctx.font = `600 ${Math.round(s * 0.034)}px ${SANS}`;
    ctx.fillText(crSlide.stat, marginX, heroY + topSz * 1.15 + s * 0.048);
    ctx.restore();

    const listStartY = Math.round(heroY + topSzOrFallback(s) + height * 0.14);
    if (crSlide.list?.length && crSlide.list.length > 1) {
      const items = crSlide.list.slice(1, 5);
      const parsed = items.map((item, idx) => {
        const m = item.match(/^(\d+\.)\s*(.+?)\s*\(([^)]+)\)$/);
        return {
          rank: m ? m[1] : `${idx + 2}.`,
          name: m ? m[2] : item,
          count: m ? m[3] : "",
        };
      });
      const rowSz = Math.round(s * 0.034);
      const stepY = Math.round(height * (isPortrait ? 0.072 : 0.095));

      ctx.save();
      ctx.font = `600 ${rowSz}px ${SANS}`;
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
              (k) => `600 ${k}px ${SANS}`
            )
          ),
        rowSz
      );
      ctx.restore();

      parsed.forEach(({ rank, name, count }, idx) => {
        const ry = listStartY + idx * stepY;
        ctx.save();
        ctx.globalAlpha = enter(0.2 + idx * 0.06, 0.42 + idx * 0.06);
        ctx.textAlign = "left";
        ctx.fillStyle = ACCENT;
        ctx.font = `700 ${rowSz}px ${SANS}`;
        ctx.fillText(rank, marginX, ry);

        ctx.fillStyle = WHITE;
        ctx.font = `600 ${uniformNameSz}px ${SANS}`;
        ctx.fillText(name, marginX + s * 0.07, ry);

        if (count) {
          ctx.textAlign = "right";
          ctx.fillStyle = MUTED;
          ctx.font = `600 ${rowSz}px ${SANS}`;
          ctx.fillText(count, marginX + contentW, ry);
        }
        ctx.fillStyle = LINE;
        ctx.fillRect(marginX, ry + stepY * 0.38, contentW, 1);
        ctx.restore();
      });
    } else if (crSlide.stats?.length) {
      const cells = crSlide.stats.slice(0, 4);
      const colW = contentW / 2;
      const rowGap = Math.round(height * (isPortrait ? 0.12 : 0.15));
      cells.forEach((c, idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const cx = marginX + col * colW;
        const cy = listStartY + row * rowGap;
        ctx.save();
        ctx.globalAlpha = enter(0.2 + idx * 0.06, 0.42 + idx * 0.06);
        ctx.textAlign = "left";
        ctx.fillStyle = WHITE;
        ctx.font = `700 ${Math.round(s * 0.062)}px ${SANS}`;
        ctx.fillText(c.value, cx, cy);
        ctx.fillStyle = SUBTLE;
        ctx.font = `600 ${Math.round(s * 0.022)}px ${SANS}`;
        ctx.fillText(c.label.toUpperCase(), cx, cy + s * 0.038);
        ctx.restore();
      });
    }
  }

  // =========================================================================
  // SCENE 4 (17–22s): IN THE DMs — Dolphins & Acoustic Waves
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
      enter(0.06, 0.22)
    );

    const { lead: rawMsgs } = splitLead(dmSlide.title);
    const animMsgs = isAnimated
      ? animateNumericText(rawMsgs, enter(0.12, 0.42))
      : rawMsgs;
    const heroY = Math.round(hY + height * (isPortrait ? 0.11 : 0.15));

    ctx.save();
    ctx.globalAlpha = enter(0.1, 0.28);
    ctx.textAlign = "left";
    ctx.fillStyle = WHITE;
    ctx.font = `800 ${Math.round(s * 0.115)}px ${SANS}`;
    ctx.fillText(animMsgs, marginX, heroY);
    ctx.fillStyle = MUTED;
    ctx.font = `500 ${Math.round(s * 0.032)}px ${SANS}`;
    ctx.fillText("Messages", marginX, heroY + s * 0.048);
    ctx.restore();

    const sentVal = dmSlide.stats?.[2]?.value ?? "0";
    const recvVal = dmSlide.stats?.[3]?.value ?? "0";
    const convVal = dmSlide.stats?.[0]?.value ?? "0";
    const topChat = dmSlide.stat.replace(/^Top Chat:\s*/i, "");

    const row1Y = Math.round(heroY + height * (isPortrait ? 0.14 : 0.18));
    const row2Y = Math.round(row1Y + height * (isPortrait ? 0.13 : 0.16));

    ctx.save();
    ctx.globalAlpha = enter(0.22, 0.46);
    ctx.textAlign = "left";

    // Sent / Received
    ctx.fillStyle = WHITE;
    ctx.font = `700 ${Math.round(s * 0.062)}px ${SANS}`;
    ctx.fillText(sentVal, marginX, row1Y);
    ctx.fillStyle = SUBTLE;
    ctx.font = `600 ${Math.round(s * 0.022)}px ${SANS}`;
    ctx.fillText("SENT", marginX, row1Y + s * 0.038);

    const c2x = marginX + contentW * 0.48;
    ctx.fillStyle = WHITE;
    ctx.font = `700 ${Math.round(s * 0.062)}px ${SANS}`;
    ctx.fillText(recvVal, c2x, row1Y);
    ctx.fillStyle = SUBTLE;
    ctx.font = `600 ${Math.round(s * 0.022)}px ${SANS}`;
    ctx.fillText("RECEIVED", c2x, row1Y + s * 0.038);

    // Conversations / Top Chat
    ctx.fillStyle = LINE;
    ctx.fillRect(marginX, row2Y - height * 0.055, contentW * 0.94, 1);

    ctx.fillStyle = WHITE;
    ctx.font = `700 ${Math.round(s * 0.054)}px ${SANS}`;
    ctx.fillText(convVal, marginX, row2Y);
    ctx.fillStyle = SUBTLE;
    ctx.font = `600 ${Math.round(s * 0.022)}px ${SANS}`;
    ctx.fillText("CONVERSATIONS", marginX, row2Y + s * 0.038);

    const chatSz = fitSize(
      ctx,
      topChat,
      contentW * 0.5,
      Math.round(s * 0.044),
      Math.round(s * 0.028),
      (sz) => `700 ${sz}px ${SANS}`
    );
    ctx.fillStyle = ACCENT;
    ctx.font = `700 ${chatSz}px ${SANS}`;
    ctx.fillText(topChat, c2x, row2Y);
    ctx.fillStyle = SUBTLE;
    ctx.font = `600 ${Math.round(s * 0.022)}px ${SANS}`;
    ctx.fillText(
      /^Top Chat:/i.test(dmSlide.stat) ? "TOP CHAT" : "ACTIVE INBOX",
      c2x,
      row2Y + s * 0.038
    );
    ctx.restore();
  }

  // =========================================================================
  // SCENE 5 (22–27s): TOP SEARCHES — Underwater Cave & Sonar
  // =========================================================================
  else if (sceneIndex === 5) {
    const srSlide = slides[5] ?? slides[0];
    const hY = drawChapterHeader(
      ctx,
      "05 · Discovery",
      "Top Searches",
      marginX,
      height,
      s,
      enter(0.06, 0.22)
    );

    const { lead: rawTotal, rest: totalLbl } = splitLead(srSlide.stat);
    const animTotal = isAnimated
      ? animateNumericText(rawTotal, enter(0.12, 0.42))
      : rawTotal;
    const heroY = Math.round(hY + height * (isPortrait ? 0.1 : 0.14));

    ctx.save();
    ctx.globalAlpha = enter(0.1, 0.28);
    ctx.textAlign = "left";
    ctx.fillStyle = WHITE;
    ctx.font = `800 ${Math.round(s * 0.105)}px ${SANS}`;
    ctx.fillText(animTotal, marginX, heroY);
    ctx.fillStyle = MUTED;
    ctx.font = `500 ${Math.round(s * 0.032)}px ${SANS}`;
    ctx.fillText(totalLbl || "Total Searches", marginX, heroY + s * 0.046);
    ctx.restore();

    const listY = Math.round(heroY + height * (isPortrait ? 0.12 : 0.16));
    if (srSlide.list?.length) {
      const stepY = Math.round(height * (isPortrait ? 0.072 : 0.095));
      srSlide.list.slice(0, 5).forEach((item, idx) => {
        const ry = listY + idx * stepY;
        const m = item.match(/^(\d+\.)\s*(.+?)\s*\(([^)]+)\)$/);
        const rank = m ? m[1] : `${idx + 1}.`;
        const term = m ? m[2] : item;
        const count = m ? m[3] : "";

        ctx.save();
        ctx.globalAlpha = enter(0.18 + idx * 0.06, 0.4 + idx * 0.06);
        ctx.textAlign = "left";
        ctx.fillStyle = idx === 0 ? ACCENT : SUBTLE;
        ctx.font = `700 ${Math.round(s * 0.032)}px ${SANS}`;
        ctx.fillText(rank, marginX, ry);

        const termSz = fitSize(
          ctx,
          term,
          contentW * 0.66,
          Math.round(s * (idx === 0 ? 0.042 : 0.034)),
          Math.round(s * 0.025),
          (sz) => `${idx === 0 ? 700 : 500} ${sz}px ${SANS}`
        );
        ctx.fillStyle = WHITE;
        ctx.font = `${idx === 0 ? 700 : 500} ${termSz}px ${SANS}`;
        ctx.fillText(term, marginX + s * 0.07, ry);

        if (count) {
          ctx.textAlign = "right";
          ctx.fillStyle = MUTED;
          ctx.font = `600 ${Math.round(s * 0.032)}px ${SANS}`;
          ctx.fillText(count, marginX + contentW, ry);
        }
        ctx.fillStyle = LINE;
        ctx.fillRect(marginX, ry + stepY * 0.38, contentW, 1);
        ctx.restore();
      });
    } else if (srSlide.stats?.length) {
      const cells = srSlide.stats.slice(0, 4);
      const colW = contentW / 2;
      const rowGap = Math.round(height * (isPortrait ? 0.12 : 0.155));
      cells.forEach((c, idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const cx = marginX + col * colW;
        const cy = listY + row * rowGap;
        ctx.save();
        ctx.globalAlpha = enter(0.2 + idx * 0.06, 0.42 + idx * 0.06);
        ctx.textAlign = "left";
        ctx.fillStyle = WHITE;
        ctx.font = `700 ${Math.round(s * 0.062)}px ${SANS}`;
        ctx.fillText(c.value, cx, cy);
        ctx.fillStyle = SUBTLE;
        ctx.font = `600 ${Math.round(s * 0.022)}px ${SANS}`;
        ctx.fillText(c.label.toUpperCase(), cx, cy + s * 0.038);
        ctx.restore();
      });
    }
  }

  // =========================================================================
  // SCENE 6 (27–32s): IG CHARACTER — Manta Ray & Open Abyss
  // =========================================================================
  else if (sceneIndex === 6) {
    const charSlide = slides[6] ?? slides[0];
    const ebY = Math.round(height * 0.088);
    ctx.save();
    ctx.globalAlpha = enter(0.06, 0.22);
    ctx.textAlign = "left";
    ctx.fillStyle = ACCENT;
    ctx.font = `700 ${Math.round(Math.max(13, s * 0.022))}px ${SANS}`;
    ctx.fillText("06 · YOUR IG CHARACTER", marginX, ebY);

    const pSz = Math.round(s * (isPortrait ? 0.095 : 0.082));
    const titleY = Math.round(ebY + height * 0.09);
    ctx.fillStyle = WHITE;
    ctx.font = `800 ${pSz}px ${SANS}`;
    const pLines = wrapText(ctx, charSlide.title, contentW);
    pLines.slice(0, 3).forEach((ln, i) => {
      ctx.fillText(ln, marginX, titleY + i * pSz * 1.12);
    });

    const afterTitleY = titleY + Math.min(3, pLines.length) * pSz * 1.12;
    const descSz = Math.round(s * 0.034);
    ctx.fillStyle = MUTED;
    ctx.font = `400 ${descSz}px ${SANS}`;
    const dLines = wrapText(ctx, charSlide.subtitle, contentW);
    dLines.slice(0, 4).forEach((ln, i) => {
      ctx.fillText(ln, marginX, afterTitleY + height * 0.03 + i * descSz * 1.45);
    });

    const afterDescY =
      afterTitleY + height * 0.03 + Math.min(4, dLines.length) * descSz * 1.45;
    if (charSlide.stats?.length) {
      const traitsY = Math.round(
        Math.max(height * (isPortrait ? 0.56 : 0.72), afterDescY + height * 0.09)
      );
      ctx.fillStyle = LINE;
      ctx.fillRect(marginX, traitsY - height * 0.048, contentW * 0.92, 1);
      charSlide.stats.slice(0, 2).forEach((c, idx) => {
        const cx = marginX + idx * (contentW * 0.5);
        ctx.fillStyle = WHITE;
        ctx.font = `700 ${Math.round(s * 0.052)}px ${SANS}`;
        ctx.fillText(c.value, cx, traitsY);
        ctx.fillStyle = SUBTLE;
        ctx.font = `600 ${Math.round(s * 0.022)}px ${SANS}`;
        ctx.fillText(c.label.toUpperCase(), cx, traitsY + s * 0.038);
      });
    }
    ctx.restore();
  }

  // =========================================================================
  // SCENE 7 (32–39s): FINAL SUMMARY — Sunlit Ascent
  // =========================================================================
  else {
    const sumSlide = slides[8] ?? slides[7] ?? slides[0];
    const introSlide = slides[0];
    const cx = width * 0.5;
    const gridW = isPortrait ? width - marginX * 2 : Math.round(width * 0.78);
    const gridLeft = Math.round((width - gridW) * 0.5);

    ctx.save();
    ctx.globalAlpha = enter(0.06, 0.24);
    ctx.textAlign = "center";
    ctx.fillStyle = WHITE;
    ctx.font = `800 ${Math.round(s * (isPortrait ? 0.088 : 0.08))}px ${SANS}`;
    ctx.fillText("That's a Wrap", cx, Math.round(height * 0.17));

    ctx.fillStyle = ACCENT;
    ctx.font = `600 ${Math.round(s * 0.034)}px ${SANS}`;
    ctx.fillText(
      `${introSlide?.title ?? "@user"}  ·  ${sumSlide.stat}`,
      cx,
      Math.round(height * 0.235)
    );
    ctx.restore();

    if (sumSlide.stats?.length) {
      const cells = sumSlide.stats.slice(0, 6);
      const cols = isPortrait ? 2 : 3;
      const colW = gridW / cols;
      const startY = Math.round(height * (isPortrait ? 0.37 : 0.41));
      const rowGap = Math.round(height * (isPortrait ? 0.17 : 0.23));

      cells.forEach((c, idx) => {
        const col = idx % cols;
        const row = Math.floor(idx / cols);
        const cellCx = gridLeft + col * colW + colW * 0.5;
        const cellCy = startY + row * rowGap;
        const val = isAnimated
          ? animateNumericText(c.value, enter(0.14 + idx * 0.04, 0.38 + idx * 0.04))
          : c.value;

        ctx.save();
        ctx.globalAlpha = enter(0.12 + idx * 0.04, 0.32 + idx * 0.04);
        ctx.textAlign = "center";
        ctx.fillStyle = WHITE;
        ctx.font = `800 ${Math.round(s * (isPortrait ? 0.068 : 0.064))}px ${SANS}`;
        ctx.fillText(val, cellCx, cellCy);
        ctx.fillStyle = MUTED;
        ctx.font = `600 ${Math.round(s * (isPortrait ? 0.022 : 0.021))}px ${SANS}`;
        ctx.fillText(c.label.toUpperCase(), cellCx, cellCy + s * 0.038);
        ctx.restore();
      });
    }
  }

  // Subtle exploration HUD + bottom branding
  drawExplorationHud(ctx, width, height, s, sceneIndex, p, isAnimated);

  ctx.save();
  ctx.globalAlpha = 0.65;
  ctx.textAlign = "center";
  ctx.fillStyle = MUTED;
  ctx.font = `600 ${Math.round(Math.max(12, s * 0.017))}px ${SANS}`;
  ctx.fillText("by InstaWrapped", width * 0.5, Math.round(height * 0.972));
  ctx.restore();
}

function topSzOrFallback(s: number): number {
  return Math.round(s * 0.085);
}
