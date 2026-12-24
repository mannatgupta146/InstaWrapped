import type { WrappedSlide } from "../mediaExport";
import { animateNumericText, easeOutCubic, wrapText } from "../cosmic/types";
import { renderVelocityToCanvas } from "./renderer";
import { getVelocityTransitionState, VELOCITY_SCENES } from "./timeline";

// Cohesive unified typography system across all 4 formats
const SANS =
  '"Inter", -apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI", Roboto, sans-serif';

const WHITE = "#ffffff";
const WARM_GOLD = "#fcd34d";
const MUTED = "rgba(255, 255, 255, 0.84)";
const HAIRLINE = "rgba(255, 255, 255, 0.26)";

interface ResponsiveLayout {
  format: "wide" | "square" | "portrait" | "tall";
  marginX: number;
  contentW: number;
  topY: number;
  headingSz: number;
  heroNumSz: number;
  leadTextSz: number;
  statValSz: number;
  statLblSz: number;
  listRowSz: number;
  bodySz: number;
  maxCols: number;
}

function resolveVelocityLayout(width: number, height: number): ResponsiveLayout {
  const aspect = width / height;
  const format: ResponsiveLayout["format"] =
    aspect > 1.15 ? "wide" : aspect >= 0.92 ? "square" : aspect >= 0.7 ? "portrait" : "tall";

  const marginX = Math.round(width * (format === "wide" ? 0.065 : 0.075));
  const contentW = width - marginX * 2;
  const h = height;

  // Size proportionally to canvas height & tune per aspect ratio (Wide, Square 1:1, Reel 4:5, Story 9:16)
  if (format === "wide") {
    return {
      format,
      marginX,
      contentW,
      topY: Math.round(h * 0.088),
      headingSz: Math.round(h * 0.028),
      heroNumSz: Math.round(h * 0.112),
      leadTextSz: Math.round(h * 0.076),
      statValSz: Math.round(h * 0.074),
      statLblSz: Math.round(h * 0.021),
      listRowSz: Math.round(h * 0.036),
      bodySz: Math.round(h * 0.032),
      maxCols: 4,
    };
  }
  if (format === "square") {
    return {
      format,
      marginX,
      contentW,
      topY: Math.round(h * 0.082),
      headingSz: Math.round(h * 0.028),
      heroNumSz: Math.round(h * 0.106),
      leadTextSz: Math.round(h * 0.074),
      statValSz: Math.round(h * 0.068),
      statLblSz: Math.round(h * 0.021),
      listRowSz: Math.round(h * 0.036),
      bodySz: Math.round(h * 0.033),
      maxCols: 2,
    };
  }
  if (format === "portrait") {
    return {
      format,
      marginX,
      contentW,
      topY: Math.round(h * 0.078),
      headingSz: Math.round(h * 0.026),
      heroNumSz: Math.round(h * 0.098),
      leadTextSz: Math.round(h * 0.068),
      statValSz: Math.round(h * 0.062),
      statLblSz: Math.round(h * 0.02),
      listRowSz: Math.round(h * 0.034),
      bodySz: Math.round(h * 0.03),
      maxCols: 2,
    };
  }
  // tall (Story 9:16)
  return {
    format,
    marginX,
    contentW,
    topY: Math.round(h * 0.084),
    headingSz: Math.round(h * 0.025),
    heroNumSz: Math.round(h * 0.088),
    leadTextSz: Math.round(h * 0.06),
    statValSz: Math.round(h * 0.058),
    statLblSz: Math.round(h * 0.0195),
    listRowSz: Math.round(h * 0.031),
    bodySz: Math.round(h * 0.027),
    maxCols: 2,
  };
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

function drawTopScrim(ctx: CanvasRenderingContext2D, width: number, height: number): void {
  const g = ctx.createLinearGradient(0, 0, 0, height * 0.46);
  g.addColorStop(0, "rgba(8, 12, 20, 0.56)");
  g.addColorStop(0.7, "rgba(8, 12, 20, 0.2)");
  g.addColorStop(1, "rgba(8, 12, 20, 0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, width, height * 0.46);
}

function applyTextShadow(ctx: CanvasRenderingContext2D): void {
  ctx.shadowColor = "rgba(0, 0, 0, 0.45)";
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 2;
}

function clearShadow(ctx: CanvasRenderingContext2D): void {
  ctx.shadowColor = "transparent";
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
}

function drawHeading(
  ctx: CanvasRenderingContext2D,
  title: string,
  x: number,
  y: number,
  sz: number,
  alpha: number,
  align: CanvasTextAlign = "left",
  maxW?: number
): number {
  ctx.save();
  ctx.globalAlpha = alpha;
  applyTextShadow(ctx);

  const fitted = fitSize(
    ctx,
    title,
    maxW ?? 9999,
    sz,
    Math.round(sz * 0.65),
    (k) => `600 ${k}px ${SANS}`
  );
  ctx.textAlign = align;
  ctx.fillStyle = MUTED;
  ctx.font = `600 ${fitted}px ${SANS}`;
  ctx.fillText(title, x, y);
  clearShadow(ctx);
  ctx.restore();
  return y + Math.round(sz * 1.45);
}

function drawResponsiveStats(
  ctx: CanvasRenderingContext2D,
  stats: Array<{ value: string; label: string }>,
  x: number,
  y: number,
  layout: ResponsiveLayout,
  alpha: number,
  isAnimated: boolean,
  progress: number
): void {
  const list = stats.slice(0, 6);
  if (list.length === 0) return;

  const cols =
    layout.format === "wide" ? Math.min(list.length, 4) : Math.min(list.length, 2);
  const colGap = Math.round(layout.contentW * (cols > 2 ? 0.03 : 0.05));
  const colW = (layout.contentW - colGap * (cols - 1)) / cols;
  const rowGap = Math.round(layout.statValSz * 1.78 + layout.statLblSz * 1.9);

  list.forEach((item, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const cx = x + col * (colW + colGap);
    const cy = y + row * rowGap;
    // Settle all canonical numbers cleanly by 35% of the chapter so numbers never drift mid-way
    const settleP = clamp01(progress / 0.35);
    const displayVal = isAnimated ? animateNumericText(item.value, settleP) : item.value;
    const fitted = fitSize(
      ctx,
      displayVal,
      colW - 6,
      layout.statValSz,
      Math.round(layout.statValSz * 0.56),
      (k) => `800 ${k}px ${SANS}`
    );
    const lblText = item.label.toUpperCase();
    const fittedLbl = fitSize(
      ctx,
      lblText,
      colW - 6,
      layout.statLblSz,
      Math.round(layout.statLblSz * 0.7),
      (k) => `600 ${k}px ${SANS}`
    );

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.textAlign = "left";
    applyTextShadow(ctx);
    ctx.fillStyle = WHITE;
    ctx.font = `800 ${fitted}px ${SANS}`;
    ctx.fillText(displayVal, cx, cy);

    ctx.fillStyle = MUTED;
    ctx.font = `600 ${fittedLbl}px ${SANS}`;
    ctx.fillText(lblText, cx, cy + Math.round(fittedLbl * 1.45));
    clearShadow(ctx);
    ctx.restore();
  });
}

function renderVelocitySceneContent(
  ctx: CanvasRenderingContext2D,
  sceneIdx: number,
  slides: WrappedSlide[],
  width: number,
  height: number,
  chapterContentMs: number,
  alpha: number,
  isAnimated: boolean
): void {
  if (alpha <= 0.01) return;
  const layout = resolveVelocityLayout(width, height);
  const sceneDef = VELOCITY_SCENES[sceneIdx] ?? VELOCITY_SCENES[0];
  const localP = clamp01(chapterContentMs / Math.max(1, sceneDef.durationMs));
  const enter = (a: number, b: number) =>
    isAnimated ? easeOutCubic(clamp01((localP - a) / Math.max(0.01, b - a))) : 1;

  const isWide = layout.format === "wide";
  const sceneId = sceneDef.id;

  // 00-04s: THE BEGINNING (Centered editorial welcome)
  if (sceneId === "beginning") {
    const intro = slides[0];
    const cx = width / 2;
    const hY = drawHeading(
      ctx,
      intro?.title ?? "Your Year on the Road",
      cx,
      layout.topY + Math.round(layout.headingSz * 0.55),
      layout.headingSz,
      alpha * enter(0.06, 0.25),
      "center",
      layout.contentW
    );
    const userText = intro?.stat ?? "";
    const userSz = fitSize(
      ctx,
      userText,
      layout.contentW,
      layout.heroNumSz,
      Math.round(layout.heroNumSz * 0.48),
      (k) => `800 ${k}px ${SANS}`
    );
    const statY = hY + Math.round(userSz * 0.96);
    ctx.save();
    ctx.globalAlpha = alpha * enter(0.18, 0.42);
    ctx.textAlign = "center";
    applyTextShadow(ctx);
    ctx.fillStyle = WARM_GOLD;
    ctx.font = `800 ${userSz}px ${SANS}`;
    ctx.fillText(userText, cx, statY);

    ctx.fillStyle = MUTED;
    ctx.font = `500 ${layout.bodySz}px ${SANS}`;
    const subLines = wrapText(ctx, intro?.subtitle ?? "", layout.contentW * 0.9).slice(0, 2);
    subLines.forEach((line, idx) => {
      ctx.fillText(line, cx, statY + Math.round(layout.bodySz * 1.48 * (idx + 1)));
    });
    clearShadow(ctx);
    ctx.restore();
    return;
  }

  // 04-08s: YOUR CIRCLE
  if (sceneId === "circle") {
    const circle = slides[1];
    const hY = drawHeading(
      ctx,
      "Your Circle",
      layout.marginX,
      layout.topY,
      layout.headingSz,
      alpha * enter(0.05, 0.22),
      "left",
      layout.contentW
    );
    drawResponsiveStats(
      ctx,
      circle?.stats ?? [],
      layout.marginX,
      hY + Math.round(layout.statValSz * 1.1),
      layout,
      alpha * enter(0.14, 0.36),
      isAnimated,
      localP
    );
    return;
  }

  // 08-13s: LIKES & SAVES (Horizontal hero + stats on wide; stacked on portrait/square)
  if (sceneId === "likes-saves") {
    const likes = slides[2];
    const hY = drawHeading(
      ctx,
      "Likes & Saves",
      layout.marginX,
      layout.topY,
      layout.headingSz,
      alpha * enter(0.05, 0.2),
      "left",
      layout.contentW
    );
    const settleP = clamp01(localP / 0.32);
    const bigNum = isAnimated ? animateNumericText(likes?.title ?? "0", settleP) : likes?.title ?? "0";
    const bigSz = fitSize(
      ctx,
      bigNum,
      isWide ? layout.contentW * 0.38 : layout.contentW,
      layout.heroNumSz,
      Math.round(layout.heroNumSz * 0.55),
      (k) => `800 ${k}px ${SANS}`
    );

    const bigY = hY + Math.round(bigSz * 1.0);
    ctx.save();
    ctx.globalAlpha = alpha * enter(0.1, 0.28);
    applyTextShadow(ctx);
    ctx.fillStyle = WARM_GOLD;
    ctx.font = `800 ${bigSz}px ${SANS}`;
    ctx.fillText(bigNum, layout.marginX, bigY);
    clearShadow(ctx);
    ctx.restore();

    const statsY = isWide
      ? hY + Math.round(layout.statValSz * 0.85)
      : bigY + Math.round(layout.statValSz * 1.45 + layout.headingSz * 0.35);
    const statsX = isWide ? layout.marginX + Math.round(layout.contentW * 0.44) : layout.marginX;
    const statsLayout = isWide
      ? { ...layout, contentW: Math.round(layout.contentW * 0.56) }
      : layout;

    const filteredStats = (likes?.stats ?? []).filter(
      (s) => !/likes?\s*given/i.test(s.label) && s.value !== (likes?.title ?? "").split(" ")[0]
    );

    drawResponsiveStats(
      ctx,
      filteredStats.length > 0 ? filteredStats : (likes?.stats ?? []),
      statsX,
      statsY,
      statsLayout,
      alpha * enter(0.18, 0.38),
      isAnimated,
      localP
    );
    return;
  }

  // 13-18s: TOP CREATORS (Billboards on left + ranked list on right for wide; stacked for portrait)
  if (sceneId === "creators") {
    const creators = slides[4];
    const hY = drawHeading(
      ctx,
      "Top Creators",
      layout.marginX,
      layout.topY,
      layout.headingSz,
      alpha * enter(0.05, 0.2),
      "left",
      layout.contentW
    );
    const rankSz = Math.round(layout.statLblSz * 1.15);
    const leadW = isWide ? layout.contentW * 0.42 : layout.contentW;
    const leadSz = fitSize(
      ctx,
      creators?.title ?? "",
      leadW,
      layout.leadTextSz,
      Math.round(layout.leadTextSz * 0.52),
      (k) => `800 ${k}px ${SANS}`
    );

    const subText = creators?.stat ?? "";
    const subSz = fitSize(
      ctx,
      subText,
      leadW,
      layout.bodySz,
      Math.round(layout.bodySz * 0.7),
      (k) => `600 ${k}px ${SANS}`
    );

    const rankY = hY + Math.round(rankSz * 1.05);
    const nameY = rankY + Math.round(leadSz * 1.02);
    const subY = nameY + Math.round(subSz * 1.48);

    ctx.save();
    ctx.globalAlpha = alpha * enter(0.1, 0.3);
    applyTextShadow(ctx);
    ctx.fillStyle = MUTED;
    ctx.font = `700 ${rankSz}px ${SANS}`;
    ctx.fillText("01", layout.marginX, rankY);

    ctx.fillStyle = WARM_GOLD;
    ctx.font = `800 ${leadSz}px ${SANS}`;
    ctx.fillText(creators?.title ?? "", layout.marginX, nameY);

    ctx.fillStyle = MUTED;
    ctx.font = `600 ${subSz}px ${SANS}`;
    ctx.fillText(subText, layout.marginX, subY);
    clearShadow(ctx);
    ctx.restore();

    const listX = isWide ? layout.marginX + Math.round(layout.contentW * 0.48) : layout.marginX;
    const listY = isWide
      ? hY + Math.round(layout.listRowSz * 0.85)
      : subY + Math.round(layout.listRowSz * 1.9 + layout.headingSz * 0.35);

    if (creators?.list && creators.list.length > 1) {
      const rows = creators.list.slice(1, 5);
      const numColW = Math.round(layout.listRowSz * 1.75);
      const maxRowW = (isWide ? layout.contentW * 0.52 : layout.contentW) - numColW;
      const cleanRows = rows.map((r) => r.replace(/^\s*(?:#?\d+[.):\s]+)?/, "").trim());
      const uniformRowSz = cleanRows.reduce(
        (acc, r) =>
          Math.min(
            acc,
            fitSize(ctx, r, maxRowW, layout.listRowSz, Math.round(layout.listRowSz * 0.68), (k) => `600 ${k}px ${SANS}`)
          ),
        layout.listRowSz
      );
      cleanRows.forEach((cleanRow, idx) => {
        const rankStr = String(idx + 2).padStart(2, "0");
        const ry = listY + idx * Math.round(uniformRowSz * 1.62);
        ctx.save();
        ctx.globalAlpha = alpha * enter(0.18 + idx * 0.05, 0.36 + idx * 0.05);
        applyTextShadow(ctx);
        ctx.fillStyle = WARM_GOLD;
        ctx.font = `700 ${Math.round(uniformRowSz * 0.84)}px ${SANS}`;
        ctx.fillText(rankStr, listX, ry);
        ctx.fillStyle = WHITE;
        ctx.font = `600 ${uniformRowSz}px ${SANS}`;
        ctx.fillText(cleanRow, listX + numColW, ry);
        clearShadow(ctx);
        ctx.restore();
      });
    } else if (creators?.stats?.length) {
      drawResponsiveStats(
        ctx,
        creators.stats,
        listX,
        listY,
        isWide ? { ...layout, contentW: Math.round(layout.contentW * 0.52) } : layout,
        alpha * enter(0.18, 0.38),
        isAnimated,
        localP
      );
    }
    return;
  }

  // 18-23s: IN THE DMs (Right-aligned hero on wide for variety; stacked on portrait)
  if (sceneId === "dms") {
    const dms = slides[3];
    const hY = drawHeading(
      ctx,
      "In the DMs",
      layout.marginX,
      layout.topY,
      layout.headingSz,
      alpha * enter(0.05, 0.2),
      "left",
      layout.contentW
    );
    const settleP = clamp01(localP / 0.32);
    const bigNum = isAnimated ? animateNumericText(dms?.title ?? "0", settleP) : dms?.title ?? "0";
    const bigSz = fitSize(
      ctx,
      bigNum,
      isWide ? layout.contentW * 0.38 : layout.contentW,
      layout.heroNumSz,
      Math.round(layout.heroNumSz * 0.55),
      (k) => `800 ${k}px ${SANS}`
    );

    const dmLeadW = isWide ? layout.contentW * 0.38 : layout.contentW;
    const dmSub = dms?.stat ?? "";
    const dmSubSz = fitSize(
      ctx,
      dmSub,
      dmLeadW,
      layout.bodySz,
      Math.round(layout.bodySz * 0.7),
      (k) => `600 ${k}px ${SANS}`
    );

    const bigY = hY + Math.round(bigSz * 1.0);
    const dmSubY = bigY + Math.round(dmSubSz * 1.48);

    ctx.save();
    ctx.globalAlpha = alpha * enter(0.1, 0.28);
    applyTextShadow(ctx);
    ctx.fillStyle = WARM_GOLD;
    ctx.font = `800 ${bigSz}px ${SANS}`;
    ctx.fillText(bigNum, layout.marginX, bigY);
    ctx.fillStyle = MUTED;
    ctx.font = `600 ${dmSubSz}px ${SANS}`;
    ctx.fillText(dmSub, layout.marginX, dmSubY);
    clearShadow(ctx);
    ctx.restore();

    const statsY = isWide
      ? hY + Math.round(layout.statValSz * 0.85)
      : dmSubY + Math.round(layout.statValSz * 1.45 + layout.headingSz * 0.35);
    const statsX = isWide ? layout.marginX + Math.round(layout.contentW * 0.44) : layout.marginX;
    const dmStats = (dms?.stats ?? []).filter(
      (s) => !/total\s*messages/i.test(s.label) && s.value !== (dms?.title ?? "").split(" ")[0]
    );
    drawResponsiveStats(
      ctx,
      dmStats.length > 0 ? dmStats : (dms?.stats ?? []),
      statsX,
      statsY,
      isWide ? { ...layout, contentW: Math.round(layout.contentW * 0.56) } : layout,
      alpha * enter(0.18, 0.38),
      isAnimated,
      localP
    );
    return;
  }

  // 23-28s: TOP SEARCHES
  if (sceneId === "searches") {
    const searches = slides[5];
    const hY = drawHeading(
      ctx,
      searches?.eyebrow ?? "Top Searches",
      layout.marginX,
      layout.topY,
      layout.headingSz,
      alpha * enter(0.05, 0.2),
      "left",
      layout.contentW
    );
    const rankSz = Math.round(layout.statLblSz * 1.15);
    const leadW = isWide ? layout.contentW * 0.42 : layout.contentW;
    const leadSz = fitSize(
      ctx,
      searches?.title ?? "",
      leadW,
      layout.leadTextSz,
      Math.round(layout.leadTextSz * 0.52),
      (k) => `800 ${k}px ${SANS}`
    );

    const subText = searches?.stat ?? "";
    const subSz = fitSize(
      ctx,
      subText,
      leadW,
      layout.bodySz,
      Math.round(layout.bodySz * 0.7),
      (k) => `600 ${k}px ${SANS}`
    );

    const rankY = hY + Math.round(rankSz * 1.05);
    const nameY = rankY + Math.round(leadSz * 1.02);
    const subY = nameY + Math.round(subSz * 1.48);

    ctx.save();
    ctx.globalAlpha = alpha * enter(0.1, 0.3);
    applyTextShadow(ctx);
    ctx.fillStyle = MUTED;
    ctx.font = `700 ${rankSz}px ${SANS}`;
    ctx.fillText("01", layout.marginX, rankY);

    ctx.fillStyle = WARM_GOLD;
    ctx.font = `800 ${leadSz}px ${SANS}`;
    ctx.fillText(searches?.title ?? "", layout.marginX, nameY);

    ctx.fillStyle = MUTED;
    ctx.font = `600 ${subSz}px ${SANS}`;
    ctx.fillText(subText, layout.marginX, subY);
    clearShadow(ctx);
    ctx.restore();

    const listX = isWide ? layout.marginX + Math.round(layout.contentW * 0.48) : layout.marginX;
    const listY = isWide
      ? hY + Math.round(layout.listRowSz * 0.85)
      : subY + Math.round(layout.listRowSz * 1.9 + layout.headingSz * 0.35);

    if (searches?.list && searches.list.length > 1) {
      const rows = searches.list.slice(1, 5);
      const numColW = Math.round(layout.listRowSz * 1.75);
      const maxRowW = (isWide ? layout.contentW * 0.52 : layout.contentW) - numColW;
      const cleanRows = rows.map((r) => r.replace(/^\s*(?:#?\d+[.):\s]+)?/, "").trim());
      const uniformRowSz = cleanRows.reduce(
        (acc, r) =>
          Math.min(
            acc,
            fitSize(ctx, r, maxRowW, layout.listRowSz, Math.round(layout.listRowSz * 0.68), (k) => `600 ${k}px ${SANS}`)
          ),
        layout.listRowSz
      );
      cleanRows.forEach((cleanRow, idx) => {
        const rankStr = String(idx + 2).padStart(2, "0");
        const ry = listY + idx * Math.round(uniformRowSz * 1.62);
        ctx.save();
        ctx.globalAlpha = alpha * enter(0.18 + idx * 0.05, 0.36 + idx * 0.05);
        applyTextShadow(ctx);
        ctx.fillStyle = WARM_GOLD;
        ctx.font = `700 ${Math.round(uniformRowSz * 0.84)}px ${SANS}`;
        ctx.fillText(rankStr, listX, ry);
        ctx.fillStyle = WHITE;
        ctx.font = `600 ${uniformRowSz}px ${SANS}`;
        ctx.fillText(cleanRow, listX + numColW, ry);
        clearShadow(ctx);
        ctx.restore();
      });
    } else if (searches?.stats?.length) {
      drawResponsiveStats(
        ctx,
        searches.stats,
        listX,
        listY,
        isWide ? { ...layout, contentW: Math.round(layout.contentW * 0.52) } : layout,
        alpha * enter(0.18, 0.38),
        isAnimated,
        localP
      );
    }
    return;
  }

  // 28-33s: INSTAGRAM PERSONALITY (Centered upper editorial spotlight)
  if (sceneId === "personality") {
    const persona = slides[6];
    const cx = width / 2;
    const titleSz = fitSize(
      ctx,
      persona?.title ?? "Your IG Character",
      layout.contentW,
      layout.leadTextSz,
      Math.round(layout.leadTextSz * 0.58),
      (k) => `800 ${k}px ${SANS}`
    );
    const titleY = layout.topY + Math.round(titleSz * 0.85);
    ctx.save();
    ctx.globalAlpha = alpha * enter(0.06, 0.25);
    ctx.textAlign = "center";
    applyTextShadow(ctx);
    ctx.fillStyle = WARM_GOLD;
    ctx.font = `800 ${titleSz}px ${SANS}`;
    ctx.fillText(persona?.title ?? "", cx, titleY);

    ctx.fillStyle = WHITE;
    ctx.font = `500 ${layout.bodySz}px ${SANS}`;
    const lines = wrapText(ctx, persona?.subtitle ?? "", layout.contentW * 0.88).slice(0, 2);
    lines.forEach((line, idx) => {
      ctx.fillText(
        line,
        cx,
        titleY + Math.round(layout.bodySz * 1.45 * (idx + 1))
      );
    });
    clearShadow(ctx);
    ctx.restore();
    return;
  }

  // 33-39s: THE DESTINATION (Canonical 4-stat summary matching slides[8])
  const summary = slides[8] ?? slides[7];
  const hY = drawHeading(
    ctx,
    summary?.subtitle ?? "Your Year in Review",
    layout.marginX,
    layout.topY,
    layout.headingSz,
    alpha * enter(0.06, 0.24),
    "left",
    layout.contentW
  );
  ctx.save();
  ctx.globalAlpha = alpha * enter(0.14, 0.3);
  ctx.fillStyle = HAIRLINE;
  ctx.fillRect(layout.marginX, hY, layout.contentW, 1);
  ctx.restore();

  drawResponsiveStats(
    ctx,
    summary?.stats ?? [],
    layout.marginX,
    hY + Math.round(layout.statValSz * 1.05),
    layout,
    alpha * enter(0.18, 0.4),
    isAnimated,
    localP
  );
}

export function drawVelocitySlide(
  ctx: CanvasRenderingContext2D,
  slides: WrappedSlide[],
  sceneIndex: number,
  width: number,
  height: number,
  sceneProgress: number
): void {
  const tr = getVelocityTransitionState(sceneIndex, sceneProgress);
  const isAnimated = sceneProgress < 0.999;

  renderVelocityToCanvas(ctx, width, height, sceneIndex, sceneProgress, isAnimated);
  drawTopScrim(ctx, width, height);

  if (tr.isTransitioning && tr.outgoingScene !== null) {
    renderVelocitySceneContent(
      ctx,
      tr.outgoingScene,
      slides,
      width,
      height,
      VELOCITY_SCENES[tr.outgoingScene].durationMs,
      tr.outgoingAlpha,
      false
    );
  }

  renderVelocitySceneContent(
    ctx,
    tr.incomingScene,
    slides,
    width,
    height,
    tr.chapterContentMs,
    tr.incomingAlpha,
    isAnimated
  );

  ctx.save();
  ctx.fillStyle = "rgba(255, 255, 255, 0.72)";
  ctx.font = `600 ${Math.round(Math.min(width, height) * 0.022)}px ${SANS}`;
  ctx.textAlign = "center";
  applyTextShadow(ctx);
  ctx.fillText("by InstaWrapped", width / 2, height - Math.round(height * 0.032));
  clearShadow(ctx);
  ctx.restore();
}
