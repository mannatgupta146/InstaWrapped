export type CardRatio = "9:16" | "4:5" | "1:1";
export type CardStyleId =
  | "noir"
  | "alabaster"
  | "amber"
  | "tangerine"
  | "crimson"
  | "velvet"
  | "cobalt"
  | "sage";

export interface CardStylePreset {
  id: CardStyleId;
  name: string;
  swatch: string;
  bgStart: string;
  bgEnd: string;
  glow1: string;
  glow2: string;
  cardBg: string;
  border: string;
  textMain: string;
  textMuted: string;
  accent: string;
}

export const RATIO_DIMENSIONS: Record<
  CardRatio,
  { w: number; h: number; label: string }
> = {
  "9:16": { w: 1080, h: 1920, label: "Story 9:16" },
  "4:5": { w: 1080, h: 1350, label: "Feed 4:5" },
  "1:1": { w: 1080, h: 1080, label: "Square 1:1" },
};

export const CARD_STYLES: CardStylePreset[] = [
  {
    id: "noir",
    name: "Noir",
    swatch: "#18181b",
    bgStart: "#0c0c0e",
    bgEnd: "#151518",
    glow1: "rgba(244, 180, 196, 0.09)",
    glow2: "rgba(180, 190, 220, 0.06)",
    cardBg: "rgba(255, 255, 255, 0.04)",
    border: "rgba(255, 255, 255, 0.09)",
    textMain: "#f4f4f5",
    textMuted: "#a1a1aa",
    accent: "#e2a3b3",
  },
  {
    id: "alabaster",
    name: "Alabaster",
    swatch: "#f3f1ec",
    bgStart: "#faf9f6",
    bgEnd: "#f1efe9",
    glow1: "rgba(194, 65, 107, 0.06)",
    glow2: "rgba(120, 113, 108, 0.05)",
    cardBg: "rgba(255, 255, 255, 0.78)",
    border: "rgba(24, 24, 27, 0.08)",
    textMain: "#1c1917",
    textMuted: "#78716c",
    accent: "#b84068",
  },
  {
    id: "amber",
    name: "Amber",
    swatch: "#ca8a04",
    bgStart: "#16120b",
    bgEnd: "#1f190f",
    glow1: "rgba(245, 196, 81, 0.12)",
    glow2: "rgba(217, 155, 38, 0.08)",
    cardBg: "rgba(255, 255, 255, 0.045)",
    border: "rgba(245, 196, 81, 0.14)",
    textMain: "#fefce8",
    textMuted: "#d6c79c",
    accent: "#f5c451",
  },
  {
    id: "tangerine",
    name: "Tangerine",
    swatch: "#ea580c",
    bgStart: "#19100c",
    bgEnd: "#231510",
    glow1: "rgba(251, 146, 60, 0.13)",
    glow2: "rgba(234, 88, 12, 0.08)",
    cardBg: "rgba(255, 255, 255, 0.045)",
    border: "rgba(251, 146, 60, 0.14)",
    textMain: "#fff7ed",
    textMuted: "#fed7aa",
    accent: "#fb923c",
  },
  {
    id: "crimson",
    name: "Crimson",
    swatch: "#dc2626",
    bgStart: "#190c0f",
    bgEnd: "#231015",
    glow1: "rgba(248, 113, 113, 0.13)",
    glow2: "rgba(225, 29, 72, 0.08)",
    cardBg: "rgba(255, 255, 255, 0.045)",
    border: "rgba(248, 113, 113, 0.14)",
    textMain: "#fef2f2",
    textMuted: "#fecaca",
    accent: "#f87171",
  },
  {
    id: "velvet",
    name: "Velvet",
    swatch: "#6d28d9",
    bgStart: "#0f0d16",
    bgEnd: "#181326",
    glow1: "rgba(167, 139, 250, 0.14)",
    glow2: "rgba(232, 121, 249, 0.08)",
    cardBg: "rgba(255, 255, 255, 0.045)",
    border: "rgba(196, 181, 253, 0.12)",
    textMain: "#f5f3ff",
    textMuted: "#b4aec4",
    accent: "#a78bfa",
  },
  {
    id: "cobalt",
    name: "Cobalt",
    swatch: "#2563eb",
    bgStart: "#0c1320",
    bgEnd: "#121d30",
    glow1: "rgba(96, 165, 250, 0.13)",
    glow2: "rgba(129, 140, 248, 0.08)",
    cardBg: "rgba(255, 255, 255, 0.045)",
    border: "rgba(147, 197, 253, 0.13)",
    textMain: "#eff6ff",
    textMuted: "#bfdbfe",
    accent: "#60a5fa",
  },
  {
    id: "sage",
    name: "Sage",
    swatch: "#059669",
    bgStart: "#0e1614",
    bgEnd: "#14201c",
    glow1: "rgba(110, 231, 183, 0.11)",
    glow2: "rgba(52, 211, 153, 0.07)",
    cardBg: "rgba(255, 255, 255, 0.04)",
    border: "rgba(167, 243, 208, 0.12)",
    textMain: "#ecfdf5",
    textMuted: "#a7f3d0",
    accent: "#6ee7b7",
  },
];

