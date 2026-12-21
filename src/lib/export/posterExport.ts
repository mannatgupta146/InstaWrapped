import { formatCount } from "@/lib/formatters";
import type { RankedItem } from "@/types";
import type { CardRatio } from "./mediaExport";

export type PosterStyleId =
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
    id: "insta",
    label: "Insta Gradient",
    colors: ["#1a0b2e", "#be185d", "#f97316"],
    textColor: "#ffffff",
    mutedColor: "rgba(255,255,255,0.78)",
    cardBg: "rgba(255,255,255,0.12)",
    cardBorder: "rgba(255,255,255,0.25)",
    barColor: "#ffffff",
    twBg: "bg-linear-to-br from-[#1a0b2e] via-[#be185d] to-[#f97316] text-white",
  },
  {
    id: "midnight",
    label: "Midnight Purple",
    colors: ["#09090b", "#4c1d95", "#2563eb"],
    textColor: "#ffffff",
    mutedColor: "rgba(255,255,255,0.75)",
    cardBg: "rgba(255,255,255,0.1)",
    cardBorder: "rgba(255,255,255,0.2)",
    barColor: "#60a5fa",
    twBg: "bg-linear-to-br from-[#09090b] via-[#4c1d95] to-[#2563eb] text-white",
  },
  {
    id: "ocean",
    label: "Ocean Teal",
    colors: ["#022c22", "#0d9488", "#0284c7"],
    textColor: "#ffffff",
    mutedColor: "rgba(255,255,255,0.78)",
    cardBg: "rgba(255,255,255,0.12)",
    cardBorder: "rgba(255,255,255,0.25)",
    barColor: "#5eead4",
    twBg: "bg-linear-to-br from-[#022c22] via-[#0d9488] to-[#0284c7] text-white",
  },
  {
    id: "sunset",
    label: "Sunset Flame",
    colors: ["#450a0a", "#dc2626", "#f59e0b"],
    textColor: "#ffffff",
    mutedColor: "rgba(255,255,255,0.78)",
    cardBg: "rgba(255,255,255,0.12)",
    cardBorder: "rgba(255,255,255,0.25)",
    barColor: "#fde68a",
    twBg: "bg-linear-to-br from-[#450a0a] via-[#dc2626] to-[#f59e0b] text-white",
  },
  {
    id: "cyber",
    label: "Cyber Neon",
    colors: ["#090d16", "#0284c7", "#a855f7"],
    textColor: "#ffffff",
    mutedColor: "rgba(255,255,255,0.78)",
    cardBg: "rgba(255,255,255,0.12)",
    cardBorder: "rgba(255,255,255,0.25)",
    barColor: "#38bdf8",
    twBg: "bg-linear-to-br from-[#090d16] via-[#0284c7] to-[#a855f7] text-white",
  },
  {
    id: "velvet",
    label: "Rose Velvet",
    colors: ["#2e0219", "#be185d", "#fb7185"],
    textColor: "#ffffff",
    mutedColor: "rgba(255,255,255,0.78)",
    cardBg: "rgba(255,255,255,0.12)",
    cardBorder: "rgba(255,255,255,0.25)",
    barColor: "#fda4af",
    twBg: "bg-linear-to-br from-[#2e0219] via-[#be185d] to-[#fb7185] text-white",
  },
  {
    id: "minimal",
    label: "Minimal Light",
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
    label: "Minimal Black",
    colors: ["#000000", "#0a0a0a", "#171717"],
    textColor: "#f5f5f5",
    mutedColor: "#a8a8a8",
    cardBg: "#121212",
    cardBorder: "#262626",
    barColor: "#0095f6",
    twBg: "bg-black text-[#f5f5f5] border border-[#262626]",
  },
];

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

    ctx.fillStyle = style.textColor;
    ctx.font = `900 ${Math.round(base * 0.075)}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
    ctx.fillText(winner.label, cx, cardY + Math.round(cardH * 0.55));

    const unitLabel =
      winner.count === 1 && unit === "searches"
        ? "search"
        : winner.count === 1 && unit.endsWith("s")
          ? unit.slice(0, -1)
          : unit;
    ctx.fillStyle = style.mutedColor;
    ctx.font = `700 ${Math.round(base * 0.042)}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
    ctx.fillText(
      `${formatCount(winner.count)} ${unitLabel}`,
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

    const heroFontSize = Math.round(heroH * 0.4);
    const heroMidY = startY + Math.round(heroH * 0.58);
    const heroCountText = `${formatCount(winner.count)} ${formatUnit(winner.count)}`;
    ctx.font = `800 ${Math.round(heroFontSize * 0.9)}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
    const heroCountW = ctx.measureText(heroCountText).width;
    const maxHeroLabelW = contentW - 48 - heroCountW - 20;
    let fittedHeroSz = heroFontSize;
    while (fittedHeroSz > Math.round(heroFontSize * 0.62)) {
      ctx.font = `900 ${fittedHeroSz}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
      if (ctx.measureText(`#1  ${winner.label}`).width <= maxHeroLabelW) break;
      fittedHeroSz -= 2;
    }

    ctx.fillStyle = style.textColor;
    ctx.font = `900 ${fittedHeroSz}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
    ctx.textAlign = "left";
    ctx.fillText(`#1  ${winner.label}`, pad + 24, heroMidY);

    ctx.fillStyle = style.textColor;
    ctx.font = `800 ${Math.round(heroFontSize * 0.9)}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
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

        const countText = `${formatCount(item.count)} ${formatUnit(item.count)}`;
        ctx.font = `700 ${Math.round(rowFontSize * 0.92)}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
        const countW = ctx.measureText(countText).width;
        const maxRowLabelW = contentW - 84 - countW - 16;
        let fittedRowSz = rowFontSize;
        while (fittedRowSz > Math.round(rowFontSize * 0.64)) {
          ctx.font = `600 ${fittedRowSz}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
          if (ctx.measureText(item.label).width <= maxRowLabelW) break;
          fittedRowSz -= 2;
        }

        ctx.fillStyle = style.textColor;
        ctx.font = `600 ${fittedRowSz}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
        ctx.fillText(item.label, pad + 60, midY);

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
