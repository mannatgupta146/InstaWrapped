import { formatCount } from "@/lib/formatters";
import type { RankedItem } from "@/types";
import type { CardRatio } from "./mediaExport";

export type PosterStyleId =
  | "editorial"
  | "insta"
  | "midnight"
  | "ocean"
  | "sunset"
  | "cyber"
  | "velvet"
  | "minimal"
  | "amoled";
export type PosterShapeId =
  | "orbs"
  | "rings"
  | "cubes"
  | "grid"
  | "waves"
  | "halo"
  | "none";

export const POSTER_SHAPES: Array<{ id: PosterShapeId; label: string }> = [
  { id: "orbs", label: "3D Spheres" },
  { id: "rings", label: "Glass Rings" },
  { id: "cubes", label: "3D Cubes" },
  { id: "grid", label: "Prism Grid" },
  { id: "waves", label: "3D Waves" },
  { id: "halo", label: "Orbital Halo" },
  { id: "none", label: "Clean" },
];

export interface PosterStyleOption {
  id: PosterStyleId;
  label: string;
  colors: [string, string, string];
  textColor: string;
  mutedColor: string;
  cardBg: string;
  cardBorder: string;
  barColor: string;
  twBg: string;
}

export const POSTER_STYLES: PosterStyleOption[] = [
  {
    id: "editorial",
    label: "Editorial Cream",
    colors: ["#f5efe6", "#f5efe6", "#efe6d8"],
    textColor: "#1b3a2b",
    mutedColor: "#3e5448",
    cardBg: "rgba(27,58,43,0.06)",
    cardBorder: "rgba(27,58,43,0.22)",
    barColor: "#b84a1c",
    twBg: "bg-[#f5efe6] text-[#1b3a2b] border border-[#e2d8c8]",
  },
  {
    id: "insta",
    label: "Peach & Coral",
    colors: ["#fff4ed", "#fff4ed", "#ffe8dc"],
    textColor: "#2b1438",
    mutedColor: "#6d485d",
    cardBg: "rgba(43,20,56,0.06)",
    cardBorder: "rgba(43,20,56,0.2)",
    barColor: "#e1306c",
    twBg: "bg-[#fff4ed] text-[#2b1438] border border-[#f5d5c6]",
  },
  {
    id: "midnight",
    label: "Midnight Navy",
    colors: ["#090e1a", "#0b1324", "#101a30"],
    textColor: "#f8fafc",
    mutedColor: "#94a3b8",
    cardBg: "rgba(255,255,255,0.07)",
    cardBorder: "rgba(255,255,255,0.2)",
    barColor: "#38bdf8",
    twBg: "bg-[#090e1a] text-[#f8fafc] border border-[#1e293b]",
  },
  {
    id: "ocean",
    label: "Sage & Teal",
    colors: ["#eef4f1", "#eef4f1", "#e3ede8"],
    textColor: "#123537",
    mutedColor: "#3f5e60",
    cardBg: "rgba(18,53,55,0.06)",
    cardBorder: "rgba(18,53,55,0.2)",
    barColor: "#0f766e",
    twBg: "bg-[#eef4f1] text-[#123537] border border-[#d6e3dc]",
  },
  {
    id: "sunset",
    label: "Sand & Espresso",
    colors: ["#faf2e6", "#faf2e6", "#f2e5d2"],
    textColor: "#2c1810",
    mutedColor: "#6b4c3b",
    cardBg: "rgba(44,24,16,0.06)",
    cardBorder: "rgba(44,24,16,0.2)",
    barColor: "#c2410c",
    twBg: "bg-[#faf2e6] text-[#2c1810] border border-[#e8d9c3]",
  },
  {
    id: "cyber",
    label: "Lilac & Ink",
    colors: ["#f3f1fa", "#f3f1fa", "#e9e5f6"],
    textColor: "#1e1b4b",
    mutedColor: "#4c4875",
    cardBg: "rgba(30,27,75,0.06)",
    cardBorder: "rgba(30,27,75,0.2)",
    barColor: "#6d28d9",
    twBg: "bg-[#f3f1fa] text-[#1e1b4b] border border-[#dcd6f0]",
  },
  {
    id: "velvet",
    label: "Blush & Burgundy",
    colors: ["#fbf0f2", "#fbf0f2", "#f5e3e7"],
    textColor: "#4c1125",
    mutedColor: "#7c3f52",
    cardBg: "rgba(76,17,37,0.06)",
    cardBorder: "rgba(76,17,37,0.2)",
    barColor: "#be185d",
    twBg: "bg-[#fbf0f2] text-[#4c1125] border border-[#edd2d8]",
  },
  {
    id: "minimal",
    label: "Classic White",
    colors: ["#ffffff", "#fafafa", "#efefef"],
    textColor: "#262626",
    mutedColor: "#737373",
    cardBg: "#ffffff",
    cardBorder: "#dbdbdb",
    barColor: "#0095f6",
    twBg: "bg-white text-[#262626] border border-[#dbdbdb]",
  },
  {
    id: "amoled",
    label: "Obsidian Black",
    colors: ["#000000", "#0a0a0a", "#171717"],
    textColor: "#f5f5f5",
    mutedColor: "#a8a8a8",
    cardBg: "#121212",
    cardBorder: "#262626",
    barColor: "#0095f6",
    twBg: "bg-black text-[#f5f5f5] border border-[#262626]",
  },
];

