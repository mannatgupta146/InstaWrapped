export const ABYSS_TOTAL_MS = 39000;

export interface AbyssChapterWindow {
  index: number;
  startMs: number;
  endMs: number;
  name: string;
  depthStartM: number;
  depthEndM: number;
}

export const ABYSS_CHAPTERS: AbyssChapterWindow[] = [
  { index: 0, startMs: 0, endMs: 3000, name: "Sunlit Surface", depthStartM: 2, depthEndM: 8 },
  { index: 1, startMs: 3000, endMs: 7000, name: "Pelagic School", depthStartM: 8, depthEndM: 14 },
  { index: 2, startMs: 7000, endMs: 12000, name: "Coral Reef", depthStartM: 14, depthEndM: 18 },
  { index: 3, startMs: 12000, endMs: 17000, name: "Open Blue", depthStartM: 18, depthEndM: 26 },
  { index: 4, startMs: 17000, endMs: 22000, name: "Dolphin Current", depthStartM: 26, depthEndM: 22 },
  { index: 5, startMs: 22000, endMs: 27000, name: "Rocky Passage", depthStartM: 22, depthEndM: 24 },
  { index: 6, startMs: 27000, endMs: 32000, name: "Manta Drift", depthStartM: 24, depthEndM: 14 },
  { index: 7, startMs: 32000, endMs: 39000, name: "Sunlit Ascent", depthStartM: 14, depthEndM: 3 },
];

export function easeOutCubic(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - x, 3);
}

export function easeInOutCubic(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

export function segmentProgress(p: number, start: number, end: number): number {
  if (p <= start) return 0;
  if (p >= end) return 1;
  return (p - start) / (end - start);
}

export function getAbyssAtMs(ms: number): {
  sceneIndex: number;
  sceneProgress: number;
  globalProgress: number;
  depthMeters: number;
} {
  const clamped = Math.max(0, Math.min(ABYSS_TOTAL_MS - 1, ms));
  for (let i = 0; i < ABYSS_CHAPTERS.length; i++) {
    const ch = ABYSS_CHAPTERS[i];
    if (clamped >= ch.startMs && clamped < ch.endMs) {
      const p = (clamped - ch.startMs) / (ch.endMs - ch.startMs);
      const depthMeters =
        ch.depthStartM + (ch.depthEndM - ch.depthStartM) * easeInOutCubic(p);
      return {
        sceneIndex: ch.index,
        sceneProgress: p,
        globalProgress: clamped / ABYSS_TOTAL_MS,
        depthMeters,
      };
    }
  }
  return {
    sceneIndex: 7,
    sceneProgress: 1,
    globalProgress: 1,
    depthMeters: 3,
  };
}

export interface AbyssTransitionState {
  inOpacity: number;
  outOpacity: number;
  combinedOpacity: number;
  statReveal: number;
}

/**
 * Unified deterministic transition controller:
 * outgoing statistics finish fading out by p = 0.92 before the next chapter
 * begins fading in at p = 0.08, preventing overlapping chapter headings.
 */
export function getAbyssTransition(
  sceneIndex: number,
  p: number,
  isAnimated: boolean
): AbyssTransitionState {
  if (!isAnimated) {
    return { inOpacity: 1, outOpacity: 1, combinedOpacity: 1, statReveal: 1 };
  }
  const inOpacity =
    sceneIndex === 0
      ? easeOutCubic(segmentProgress(p, 0.04, 0.22))
      : easeOutCubic(segmentProgress(p, 0.08, 0.24));
  const outOpacity =
    sceneIndex === 7 ? 1 : 1 - easeInOutCubic(segmentProgress(p, 0.8, 0.92));
  const combinedOpacity = Math.min(inOpacity, outOpacity);
  const statReveal = easeOutCubic(segmentProgress(p, 0.12, 0.4));
  return { inOpacity, outOpacity, combinedOpacity, statReveal };
}