export function drawBackgroundPattern(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  st: CardStylePreset
) {
  ctx.save();
  ctx.strokeStyle = st.textMain;
  ctx.lineWidth = 1;

  switch (st.id) {
    case "noir": {
      ctx.globalAlpha = 0.032;
      const step = 90;
      for (let x = step; x < w; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let y = step; y < h; y += step) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
      break;
    }
    case "alabaster": {
      ctx.globalAlpha = 0.045;
      const step = 44;
      for (let y = step; y < h; y += step) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
      break;
    }
    case "amber": {
      ctx.globalAlpha = 0.05;
      ctx.strokeStyle = st.accent;
      for (let i = -3; i < 8; i++) {
        ctx.lineWidth = 2 + (i % 3);
        ctx.beginPath();
        ctx.moveTo(w * 0.65 + i * 110, -40);
        ctx.lineTo(w * 0.1 + i * 150, h + 40);
        ctx.stroke();
      }
      break;
    }
    case "tangerine": {
      ctx.globalAlpha = 0.04;
      ctx.strokeStyle = st.accent;
      const step = 46;
      for (let d = -h; d < w + h; d += step) {
        ctx.beginPath();
        ctx.moveTo(d, 0);
        ctx.lineTo(d - h * 0.55, h);
        ctx.stroke();
      }
      break;
    }
    case "crimson": {
      ctx.globalAlpha = 0.045;
      ctx.strokeStyle = st.accent;
      ctx.lineWidth = 1.5;
      for (let x = 40; x < w; x += 68) {
        ctx.beginPath();
        for (let y = 0; y <= h; y += 24) {
          const offset = Math.sin(y * 0.004 + x * 0.02) * 18;
          if (y === 0) ctx.moveTo(x + offset, y);
          else ctx.lineTo(x + offset, y);
        }
        ctx.stroke();
      }
      break;
    }
    case "velvet": {
      ctx.globalAlpha = 0.055;
      ctx.strokeStyle = st.accent;
      ctx.lineWidth = 1.5;
      for (let row = 0; row < 14; row++) {
        const baseY = (h / 14) * (row + 0.5);
        ctx.beginPath();
        for (let x = 0; x <= w; x += 24) {
          const offset = Math.sin(x * 0.005 + row * 0.6) * 28;
          if (x === 0) ctx.moveTo(x, baseY + offset);
          else ctx.lineTo(x, baseY + offset);
        }
        ctx.stroke();
      }
      break;
    }
    case "cobalt": {
      ctx.globalAlpha = 0.05;
      ctx.strokeStyle = st.accent;
      ctx.lineWidth = 1.4;
      for (let baseY = 60; baseY < h; baseY += 56) {
        ctx.beginPath();
        for (let x = 0; x <= w; x += 20) {
          const wave =
            Math.sin(x * 0.007 + baseY * 0.01) * 16 +
            Math.cos(x * 0.013) * 7;
          if (x === 0) ctx.moveTo(x, baseY + wave);
          else ctx.lineTo(x, baseY + wave);
        }
        ctx.stroke();
      }
      break;
    }
    case "sage": {
      ctx.globalAlpha = 0.035;
      ctx.strokeStyle = st.accent;
      const step = 64;
      for (let d = -h; d < w + h; d += step) {
        ctx.beginPath();
        ctx.moveTo(d, 0);
        ctx.lineTo(d + h, h);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(d, h);
        ctx.lineTo(d + h, 0);
        ctx.stroke();
      }
      break;
    }
  }

  ctx.restore();
}
