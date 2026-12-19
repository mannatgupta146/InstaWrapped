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
    bgStart: "#f7f4ee",
    bgEnd: "#ece6dc",
    glow1: "rgba(194, 65, 107, 0.08)",
    glow2: "rgba(120, 113, 108, 0.07)",
    cardBg: "rgba(255, 255, 255, 0.35)",
    border: "rgba(28, 25, 23, 0.12)",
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
      ctx.globalAlpha = 0.09;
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

export function drawCanvasBrandIcon(
  ctx: CanvasRenderingContext2D,
  rawUrl: string,
  x: number,
  y: number,
  size: number,
  monoColor: string
) {
  let host = "";
  try {
    host = new URL(rawUrl).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    host = "";
  }

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 24, size / 24);

  if (host === "chess.com" || host.endsWith(".chess.com")) {
    ctx.fillStyle = "#769656";
    ctx.fill(
      new Path2D(
        "M12 2.5a3.4 3.4 0 0 0-3.4 3.4c0 1.2.6 2.2 1.5 2.8l-1.3.7.4 1.3h1.6c-.4 2.6-1.4 5-3.3 6.8-.5.5-.8 1.2-.8 2v1h10.6v-1c0-.8-.3-1.5-.8-2-1.9-1.8-2.9-4.2-3.3-6.8h1.6l.4-1.3-1.3-.7c.9-.6 1.5-1.6 1.5-2.8A3.4 3.4 0 0 0 12 2.5Z"
      )
    );
    ctx.fillStyle = "#5D7E3F";
    ctx.fill(
      new Path2D(
        "M12 2.5c1.9 0 3.4 1.5 3.4 3.4 0 1.2-.6 2.2-1.5 2.8l1.3.7-.4 1.3h-1.6c.4 2.6 1.4 5 3.3 6.8.5.5.8 1.2.8 2v1H12v-18Z"
      )
    );
  } else if (host === "github.com" || host.endsWith(".github.com")) {
    ctx.fillStyle = monoColor;
    ctx.fill(
      new Path2D(
        "M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z"
      )
    );
  } else if (host === "youtube.com" || host.endsWith(".youtube.com") || host === "youtu.be") {
    ctx.fillStyle = "#FF0000";
    ctx.fill(
      new Path2D(
        "M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31.4 31.4 0 0 0 0 12a31.4 31.4 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31.4 31.4 0 0 0 24 12a31.4 31.4 0 0 0-.5-5.8Z"
      )
    );
    ctx.fillStyle = "#FFFFFF";
    ctx.fill(new Path2D("M9.6 15.6V8.4L15.8 12l-6.2 3.6Z"));
  } else if (host === "x.com" || host === "twitter.com" || host.endsWith(".twitter.com")) {
    ctx.fillStyle = monoColor;
    ctx.fill(
      new Path2D(
        "M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231 5.45-6.231Zm-1.161 17.52h1.833L7.084 4.126H5.117L17.083 19.77Z"
      )
    );
  } else if (host === "instagram.com" || host.endsWith(".instagram.com") || host === "instagr.am") {
    ctx.strokeStyle = "#E1306C";
    ctx.lineWidth = 2;
    ctx.stroke(new Path2D("M7 2h10a5 5 0 0 1 5 5v10a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5Z"));
    ctx.beginPath();
    ctx.arc(12, 12, 4.5, 0, Math.PI * 2);
    ctx.stroke();
  } else if (host === "reddit.com" || host.endsWith(".reddit.com") || host === "redd.it") {
    ctx.fillStyle = "#FF4500";
    ctx.beginPath();
    ctx.arc(12, 12, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#FFFFFF";
    ctx.fill(
      new Path2D(
        "M17.5 12.2a1.3 1.3 0 0 0-2.2-.9 6.3 6.3 0 0 0-3.1-1l.6-2.8 2 .4a1 1 0 1 0 .2-.7l-2.3-.5a.4.4 0 0 0-.5.3l-.7 3.3a6.3 6.3 0 0 0-3.2 1 1.3 1.3 0 1 0-1.4 2.1c0 .2 0 .4 0 .6 0 2.1 2.4 3.8 5.4 3.8s5.4-1.7 5.4-3.8c0-.2 0-.4 0-.6.5-.3.8-.7.8-1.2Z"
      )
    );
  } else if (host === "linkedin.com" || host.endsWith(".linkedin.com")) {
    ctx.fillStyle = "#0A66C2";
    ctx.fill(new Path2D("M6 2h12a4 4 0 0 1 4 4v12a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V6a4 4 0 0 1 4-4Z"));
    ctx.strokeStyle = "#FFFFFF";
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    ctx.stroke(new Path2D("M7.5 10v7.5M11.2 17.5V10m0 2.1c.5-1.3 1.6-2.1 3-2.1 2 0 2.8 1.3 2.8 3.4v4.1"));
  } else if (host === "spotify.com" || host.endsWith(".spotify.com")) {
    ctx.fillStyle = "#1DB954";
    ctx.beginPath();
    ctx.arc(12, 12, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#FFFFFF";
    ctx.lineWidth = 1.8;
    ctx.lineCap = "round";
    ctx.stroke(new Path2D("M7.2 9.8c3.2-.9 6.8-.7 9.6.8M7.8 12.8c2.6-.7 5.5-.5 7.8.7M8.5 15.6c2-.5 4.2-.3 6 .6"));
  } else {
    ctx.strokeStyle = monoColor;
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    ctx.stroke(
      new Path2D(
        "M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"
      )
    );
  }

  ctx.restore();
}
