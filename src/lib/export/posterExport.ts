import { formatCount } from "@/lib/formatters";
import type { RankedItem } from "@/types";
import type { CardRatio } from "./mediaExport";

export type PosterStyleId = "insta" | "midnight" | "minimal" | "ocean";
export type PosterShapeId = "orbs" | "rings" | "cubes" | "none";

export const POSTER_SHAPES: Array<{ id: PosterShapeId; label: string }> = [
  { id: "orbs", label: "3D Spheres" },
  { id: "rings", label: "Glass Rings" },
  { id: "cubes", label: "3D Cubes" },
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
    id: "minimal",
    label: "Minimal Clean",
    colors: ["#ffffff", "#fafafa", "#efefef"],
    textColor: "#262626",
    mutedColor: "#737373",
    cardBg: "#ffffff",
    cardBorder: "#dbdbdb",
    barColor: "#0095f6",
    twBg: "bg-white text-[#262626] border border-[#dbdbdb]",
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
    drawCube(width * 0.86, height * 0.18, base * 0.24, 0.28);
    drawCube(width * 0.12, height * 0.82, base * 0.2, -0.24);
  }

  const pad = Math.round(width * 0.08);
  const contentW = width - pad * 2;
  let y = Math.round(height * 0.08);

  // Header
  ctx.fillStyle = style.mutedColor;
  ctx.font = `700 ${Math.round(base * 0.022)}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
  ctx.fillText(`@${username.toUpperCase()} • INSTA WRAPPED`, pad, y);

  y += Math.round(base * 0.055);
  ctx.fillStyle = style.textColor;
  ctx.font = `900 ${Math.round(base * 0.052)}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
  ctx.fillText(title, pad, y);

  y += Math.round(base * 0.045);

  const maxCount = items[0]?.count || 1;
  const availableH = height - y - Math.round(height * 0.08);

  if (items.length === 1 && items[0]) {
    const winner = items[0];
    const cardH = Math.round(availableH * 0.56);
    const cardY = y + Math.round((availableH - cardH) / 2);

    ctx.fillStyle = style.cardBg;
    ctx.beginPath();
    ctx.roundRect(pad, cardY, contentW, cardH, 28);
    ctx.fill();
    ctx.strokeStyle = style.cardBorder;
    ctx.lineWidth = 2;
    ctx.stroke();

    const cx = pad + contentW / 2;
    ctx.textAlign = "center";
    ctx.fillStyle = style.mutedColor;
    ctx.font = `800 ${Math.round(base * 0.03)}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
    ctx.fillText("#1 SPOTLIGHT", cx, cardY + Math.round(cardH * 0.28));

    ctx.fillStyle = style.textColor;
    ctx.font = `900 ${Math.round(base * 0.075)}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
    ctx.fillText(winner.label, cx, cardY + Math.round(cardH * 0.55));

    const unitLabel =
      winner.count === 1 && unit.endsWith("s") ? unit.slice(0, -1) : unit;
    ctx.fillStyle = style.mutedColor;
    ctx.font = `700 ${Math.round(base * 0.042)}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
    ctx.fillText(
      `${formatCount(winner.count)} ${unitLabel}`,
      cx,
      cardY + Math.round(cardH * 0.76)
    );
  } else {
    const rowGap = Math.round(availableH * 0.022);
    const rowH = Math.min(
      Math.round(base * 0.095),
      Math.floor((availableH - rowGap * (items.length - 1)) / Math.max(1, items.length))
    );

    items.forEach((item, idx) => {
      const ry = y + idx * (rowH + rowGap);
      ctx.fillStyle = style.cardBg;
      ctx.beginPath();
      ctx.roundRect(pad, ry, contentW, rowH, 16);
      ctx.fill();

      ctx.strokeStyle = style.cardBorder;
      ctx.lineWidth = idx === 0 ? 2.5 : 1.5;
      ctx.stroke();

      const fontSize = Math.round(rowH * 0.36);
      const textY = ry + Math.round(rowH * 0.56);

      ctx.fillStyle = style.textColor;
      ctx.font = `700 ${fontSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
      ctx.textAlign = "left";
      ctx.fillText(`${idx + 1}. ${item.label}`, pad + 20, textY);

      ctx.fillStyle = style.mutedColor;
      ctx.font = `700 ${Math.round(fontSize * 0.9)}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
      ctx.textAlign = "right";
      const countText = `${formatCount(item.count)} ${
        item.count === 1 && unit.endsWith("s") ? unit.slice(0, -1) : unit
      }`;
      ctx.fillText(countText, pad + contentW - 20, textY);

      const barW = contentW - 40;
      const barY = ry + rowH - 12;
      ctx.fillStyle = style.cardBorder;
      ctx.fillRect(pad + 20, barY, barW, 4);
      ctx.fillStyle = style.barColor;
      ctx.fillRect(pad + 20, barY, Math.max(12, (item.count / maxCount) * barW), 4);
    });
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
