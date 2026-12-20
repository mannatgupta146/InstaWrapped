export const CHAPTER_DURATIONS_MS = [
  3000, // 01 Intro
  4000, // 02 Your Circle
  4000, // 03 Likes & Saves
  4000, // 04 In the DMs
  5000, // 05 Top Liked Creators
  5000, // 06 Top Searches
  4000, // 07 IG Character
  3000, // 08 That's a Wrap
  4000, // 09 Export Summary
] as const;

export function getTotalVideoMs(slideCount: number): number {
  let total = 0;
  for (let i = 0; i < slideCount; i++) {
    total += CHAPTER_DURATIONS_MS[i % CHAPTER_DURATIONS_MS.length];
  }
  return total;
}

export function getChapterAtMs(
  elapsedMs: number,
  slideCount: number
): { slideIndex: number; slideProgress: number } {
  let acc = 0;
  for (let i = 0; i < slideCount; i++) {
    const dur = CHAPTER_DURATIONS_MS[i % CHAPTER_DURATIONS_MS.length];
    if (elapsedMs < acc + dur || i === slideCount - 1) {
      const local = Math.max(0, Math.min(dur, elapsedMs - acc));
      return { slideIndex: i, slideProgress: dur > 0 ? local / dur : 1 };
    }
    acc += dur;
  }
  return { slideIndex: 0, slideProgress: 0 };
}

export interface Camera3D {
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  roll: number;
  fov: number;
}

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export function easeOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - c, 3);
}

export function easeInOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}

export function segmentProgress(progress: number, start: number, end: number): number {
  if (progress >= 1) return 1;
  if (progress <= start) return 0;
  return Math.min(1, (progress - start) / Math.max(0.001, end - start));
}

export function project3D(
  world: Vec3,
  cam: Camera3D,
  cx: number,
  cy: number
): { x: number; y: number; scale: number; z: number } | null {
  const dx = world.x - cam.x;
  const dy = world.y - cam.y;
  const dz = world.z - cam.z;

  const cosY = Math.cos(-cam.yaw);
  const sinY = Math.sin(-cam.yaw);
  const x1 = dx * cosY + dz * sinY;
  const z1 = -dx * sinY + dz * cosY;

  const cosP = Math.cos(-cam.pitch);
  const sinP = Math.sin(-cam.pitch);
  const y2 = dy * cosP - z1 * sinP;
  const z2 = dy * sinP + z1 * cosP;

  if (z2 <= 0.35) return null;

  const cosR = Math.cos(-cam.roll);
  const sinR = Math.sin(-cam.roll);
  const xr = x1 * cosR - y2 * sinR;
  const yr = x1 * sinR + y2 * cosR;

  const scale = cam.fov / z2;
  return { x: cx + xr * scale, y: cy + yr * scale, scale, z: z2 };
}

export function animateNumericText(text: string, progress: number): string {
  if (progress >= 1) return text;
  const match = text.match(/^([\d,]+(?:\.\d+)?)([KMB]?)(\b.*)?$/i);
  if (!match) return text;
  const rawNum = parseFloat(match[1].replace(/,/g, ""));
  if (!Number.isFinite(rawNum) || rawNum === 0) return text;
  const suffixUnit = match[2] ?? "";
  const rest = match[3] ?? "";
  const current = rawNum * easeOutCubic(progress);
  const formatted = match[1].includes(".")
    ? current.toFixed(1)
    : Math.round(current).toLocaleString("en-US");
  return `${formatted}${suffixUnit}${rest}`;
}

export function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(" ");
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}
