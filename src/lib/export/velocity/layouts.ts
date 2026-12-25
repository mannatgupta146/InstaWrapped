import type { WrappedSlide } from "../mediaExport";
import { animateNumericText, easeOutCubic, wrapText } from "../cosmic/types";
import { renderVelocityToCanvas } from "./renderer";
import { getVelocityTransitionState, VELOCITY_SCENES } from "./timeline";

// Cohesive unified typography system across all 4 formats
const SANS =
  '"Inter", -apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI", Roboto, sans-serif';

const WHITE = "#ffffff";
const ACCENT = "#fcd34d"; // Minimal warm gold accent for eyebrows & rank indices
const MUTED = "rgba(241, 245, 249, 0.88)";
const HAIRLINE = "rgba(255, 255, 255, 0.28)";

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
      headingSz: Math.round(h * 0.039),
      heroNumSz: Math.round(h * 0.112),
      leadTextSz: Math.round(h * 0.076),
      statValSz: Math.round(h * 0.074),
      statLblSz: Math.round(h * 0.021),
      listRowSz: Math.round(h * 0.04),
      bodySz: Math.round(h * 0.035),
      maxCols: 4,
    };
  }
  if (format === "square") {
    return {
      format,
      marginX,
      contentW,
      topY: Math.round(h * 0.082),
      headingSz: Math.round(h * 0.039),
      heroNumSz: Math.round(h * 0.106),
      leadTextSz: Math.round(h * 0.074),
      statValSz: Math.round(h * 0.068),
      statLblSz: Math.round(h * 0.022),
      listRowSz: Math.round(h * 0.04),
      bodySz: Math.round(h * 0.036),
      maxCols: 2,
    };
  }
  if (format === "portrait") {
    return {
      format,
      marginX,
      contentW,
      topY: Math.round(h * 0.078),
      headingSz: Math.round(h * 0.036),
      heroNumSz: Math.round(h * 0.098),
      leadTextSz: Math.round(h * 0.068),
      statValSz: Math.round(h * 0.062),
      statLblSz: Math.round(h * 0.021),
      listRowSz: Math.round(h * 0.038),
      bodySz: Math.round(h * 0.034),
      maxCols: 2,
    };
  }
  // tall (Story 9:16)
  return {
    format,
    marginX,
    contentW,
    topY: Math.round(h * 0.084),
    headingSz: Math.round(h * 0.034),
    heroNumSz: Math.round(h * 0.088),
    leadTextSz: Math.round(h * 0.062),
    statValSz: Math.round(h * 0.058),
    statLblSz: Math.round(h * 0.021),
    listRowSz: Math.round(h * 0.036),
    bodySz: Math.round(h * 0.032),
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
  const g = ctx.createLinearGradient(0, 0, 0, height * 0.56);
  g.addColorStop(0, "rgba(6, 10, 18, 0.84)");
  g.addColorStop(0.55, "rgba(6, 10, 18, 0.56)");
  g.addColorStop(0.84, "rgba(6, 10, 18, 0.18)");
  g.addColorStop(1, "rgba(6, 10, 18, 0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, width, height * 0.56);
}

function applyTextShadow(ctx: CanvasRenderingContext2D): void {
  ctx.shadowColor = "rgba(0, 0, 0, 0.75)";
  ctx.shadowBlur = 16;
  ctx.shadowOffsetY = 2;
}

function clearShadow(ctx: CanvasRenderingContext2D): void {
  ctx.shadowColor = "transparent";
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
}

function drawHeading(
  ctx: CanvasRenderingContext2D,
  eyebrow: string,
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
  ctx.textAlign = align;

  const ebSz = Math.max(14, Math.round(sz * 0.58));
  ctx.fillStyle = ACCENT;
  ctx.font = `700 ${ebSz}px ${SANS}`;
  ctx.fillText(eyebrow.toUpperCase(), x, y);

  const titleY = y + Math.round(sz * 1.28);
  const fitted = fitSize(
    ctx,
    title,
    maxW ?? 9999,
    sz,
    Math.round(sz * 0.65),
    (k) => `700 ${k}px ${SANS}`
  );
  ctx.fillStyle = WHITE;
  ctx.font = `700 ${fitted}px ${SANS}`;
  ctx.fillText(title, x, titleY);
  clearShadow(ctx);
  ctx.restore();
  return titleY + Math.round(sz * 1.12);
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
    list.length === 3
      ? 3
      : layout.format === "wide" || layout.format === "square"
        ? list.length === 5 || list.length === 6
          ? 3
          : Math.min(list.length, layout.maxCols)
        : Math.min(list.length, 2);
  const colGap = Math.round(
    layout.contentW * (layout.format === "wide" ? 0.06 : cols === 3 ? 0.065 : 0.07)
  );
  const colW = (layout.contentW - colGap * (cols - 1)) / cols;
  const rowGap = Math.round(
    layout.statValSz * (layout.format === "wide" ? 2.1 : 1.95) +
    layout.statLblSz * (layout.format === "wide" ? 2.25 : 2.05)
  );
  const settleP = clamp01(progress / 0.35);

  const maxCellSz =
    cols === 3 && (layout.format === "portrait" || layout.format === "tall")
      ? Math.round(layout.statValSz * 0.84)
      : layout.statValSz;

  const uniformValSz = list.reduce((acc, item) => {
    const val = isAnimated ? animateNumericText(item.value, settleP) : item.value;
    return Math.min(
      acc,
      fitSize(ctx, val, colW - 8, maxCellSz, Math.round(layout.statValSz * 0.52), (k) => `800 ${k}px ${SANS}`)
    );
  }, maxCellSz);

  list.forEach((item, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const cx = x + col * (colW + colGap);
    const cy = y + row * rowGap;
    // Settle all canonical numbers cleanly by 35% of the chapter so numbers never drift mid-way
    const displayVal = isAnimated ? animateNumericText(item.value, settleP) : item.value;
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
    ctx.font = `800 ${uniformValSz}px ${SANS}`;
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

  // 00-04s: THE BEGINNING (Cinematic opening title card)
  if (sceneId === "beginning") {
    const intro = slides[0];
    const cx = width / 2;
    const yearMatch = intro?.eyebrow.match(/\b(20\d{2})\b/);
    const yearText = yearMatch ? `INSTAWRAPPED · ${yearMatch[1]}` : "INSTAWRAPPED";

    const ebSz = Math.max(16, Math.round(layout.headingSz * 0.76));
    const ebY = layout.topY + Math.round(ebSz * 0.85);
    const handleText = intro?.title ?? "Your Year on the Road";
    const handleSz = fitSize(
      ctx,
      handleText,
      layout.contentW,
      layout.leadTextSz,
      Math.round(layout.leadTextSz * 0.52),
      (k) => `800 ${k}px ${SANS}`
    );
    const handleY = ebY + Math.round(handleSz * 1.18);

    ctx.save();
    ctx.globalAlpha = alpha * enter(0.05, 0.24);
    ctx.textAlign = "center";
    applyTextShadow(ctx);
    ctx.fillStyle = ACCENT;
    ctx.font = `700 ${ebSz}px ${SANS}`;
    ctx.fillText(yearText, cx, ebY);

    ctx.fillStyle = WHITE;
    ctx.font = `800 ${handleSz}px ${SANS}`;
    ctx.fillText(handleText, cx, handleY);
    clearShadow(ctx);
    ctx.restore();

    const subSz = Math.round(layout.bodySz * 0.88);
    const subStartY = handleY + Math.round(subSz * 1.1);

    ctx.save();
    ctx.globalAlpha = alpha * enter(0.16, 0.38);
    ctx.textAlign = "center";
    applyTextShadow(ctx);
    ctx.fillStyle = MUTED;
    ctx.font = `500 ${subSz}px ${SANS}`;
    const subLines = wrapText(ctx, intro?.subtitle ?? "", layout.contentW * 0.9);
    subLines.forEach((line, idx) => {
      ctx.fillText(
        line,
        cx,
        subStartY + Math.round(subSz * 1.48 * (idx + 1))
      );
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
      "01 · Co-Pilots",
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
      "02 · Mile Markers",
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
      layout.contentW,
      layout.heroNumSz,
      Math.round(layout.heroNumSz * 0.45),
      (k) => `800 ${k}px ${SANS}`
    );

    const bigY = hY + Math.round(bigSz * 0.95);
    ctx.save();
    ctx.globalAlpha = alpha * enter(0.1, 0.28);
    applyTextShadow(ctx);
    ctx.fillStyle = WHITE;
    ctx.font = `800 ${bigSz}px ${SANS}`;
    ctx.fillText(bigNum, layout.marginX, bigY);
    clearShadow(ctx);
    ctx.restore();

    const statsY = bigY + Math.round(layout.statValSz * (isWide ? 1.55 : 1.72));
    const statsX = layout.marginX;
    const statsLayout = layout;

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
      "03 · Along the Route",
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

    const hasList = Boolean(creators?.list && creators.list.length > 1);
    const listX = isWide ? layout.marginX + Math.round(layout.contentW * 0.48) : layout.marginX;
    const listW = isWide ? Math.round(layout.contentW * 0.52) : layout.contentW;

    if (hasList && isWide) {
      const rankY = hY + Math.round(rankSz * 0.95);
      const nameY = rankY + Math.round(leadSz * 0.98);
      const subY = nameY + Math.round(subSz * 1.45);

      ctx.save();
      ctx.globalAlpha = alpha * enter(0.1, 0.3);
      applyTextShadow(ctx);
      ctx.fillStyle = MUTED;
      ctx.font = `700 ${rankSz}px ${SANS}`;
      ctx.fillText("01", layout.marginX, rankY);

      ctx.fillStyle = WHITE;
      ctx.font = `800 ${leadSz}px ${SANS}`;
      ctx.fillText(creators?.title ?? "", layout.marginX, nameY);

      ctx.fillStyle = MUTED;
      ctx.font = `600 ${subSz}px ${SANS}`;
      ctx.fillText(subText, layout.marginX, subY);
      clearShadow(ctx);
      ctx.restore();
    }

    if (hasList && creators?.list) {
      const listY = hY + Math.round(layout.listRowSz * 1.35);
      const rows = isWide ? creators.list.slice(1, 5) : creators.list.slice(0, 5);
      const startRank = isWide ? 2 : 1;
      const numColW = Math.round(layout.listRowSz * 1.42);
      const countColW = Math.round(layout.listRowSz * 2.8);
      const maxNameW = listW - numColW - countColW;
      const parsedRows = rows.map((r) => {
        const stripped = r.replace(/^\s*(?:#?\d+[.):\s]+)?/, "").trim();
        const m = stripped.match(/^(.+?)\s*\(([^)]+)\)\s*$/);
        return m ? { name: m[1].trim(), count: m[2].trim() } : { name: stripped, count: "" };
      });
      const uniformRowSz = parsedRows.reduce(
        (acc, r) =>
          Math.min(
            acc,
            fitSize(ctx, r.name, maxNameW, layout.listRowSz, Math.round(layout.listRowSz * 0.68), (k) => `600 ${k}px ${SANS}`)
          ),
        layout.listRowSz
      );
      const topRowBoost = !isWide ? Math.round(uniformRowSz * 0.22) : 0;
      parsedRows.forEach((row, idx) => {
        const rankStr = String(idx + startRank).padStart(2, "0");
        const isFirst = !isWide && idx === 0;
        const rowSz = isFirst ? uniformRowSz + topRowBoost : uniformRowSz;
        const ry = listY + idx * Math.round(uniformRowSz * 1.72) + (idx > 0 ? Math.round(topRowBoost * 1.25) : 0);
        ctx.save();
        ctx.globalAlpha = alpha * enter(0.14 + idx * 0.05, 0.34 + idx * 0.05);
        applyTextShadow(ctx);
        ctx.textAlign = "left";
        ctx.fillStyle = MUTED;
        ctx.font = `700 ${Math.round(rowSz * 0.82)}px ${SANS}`;
        ctx.fillText(rankStr, listX, ry);
        ctx.fillStyle = WHITE;
        ctx.font = `${isFirst ? "800" : "600"} ${rowSz}px ${SANS}`;
        ctx.fillText(row.name, listX + numColW, ry);
        if (row.count) {
          ctx.textAlign = "right";
          ctx.fillStyle = WHITE;
          ctx.font = `700 ${Math.round(rowSz * 0.9)}px ${SANS}`;
          ctx.fillText(row.count, listX + listW, ry);
        }
        clearShadow(ctx);
        if (idx < parsedRows.length - 1) {
          ctx.fillStyle = "rgba(255, 255, 255, 0.16)";
          ctx.fillRect(listX, ry + Math.round(rowSz * 0.48), listW, 1);
        }
        ctx.restore();
      });
    } else if (creators?.stats?.length) {
      const heroY = hY + Math.round(leadSz * 0.95);
      const heroSubY = heroY + Math.round(subSz * 1.5);
      ctx.save();
      ctx.globalAlpha = alpha * enter(0.08, 0.28);
      applyTextShadow(ctx);
      ctx.fillStyle = WHITE;
      ctx.font = `800 ${leadSz}px ${SANS}`;
      ctx.fillText(creators?.title ?? "", layout.marginX, heroY);
      ctx.fillStyle = MUTED;
      ctx.font = `600 ${subSz}px ${SANS}`;
      ctx.fillText(subText, layout.marginX, heroSubY);
      clearShadow(ctx);
      ctx.restore();

      const statsY = isWide
        ? hY + Math.round(layout.statValSz * 0.85)
        : heroSubY + Math.round(layout.statValSz * 1.65);
      drawResponsiveStats(
        ctx,
        creators.stats,
        isWide ? layout.marginX + Math.round(layout.contentW * 0.44) : layout.marginX,
        statsY,
        isWide ? { ...layout, contentW: Math.round(layout.contentW * 0.56), maxCols: 2 } : layout,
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
      "04 · In the Cabin",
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
    const dmIdealHero =
      layout.format === "portrait" || layout.format === "square"
        ? Math.round(layout.heroNumSz * 0.78)
        : layout.heroNumSz;
    const bigSz = fitSize(
      ctx,
      bigNum,
      isWide ? layout.contentW * 0.36 : layout.contentW,
      dmIdealHero,
      Math.round(layout.heroNumSz * 0.36),
      (k) => `800 ${k}px ${SANS}`
    );

    const dmLeadW = isWide ? layout.contentW * 0.36 : layout.contentW;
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
    ctx.fillStyle = WHITE;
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
      isWide ? { ...layout, contentW: Math.round(layout.contentW * 0.56), maxCols: 2 } : layout,
      alpha * enter(0.18, 0.38),
      isAnimated,
      localP
    );
    return;
  }

  // 23-28s: TOP SEARCHES
  if (sceneId === "searches") {
    const searches = slides[5];
    const isComments = Boolean(searches?.eyebrow?.includes("COMMENTED"));
    const hY = drawHeading(
      ctx,
      isComments ? "05 · Along the Drive" : "05 · Next Exit",
      isComments ? "Top Comments" : "Top Searches",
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

    const hasList = Boolean(searches?.list && searches.list.length > 1);
    const listX = isWide ? layout.marginX + Math.round(layout.contentW * 0.48) : layout.marginX;
    const listW = isWide ? Math.round(layout.contentW * 0.52) : layout.contentW;

    if (hasList && isWide) {
      const rankY = hY + Math.round(rankSz * 0.95);
      const nameY = rankY + Math.round(leadSz * 0.98);
      const subY = nameY + Math.round(subSz * 1.45);

      ctx.save();
      ctx.globalAlpha = alpha * enter(0.1, 0.3);
      applyTextShadow(ctx);
      ctx.fillStyle = MUTED;
      ctx.font = `700 ${rankSz}px ${SANS}`;
      ctx.fillText("01", layout.marginX, rankY);

      ctx.fillStyle = WHITE;
      ctx.font = `800 ${leadSz}px ${SANS}`;
      ctx.fillText(searches?.title ?? "", layout.marginX, nameY);

      ctx.fillStyle = MUTED;
      ctx.font = `600 ${subSz}px ${SANS}`;
      ctx.fillText(subText, layout.marginX, subY);
      clearShadow(ctx);
      ctx.restore();
    }

    if (hasList && searches?.list) {
      const listY = hY + Math.round(layout.listRowSz * 1.35);
      const rows = isWide ? searches.list.slice(1, 5) : searches.list.slice(0, 5);
      const startRank = isWide ? 2 : 1;
      const numColW = Math.round(layout.listRowSz * 1.42);
      const countColW = Math.round(layout.listRowSz * 2.8);
      const maxNameW = listW - numColW - countColW;
      const parsedRows = rows.map((r) => {
        const stripped = r.replace(/^\s*(?:#?\d+[.):\s]+)?/, "").trim();
        const m = stripped.match(/^(.+?)\s*\(([^)]+)\)\s*$/);
        return m ? { name: m[1].trim(), count: m[2].trim() } : { name: stripped, count: "" };
      });
      const uniformRowSz = parsedRows.reduce(
        (acc, r) =>
          Math.min(
            acc,
            fitSize(ctx, r.name, maxNameW, layout.listRowSz, Math.round(layout.listRowSz * 0.68), (k) => `600 ${k}px ${SANS}`)
          ),
        layout.listRowSz
      );
      const topRowBoost = !isWide ? Math.round(uniformRowSz * 0.22) : 0;
      parsedRows.forEach((row, idx) => {
        const rankStr = String(idx + startRank).padStart(2, "0");
        const isFirst = !isWide && idx === 0;
        const rowSz = isFirst ? uniformRowSz + topRowBoost : uniformRowSz;
        const ry = listY + idx * Math.round(uniformRowSz * 1.72) + (idx > 0 ? Math.round(topRowBoost * 1.25) : 0);
        ctx.save();
        ctx.globalAlpha = alpha * enter(0.14 + idx * 0.05, 0.34 + idx * 0.05);
        applyTextShadow(ctx);
        ctx.textAlign = "left";
        ctx.fillStyle = MUTED;
        ctx.font = `700 ${Math.round(rowSz * 0.82)}px ${SANS}`;
        ctx.fillText(rankStr, listX, ry);
        ctx.fillStyle = WHITE;
        ctx.font = `${isFirst ? "800" : "600"} ${rowSz}px ${SANS}`;
        ctx.fillText(row.name, listX + numColW, ry);
        if (row.count) {
          ctx.textAlign = "right";
          ctx.fillStyle = WHITE;
          ctx.font = `700 ${Math.round(rowSz * 0.9)}px ${SANS}`;
          ctx.fillText(row.count, listX + listW, ry);
        }
        clearShadow(ctx);
        if (idx < parsedRows.length - 1) {
          ctx.fillStyle = "rgba(255, 255, 255, 0.16)";
          ctx.fillRect(listX, ry + Math.round(rowSz * 0.48), listW, 1);
        }
        ctx.restore();
      });
    } else if (searches?.stats?.length) {
      const heroY = hY + Math.round(leadSz * 0.95);
      const heroSubY = heroY + Math.round(subSz * 1.5);
      ctx.save();
      ctx.globalAlpha = alpha * enter(0.08, 0.28);
      applyTextShadow(ctx);
      ctx.fillStyle = WHITE;
      ctx.font = `800 ${leadSz}px ${SANS}`;
      ctx.fillText(searches?.title ?? "", layout.marginX, heroY);
      ctx.fillStyle = MUTED;
      ctx.font = `600 ${subSz}px ${SANS}`;
      ctx.fillText(subText, layout.marginX, heroSubY);
      clearShadow(ctx);
      ctx.restore();

      const statsY = isWide
        ? hY + Math.round(layout.statValSz * 0.85)
        : heroSubY + Math.round(layout.statValSz * 1.65);
      drawResponsiveStats(
        ctx,
        searches.stats,
        isWide ? layout.marginX + Math.round(layout.contentW * 0.44) : layout.marginX,
        statsY,
        isWide ? { ...layout, contentW: Math.round(layout.contentW * 0.56), maxCols: 2 } : layout,
        alpha * enter(0.18, 0.38),
        isAnimated,
        localP
      );
    }
    return;
  }

  // 28-33s: INSTAGRAM PERSONALITY (Left-aligned editorial spotlight matching all chapters)
  if (sceneId === "personality") {
    const persona = slides[6];
    const hY = drawHeading(
      ctx,
      "06 · Driver Profile",
      "Your IG Character",
      layout.marginX,
      layout.topY,
      layout.headingSz,
      alpha * enter(0.04, 0.2),
      "left",
      layout.contentW
    );
    const titleSz = fitSize(
      ctx,
      persona?.title ?? "Your IG Character",
      layout.contentW,
      layout.leadTextSz,
      Math.round(layout.leadTextSz * 0.58),
      (k) => `800 ${k}px ${SANS}`
    );
    const titleY = hY + Math.round(titleSz * 0.85);
    ctx.save();
    ctx.globalAlpha = alpha * enter(0.06, 0.25);
    ctx.textAlign = "left";
    applyTextShadow(ctx);
    ctx.fillStyle = WHITE;
    ctx.font = `800 ${titleSz}px ${SANS}`;
    ctx.fillText(persona?.title ?? "", layout.marginX, titleY);

    ctx.fillStyle = MUTED;
    ctx.font = `500 ${layout.bodySz}px ${SANS}`;
    const lines = wrapText(ctx, persona?.subtitle ?? "", layout.contentW * 0.94).slice(0, 3);
    lines.forEach((line, idx) => {
      ctx.fillText(
        line,
        layout.marginX,
        titleY + Math.round(layout.bodySz * 1.48 * (idx + 1))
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
    "07 · Destination Reached",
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