function fitCanvasLabel(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  weight: number,
  startSize: number,
  minSize: number,
  fontFamily: string
): { text: string; fontSize: number } {
  let size = startSize;
  while (size > minSize) {
    ctx.font = `${weight} ${size}px ${fontFamily}`;
    if (ctx.measureText(text).width <= maxWidth) {
      return { text, fontSize: size };
    }
    size -= 2;
  }

  ctx.font = `${weight} ${minSize}px ${fontFamily}`;
  if (ctx.measureText(text).width <= maxWidth) {
    return { text, fontSize: minSize };
  }

  let trimmed = text;
  while (trimmed.length > 1 && ctx.measureText(`${trimmed}…`).width > maxWidth) {
    trimmed = trimmed.slice(0, -1);
  }
  return { text: `${trimmed}…`, fontSize: minSize };
}

function getDims(ratio: CardRatio): { width: number; height: number } {
  switch (ratio) {
    case "9:16":
      return { width: 1080, height: 1920 };
    case "4:5":
      return { width: 1080, height: 1350 };
    case "1:1":
      return { width: 1080, height: 1080 };
    case "wide":
    default:
      return { width: 1200, height: 900 };
  }
}

export async function downloadPosterPng(options: {
  title: string;
  items: RankedItem[];
  unit: string;
  styleId: PosterStyleId;
  shapeId: PosterShapeId;
  ratio: CardRatio;
  username: string;
}): Promise<void> {
  const { title, items, unit, styleId, shapeId, ratio, username } = options;
  const style = POSTER_STYLES.find((s) => s.id === styleId) ?? POSTER_STYLES[0];
  const { width, height } = getDims(ratio);
  const base = Math.min(width, height);

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const grad = ctx.createLinearGradient(0, 0, width, height);
  grad.addColorStop(0, style.colors[0]);
  grad.addColorStop(0.5, style.colors[1]);
  grad.addColorStop(1, style.colors[2]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  const isLight = styleId === "minimal";
  const shapeFill = isLight ? "rgba(0,149,246,0.08)" : "rgba(255,255,255,0.14)";
  const shapeStroke = isLight ? "rgba(0,149,246,0.22)" : "rgba(255,255,255,0.26)";

  if (shapeId === "orbs") {
    const drawSphere = (cx: number, cy: number, r: number) => {
      const g = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.35, r * 0.08, cx, cy, r);
      g.addColorStop(0, isLight ? "rgba(0,149,246,0.2)" : "rgba(255,255,255,0.28)");
      g.addColorStop(1, isLight ? "rgba(0,149,246,0.02)" : "rgba(255,255,255,0.03)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = shapeStroke;
      ctx.lineWidth = 2;
      ctx.stroke();
    };
    drawSphere(width * 0.86, height * 0.16, base * 0.17);
    drawSphere(width * 0.12, height * 0.84, base * 0.14);
  } else if (shapeId === "rings") {
    ctx.strokeStyle = shapeStroke;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(width * 0.88, height * 0.18, base * 0.18, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(width * 0.88, height * 0.18, base * 0.11, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(width * 0.1, height * 0.82, base * 0.15, 0, Math.PI * 2);
    ctx.stroke();
  } else if (shapeId === "cubes") {
    const drawCube = (cx: number, cy: number, size: number, rot: number) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rot);
      ctx.fillStyle = shapeFill;
      ctx.beginPath();
      ctx.roundRect(-size / 2, -size / 2, size, size, 28);
      ctx.fill();
      ctx.strokeStyle = shapeStroke;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    };
    drawCube(width * 0.86, height * 0.14, base * 0.2, 0.28);
    drawCube(width * 0.14, height * 0.34, base * 0.12, -0.2);
    drawCube(width * 0.82, height * 0.56, base * 0.15, 0.42);
    drawCube(width * 0.22, height * 0.72, base * 0.11, 0.15);
    drawCube(width * 0.68, height * 0.88, base * 0.19, -0.3);
  } else if (shapeId === "grid") {
    const gridGrad = ctx.createRadialGradient(
      width * 0.5,
      height * 0.54,
      base * 0.14,
      width * 0.5,
      height * 0.54,
      base * 0.55,
    );
    gridGrad.addColorStop(
      0,
      isLight ? "rgba(0,149,246,0.02)" : "rgba(255,255,255,0.02)",
    );
    gridGrad.addColorStop(1, shapeStroke);
    ctx.strokeStyle = gridGrad;
    ctx.lineWidth = 1;
    const step = Math.round(base * 0.08);
    for (let x = 0; x < width; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let yPos = 0; yPos < height; yPos += step) {
      ctx.beginPath();
      ctx.moveTo(0, yPos);
      ctx.lineTo(width, yPos);
      ctx.stroke();
    }
  } else if (shapeId === "waves") {
    const drawSilkWave = (
      yStart: number,
      cp1y: number,
      cp2y: number,
      yEnd: number,
      topAlpha: number,
    ) => {
      const wGrad = ctx.createLinearGradient(0, Math.min(yStart, cp1y, yEnd), 0, height);
      wGrad.addColorStop(
        0,
        isLight ? `rgba(0,149,246,${topAlpha})` : `rgba(255,255,255,${topAlpha})`,
      );
      wGrad.addColorStop(
        1,
        isLight ? "rgba(0,149,246,0)" : "rgba(255,255,255,0)",
      );
      ctx.fillStyle = wGrad;
      ctx.beginPath();
      ctx.moveTo(0, yStart);
      ctx.bezierCurveTo(width * 0.3, cp1y, width * 0.68, cp2y, width, yEnd);
      ctx.lineTo(width, height);
      ctx.lineTo(0, height);
      ctx.closePath();
      ctx.fill();
    };
    drawSilkWave(height * 0.5, height * 0.36, height * 0.62, height * 0.42, 0.16);
    drawSilkWave(height * 0.66, height * 0.5, height * 0.78, height * 0.6, 0.2);
    drawSilkWave(height * 0.82, height * 0.7, height * 0.88, height * 0.76, 0.22);
  } else if (shapeId === "halo") {
    const cx = width * 0.5;
    const cy = height * 0.5;
    const haloGrad = ctx.createRadialGradient(cx, cy, base * 0.2, cx, cy, base * 0.45);
    haloGrad.addColorStop(0, "rgba(255,255,255,0)");
    haloGrad.addColorStop(
      0.55,
      isLight ? "rgba(0,149,246,0.14)" : "rgba(255,255,255,0.14)",
    );
    haloGrad.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = haloGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, base * 0.45, 0, Math.PI * 2);
    ctx.fill();

    if (items.length === 1) {
      ctx.strokeStyle = shapeStroke;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, base * 0.3, 0, Math.PI * 2);
      ctx.stroke();
    }

    const cornerGlow = ctx.createRadialGradient(
      width * 0.92,
      height * 0.08,
      0,
      width * 0.92,
      height * 0.08,
      base * 0.3,
    );
    cornerGlow.addColorStop(
      0,
      isLight ? "rgba(0,149,246,0.16)" : "rgba(255,255,255,0.18)",
    );
    cornerGlow.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = cornerGlow;
    ctx.beginPath();
    ctx.arc(width * 0.92, height * 0.08, base * 0.3, 0, Math.PI * 2);
    ctx.fill();
  }

  const pad = Math.round(width * 0.08);
  const contentW = width - pad * 2;
  let y = Math.round(height * 0.08);

  // Header (keep @username original casing)
  ctx.fillStyle = style.mutedColor;
  ctx.font = `700 ${Math.round(base * 0.022)}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
  ctx.fillText(`@${username} • Insta Wrapped`, pad, y);

  y += Math.round(base * 0.055);
  ctx.fillStyle = style.textColor;
  ctx.font = `900 ${Math.round(base * 0.052)}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
  ctx.fillText(title, pad, y);

  y += Math.round(base * 0.045);

  const availableH = height - y - Math.round(height * 0.08);

  if (items.length === 1 && items[0]) {
    const winner = items[0];
    const cardH = Math.round(availableH * 0.56);
    const cardY = y + Math.round((availableH - cardH) / 2);

    if (shapeId !== "halo") {
      ctx.fillStyle = isLight ? "rgba(0,0,0,0.03)" : "rgba(255,255,255,0.05)";
      ctx.beginPath();
      ctx.roundRect(pad, cardY, contentW, cardH, 28);
      ctx.fill();
      ctx.strokeStyle = style.cardBorder;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    const cx = pad + contentW / 2;
    ctx.textAlign = "center";
    ctx.fillStyle = style.mutedColor;
    ctx.font = `800 ${Math.round(base * 0.03)}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
    ctx.fillText("#1 SPOTLIGHT", cx, cardY + Math.round(cardH * 0.28));

    const fontSans = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    const fittedSpotlight = fitCanvasLabel(
      ctx,
      winner.label,
      contentW - 56,
      900,
      Math.round(base * 0.075),
      Math.round(base * 0.036),
      fontSans
    );
    ctx.fillStyle = style.textColor;
    ctx.font = `900 ${fittedSpotlight.fontSize}px ${fontSans}`;
    ctx.fillText(fittedSpotlight.text, cx, cardY + Math.round(cardH * 0.55));

    const unitLabel =
      winner.count === 1 && unit === "searches"
        ? "search"
        : winner.count === 1 && unit.endsWith("s")
          ? unit.slice(0, -1)
          : unit;
    ctx.fillStyle = style.mutedColor;
    ctx.font = `700 ${Math.round(base * 0.042)}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
    ctx.fillText(
      unitLabel ? `${formatCount(winner.count)} ${unitLabel}` : formatCount(winner.count),
      cx,
      cardY + Math.round(cardH * 0.76)
    );
  } else if (items.length > 0) {
    const formatUnit = (count: number) =>
      count === 1 && unit === "searches"
        ? "search"
        : count === 1 && unit.endsWith("s")
          ? unit.slice(0, -1)
          : unit;

    const heroGap = Math.round(availableH * 0.035);
    const heroH = Math.min(Math.round(base * 0.125), Math.round(availableH * 0.22));
    const restCount = items.length - 1;
    const listAreaH = availableH - heroH - heroGap;
    const rowH = restCount > 0 ? Math.min(Math.round(base * 0.088), Math.floor(listAreaH / restCount)) : 0;
    const totalBlockH = heroH + (restCount > 0 ? heroGap + rowH * restCount : 0);
    const startY = y + Math.max(0, Math.round((availableH - totalBlockH) / 2));

    // #1 Hero Winner Card
    const winner = items[0];
    ctx.fillStyle = isLight ? "rgba(0,0,0,0.06)" : "rgba(255,255,255,0.12)";
    ctx.beginPath();
    ctx.roundRect(pad, startY, contentW, heroH, 20);
    ctx.fill();
    ctx.strokeStyle = style.cardBorder;
    ctx.lineWidth = 2;
    ctx.stroke();

    const fontSans = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    const heroFontSize = Math.round(heroH * 0.4);
    const heroMidY = startY + Math.round(heroH * 0.58);
    const heroUnit = formatUnit(winner.count);
    const heroCountText = heroUnit
      ? `${formatCount(winner.count)} ${heroUnit}`
      : formatCount(winner.count);
    ctx.font = `800 ${Math.round(heroFontSize * 0.9)}px ${fontSans}`;
    const heroCountW = ctx.measureText(heroCountText).width;
    const maxHeroLabelW = Math.max(80, contentW - 48 - heroCountW - 28);
    const fittedHero = fitCanvasLabel(
      ctx,
      `#1  ${winner.label}`,
      maxHeroLabelW,
      900,
      heroFontSize,
      Math.round(heroFontSize * 0.48),
      fontSans
    );

    ctx.fillStyle = style.textColor;
    ctx.font = `900 ${fittedHero.fontSize}px ${fontSans}`;
    ctx.textAlign = "left";
    ctx.fillText(fittedHero.text, pad + 24, heroMidY);

    ctx.fillStyle = style.textColor;
    ctx.font = `800 ${Math.round(heroFontSize * 0.9)}px ${fontSans}`;
    ctx.textAlign = "right";
    ctx.fillText(heroCountText, pad + contentW - 24, heroMidY);

    // #2..N Clean Unified List
    if (restCount > 0) {
      const listY = startY + heroH + heroGap;
      const listH = rowH * restCount;
      ctx.fillStyle = isLight ? "rgba(0,0,0,0.03)" : "rgba(255,255,255,0.05)";
      ctx.beginPath();
      ctx.roundRect(pad, listY, contentW, listH, 20);
      ctx.fill();

      const rowFontSize = Math.round(rowH * 0.4);
      items.slice(1).forEach((item, idx) => {
        const ry = listY + idx * rowH;
        if (idx > 0) {
          ctx.strokeStyle = isLight ? "rgba(0,0,0,0.08)" : "rgba(255,255,255,0.1)";
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(pad + 22, ry);
          ctx.lineTo(pad + contentW - 22, ry);
          ctx.stroke();
        }

        const midY = ry + Math.round(rowH * 0.58);
        ctx.fillStyle = style.mutedColor;
        ctx.font = `700 ${Math.round(rowFontSize * 0.92)}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
        ctx.textAlign = "left";
        ctx.fillText(`${idx + 2}`, pad + 24, midY);

        const rowUnit = formatUnit(item.count);
        const countText = rowUnit ? `${formatCount(item.count)} ${rowUnit}` : formatCount(item.count);
        ctx.font = `700 ${Math.round(rowFontSize * 0.92)}px ${fontSans}`;
        const countW = ctx.measureText(countText).width;
        const maxRowLabelW = Math.max(80, contentW - 84 - countW - 24);
        const fittedRow = fitCanvasLabel(
          ctx,
          item.label,
          maxRowLabelW,
          600,
          rowFontSize,
          Math.round(rowFontSize * 0.5),
          fontSans
        );

        ctx.fillStyle = style.textColor;
        ctx.font = `600 ${fittedRow.fontSize}px ${fontSans}`;
        ctx.fillText(fittedRow.text, pad + 60, midY);

        ctx.fillStyle = style.mutedColor;
        ctx.font = `700 ${Math.round(rowFontSize * 0.92)}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
        ctx.textAlign = "right";
        ctx.fillText(countText, pad + contentW - 24, midY);
      });
    }
  }

  ctx.textAlign = "left";
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/png")
  );
  if (!blob) return;

  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${username}-${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.png`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export interface SummaryPalette {
  heading: string;
  muted: string;
  divider: string;
  pillBg: string;
  pillText: string;
  primaryBannerBg: string;
  primaryBannerText: string;
  primaryBannerSub: string;
  accentBannerBg: string;
  accentBannerText: string;
  frameBorder: string;
}

export function getSummaryPalette(styleId: PosterStyleId): SummaryPalette {
  switch (styleId) {
    case "editorial":
      return {
        heading: "#1b3a2b",
        muted: "#3e5448",
        divider: "rgba(27,58,43,0.28)",
        pillBg: "#b84a1c",
        pillText: "#ffffff",
        primaryBannerBg: "#1b3a2b",
        primaryBannerText: "#f5efe6",
        primaryBannerSub: "rgba(245,239,230,0.86)",
        accentBannerBg: "#b84a1c",
        accentBannerText: "#ffffff",
        frameBorder: "#1b3a2b",
      };
    case "minimal":
      return {
        heading: "#111111",
        muted: "#52525b",
        divider: "rgba(17,17,17,0.18)",
        pillBg: "#3f3f46",
        pillText: "#ffffff",
        primaryBannerBg: "#111111",
        primaryBannerText: "#ffffff",
        primaryBannerSub: "rgba(255,255,255,0.82)",
        accentBannerBg: "#3f3f46",
        accentBannerText: "#ffffff",
        frameBorder: "#111111",
      };
    case "amoled":
      return {
        heading: "#f5f5f5",
        muted: "#a1a1aa",
        divider: "rgba(255,255,255,0.22)",
        pillBg: "#3f3f46",
        pillText: "#ffffff",
        primaryBannerBg: "#f5f5f5",
        primaryBannerText: "#09090b",
        primaryBannerSub: "#3f3f46",
        accentBannerBg: "#27272a",
        accentBannerText: "#f5f5f5",
        frameBorder: "rgba(255,255,255,0.4)",
      };
    case "ocean":
      return {
        heading: "#123537",
        muted: "#3f5e60",
        divider: "rgba(18,53,55,0.24)",
        pillBg: "#0f766e",
        pillText: "#ffffff",
        primaryBannerBg: "#123537",
        primaryBannerText: "#eef4f1",
        primaryBannerSub: "rgba(238,244,241,0.85)",
        accentBannerBg: "#0f766e",
        accentBannerText: "#ffffff",
        frameBorder: "#123537",
      };
    case "sunset":
      return {
        heading: "#2c1810",
        muted: "#6b4c3b",
        divider: "rgba(44,24,16,0.24)",
        pillBg: "#c2410c",
        pillText: "#ffffff",
        primaryBannerBg: "#2c1810",
        primaryBannerText: "#faf2e6",
        primaryBannerSub: "rgba(250,242,230,0.85)",
        accentBannerBg: "#c2410c",
        accentBannerText: "#ffffff",
        frameBorder: "#2c1810",
      };
    case "midnight":
      return {
        heading: "#f8fafc",
        muted: "#94a3b8",
        divider: "rgba(248,250,252,0.22)",
        pillBg: "#0284c7",
        pillText: "#ffffff",
        primaryBannerBg: "#f8fafc",
        primaryBannerText: "#090e1a",
        primaryBannerSub: "#334155",
        accentBannerBg: "#0284c7",
        accentBannerText: "#ffffff",
        frameBorder: "rgba(248,250,252,0.45)",
      };
    case "cyber":
      return {
        heading: "#1e1b4b",
        muted: "#4c4875",
        divider: "rgba(30,27,75,0.22)",
        pillBg: "#6d28d9",
        pillText: "#ffffff",
        primaryBannerBg: "#1e1b4b",
        primaryBannerText: "#f3f1fa",
        primaryBannerSub: "rgba(243,241,250,0.85)",
        accentBannerBg: "#6d28d9",
        accentBannerText: "#ffffff",
        frameBorder: "#1e1b4b",
      };
    case "velvet":
      return {
        heading: "#4c1125",
        muted: "#7c3f52",
        divider: "rgba(76,17,37,0.22)",
        pillBg: "#be185d",
        pillText: "#ffffff",
        primaryBannerBg: "#4c1125",
        primaryBannerText: "#fbf0f2",
        primaryBannerSub: "rgba(251,240,242,0.86)",
        accentBannerBg: "#be185d",
        accentBannerText: "#ffffff",
        frameBorder: "#4c1125",
      };
    case "insta":
    default:
      return {
        heading: "#2b1438",
        muted: "#6d485d",
        divider: "rgba(43,20,56,0.22)",
        pillBg: "#e1306c",
        pillText: "#ffffff",
        primaryBannerBg: "#2b1438",
        primaryBannerText: "#fff4ed",
        primaryBannerSub: "rgba(255,244,237,0.85)",
        accentBannerBg: "#e1306c",
        accentBannerText: "#ffffff",
        frameBorder: "#2b1438",
      };
  }
}

function wrapCanvasLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length >= maxLines) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines.slice(0, maxLines);
}

const imageCache = new Map<string, Promise<HTMLImageElement | null>>();

export function loadImageForCanvas(src: string): Promise<HTMLImageElement | null> {
  const existing = imageCache.get(src);
  if (existing) return existing;

  const promise = new Promise<HTMLImageElement | null>((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    const timer = setTimeout(() => resolve(null), 4000);
    img.onload = () => {
      clearTimeout(timer);
      resolve(img);
    };
    img.onerror = () => {
      clearTimeout(timer);
      imageCache.delete(src);
      resolve(null);
    };
    img.src = src;
  });

  imageCache.set(src, promise);
  return promise;
}

export async function downloadSummaryPosterPng(options: {
  username: string;
  yearLabel: string;
  avatarSrc?: string | null;
  personaTitle: string;
  personaSubtitle: string;
  personaDescription: string;
  topStats: Array<{ label: string; value: string }>;
  bottomStats: Array<{ label: string; value: string }>;
  styleId: PosterStyleId;
  ratio: CardRatio;
}): Promise<void> {
  const {
    username,
    yearLabel,
    avatarSrc,
    personaTitle,
    personaSubtitle,
    personaDescription,
    topStats,
    bottomStats,
    styleId,
    ratio,
  } = options;

  const style = POSTER_STYLES.find((s) => s.id === styleId) ?? POSTER_STYLES[0];
  const pal = getSummaryPalette(styleId);
  const { width, height } = getDims(ratio);
  const base = Math.min(width, height);
  const isWide = ratio === "wide";

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const grad = ctx.createLinearGradient(0, 0, width, height);
  grad.addColorStop(0, style.colors[0]);
  grad.addColorStop(0.5, style.colors[1]);
  grad.addColorStop(1, style.colors[2]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  const padX = Math.round(width * 0.065);
  const contentW = width - padX * 2;
  const cx = width / 2;
  const serif = 'Georgia, "Times New Roman", serif';
  const sans = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';

  // Header
  const titleSz = Math.round(height * (isWide ? 0.056 : 0.048));
  let y = Math.round(height * 0.075);
  ctx.fillStyle = pal.heading;
  ctx.textAlign = "center";
  ctx.font = `700 ${titleSz}px ${serif}`;
  ctx.fillText("Your Instagram,", cx, y);
  y += Math.round(titleSz * 1.05);
  ctx.fillText("Wrapped", cx, y);

  // Subtitle with side lines
  y += Math.round(height * 0.028);
  const subSz = Math.round(height * (isWide ? 0.024 : 0.02));
  ctx.font = `500 ${subSz}px ${sans}`;
  const subText = `Your ${yearLabel} in scroll`;
  const subW = ctx.measureText(subText).width;
  const lineGap = Math.round(width * 0.03);
  const lineW = Math.max(24, (contentW - subW - lineGap * 2) / 2);
  ctx.strokeStyle = pal.pillBg;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(padX, y - subSz * 0.3);
  ctx.lineTo(padX + lineW, y - subSz * 0.3);
  ctx.moveTo(width - padX - lineW, y - subSz * 0.3);
  ctx.lineTo(width - padX, y - subSz * 0.3);
  ctx.stroke();
  ctx.fillStyle = pal.heading;
  ctx.fillText(subText, cx, y);

  // Profile photo frame
  const photoSz = Math.round(height * (isWide ? 0.145 : 0.135));
  const photoX = cx - photoSz / 2;
  const photoY = y + Math.round(height * 0.022);
  const loadedImg = avatarSrc ? await loadImageForCanvas(avatarSrc) : null;

  ctx.save();
  ctx.beginPath();
  ctx.rect(photoX, photoY, photoSz, photoSz);
  ctx.clip();
  if (loadedImg) {
    const imgAspect = loadedImg.width / loadedImg.height;
    let drawW = photoSz;
    let drawH = photoSz;
    let drawX = photoX;
    let drawY = photoY;
    if (imgAspect > 1) {
      drawW = photoSz * imgAspect;
      drawX = photoX - (drawW - photoSz) / 2;
    } else {
      drawH = photoSz / imgAspect;
      drawY = photoY - (drawH - photoSz) / 2;
    }
    ctx.drawImage(loadedImg, drawX, drawY, drawW, drawH);
  } else {
    ctx.fillStyle = pal.primaryBannerBg;
    ctx.fillRect(photoX, photoY, photoSz, photoSz);
    const initials =
      username.replace(/^@/, "").slice(0, 2).toUpperCase() || "IG";
    ctx.fillStyle = pal.primaryBannerText;
    ctx.font = `700 ${Math.round(photoSz * 0.36)}px ${serif}`;
    ctx.textAlign = "center";
    ctx.fillText(initials, cx, photoY + Math.round(photoSz * 0.62));
  }
  ctx.restore();

  ctx.strokeStyle = pal.frameBorder;
  ctx.lineWidth = Math.max(2, Math.round(base * 0.003));
  ctx.strokeRect(photoX, photoY, photoSz, photoSz);

  // @username
  y = photoY + photoSz + Math.round(height * 0.032);
  const userSz = Math.round(height * (isWide ? 0.03 : 0.026));
  ctx.fillStyle = pal.heading;
  ctx.font = `700 ${userSz}px ${sans}`;
  ctx.textAlign = "center";
  ctx.fillText(`@${username.replace(/^@/, "")}`, cx, y);

  // PERSONAL JOURNEY pill
  y += Math.round(height * 0.016);
  const pillW = Math.round(contentW * 0.48);
  const pillH = Math.round(height * 0.034);
  ctx.fillStyle = pal.pillBg;
  ctx.fillRect(cx - pillW / 2, y, pillW, pillH);
  ctx.fillStyle = pal.pillText;
  ctx.font = `700 ${Math.round(pillH * 0.48)}px ${sans}`;
  ctx.fillText("PERSONAL JOURNEY", cx, y + Math.round(pillH * 0.68));

  // Helper to draw a 3-col stat row
  const drawStatRow = (
    stats: Array<{ label: string; value: string }>,
    topY: number
  ) => {
    const colW = contentW / 3;
    const valSz = Math.round(height * (isWide ? 0.036 : 0.031));
    const lblSz = Math.round(height * (isWide ? 0.017 : 0.015));
    const rowH = valSz + lblSz + Math.round(height * 0.018);

    stats.slice(0, 3).forEach((s, i) => {
      const colCx = padX + colW * i + colW / 2;
      ctx.textAlign = "center";
      ctx.fillStyle = pal.heading;
      ctx.font = `700 ${valSz}px ${serif}`;
      ctx.fillText(s.value, colCx, topY + valSz);
      ctx.fillStyle = pal.muted;
      ctx.font = `500 ${lblSz}px ${sans}`;
      ctx.fillText(s.label, colCx, topY + valSz + Math.round(lblSz * 1.45));

      if (i > 0) {
        const divX = padX + colW * i;
        ctx.strokeStyle = pal.divider;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(divX, topY + 4);
        ctx.lineTo(divX, topY + rowH - 2);
        ctx.stroke();
      }
    });
    return topY + rowH;
  };

  // Top 3 stats
  y = drawStatRow(topStats, y + pillH + Math.round(height * 0.022));

  // Primary Banner: YOUR INSTAGRAM ERA
  y += Math.round(height * 0.024);
  const eraPadY = Math.round(height * 0.022);
  const eraLblSz = Math.round(height * 0.014);
  const eraTitleSz = Math.round(height * (isWide ? 0.042 : 0.036));
  const eraSubSz = Math.round(height * (isWide ? 0.02 : 0.017));
  const eraH = eraPadY * 2 + eraLblSz + eraTitleSz + eraSubSz + Math.round(height * 0.028);

  ctx.fillStyle = pal.primaryBannerBg;
  ctx.fillRect(padX, y, contentW, eraH);

  ctx.textAlign = "center";
  ctx.fillStyle = pal.primaryBannerSub;
  ctx.font = `700 ${eraLblSz}px ${sans}`;
  ctx.fillText("YOUR INSTAGRAM ERA", cx, y + eraPadY + eraLblSz);

  let fittedEraSz = eraTitleSz;
  while (fittedEraSz > Math.round(eraTitleSz * 0.6)) {
    ctx.font = `700 ${fittedEraSz}px ${serif}`;
    if (ctx.measureText(personaTitle).width <= contentW - 40) break;
    fittedEraSz -= 2;
  }
  ctx.fillStyle = pal.primaryBannerText;
  ctx.font = `700 ${fittedEraSz}px ${serif}`;
  ctx.fillText(
    personaTitle,
    cx,
    y + eraPadY + eraLblSz + Math.round(eraTitleSz * 1.15)
  );

  ctx.fillStyle = pal.primaryBannerSub;
  ctx.font = `500 ${eraSubSz}px ${sans}`;
  const subLines = wrapCanvasLines(ctx, personaSubtitle, contentW - 48, 1);
  if (subLines[0]) {
    ctx.fillText(
      subLines[0],
      cx,
      y + eraPadY + eraLblSz + Math.round(eraTitleSz * 1.15) + Math.round(eraSubSz * 1.7)
    );
  }

  // Nutshell section
  y += eraH + Math.round(height * 0.026);
  const nutLblSz = Math.round(height * 0.015);
  ctx.fillStyle = pal.heading;
  ctx.font = `700 ${nutLblSz}px ${sans}`;
  ctx.textAlign = "center";
  ctx.fillText(`YOUR ${yearLabel.toUpperCase()} IN A NUTSHELL`, cx, y + nutLblSz);

  y = drawStatRow(bottomStats, y + nutLblSz + Math.round(height * 0.016));

  // Accent Banner: YOUR INSTAGRAM STORY
  y += Math.round(height * 0.024);
  const storyPadY = Math.round(height * 0.02);
  const storyLblSz = Math.round(height * 0.014);
  const storyTextSz = Math.round(height * (isWide ? 0.021 : 0.018));
  ctx.font = `500 ${storyTextSz}px ${sans}`;
  const storyLines = wrapCanvasLines(ctx, personaDescription, contentW - 56, 3);
  const storyH =
    storyPadY * 2 +
    storyLblSz +
    Math.round(storyTextSz * 1.45) * Math.max(1, storyLines.length) +
    Math.round(height * 0.016);

  ctx.fillStyle = pal.accentBannerBg;
  ctx.fillRect(padX, y, contentW, storyH);

  ctx.textAlign = "center";
  ctx.fillStyle = pal.accentBannerText;
  ctx.font = `700 ${storyLblSz}px ${sans}`;
  ctx.fillText("YOUR INSTAGRAM STORY", cx, y + storyPadY + storyLblSz);

  ctx.font = `500 ${storyTextSz}px ${sans}`;
  storyLines.forEach((line, idx) => {
    ctx.fillText(
      line,
      cx,
      y + storyPadY + storyLblSz + Math.round(storyTextSz * 1.6) + idx * Math.round(storyTextSz * 1.4)
    );
  });

  const brandY = Math.min(height - Math.round(height * 0.022), y + storyH + Math.round(height * 0.024));
  ctx.fillStyle = pal.muted;
  ctx.font = `600 ${Math.round(height * 0.014)}px ${sans}`;
  ctx.textAlign = "center";
  ctx.fillText("by InstaWrapped", cx, brandY);

  ctx.textAlign = "left";
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/png")
  );
  if (!blob) return;

  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${username}-wrapped-summary.png`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
