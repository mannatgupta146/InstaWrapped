export type MercurySceneId =
  | "opening"
  | "circle"
  | "likes"
  | "saves"
  | "creators"
  | "messages"
  | "searches"
  | "character"
  | "summary";

export interface MercurySceneDef {
  id: MercurySceneId;
  durationMs: number;
  startMs: number;
  endMs: number;
}

const RAW_SCENES: Array<{ id: MercurySceneId; durationMs: number }> = [
  { id: "opening", durationMs: 4000 },   // 00–04s: Sphere -> Liquid Ribbon -> Title
  { id: "circle", durationMs: 4000 },    // 04–08s: Ribbon -> Connected Silhouettes
  { id: "likes", durationMs: 4000 },     // 08–12s: Silhouettes -> Heart
  { id: "saves", durationMs: 3000 },     // 12–15s: Heart -> Bookmark
  { id: "creators", durationMs: 5000 },  // 15–20s: Bookmark -> Crown
  { id: "messages", durationMs: 5000 },  // 20–25s: Crown -> Paper Plane
  { id: "searches", durationMs: 4000 },  // 25–29s: Paper Plane -> Magnifying Glass
  { id: "character", durationMs: 5000 }, // 29–34s: Magnifier -> Abstract Sculpture
  { id: "summary", durationMs: 4000 },   // 34–38s: Sculpture -> IG Camera -> Flowing Base
];

export const MERCURY_SCENES: readonly MercurySceneDef[] = (() => {
  let acc = 0;
  return RAW_SCENES.map((s) => {
    const def = { ...s, startMs: acc, endMs: acc + s.durationMs };
    acc += s.durationMs;
    return def;
  });
})();

export const MERCURY_TOTAL_MS = MERCURY_SCENES[MERCURY_SCENES.length - 1].endMs;

/**
 * Shared 850ms transition window centered across each chapter boundary
 * (400ms before boundary -> 450ms after boundary).
 */
export const TRANSITION_PRE_MS = 400;
export const TRANSITION_POST_MS = 450;
export const TRANSITION_TOTAL_MS = TRANSITION_PRE_MS + TRANSITION_POST_MS;

export interface MercuryTransitionState {
  elapsedMs: number;
  /** Primary active chapter index (0..8) for display/UI */
  sceneIndex: number;
  /** Normalized progress within the primary chapter (0..1) */
  sceneProgress: number;
  /** Chapter currently fading out (if inside a transition window) */
  outgoingScene: number | null;
  /** Chapter currently fading in (if inside a transition window) */
  incomingScene: number;
  /** 0..1 across the 850ms transition window (0 outside transition) */
  transitionProgress: number;
  /** Opacity for outgoing chapter text (0 outside transition) */
  outgoingAlpha: number;
  /** Opacity for incoming/current chapter text */
  incomingAlpha: number;
  /** Elapsed ms inside the incoming chapter since its text became visible */
  chapterContentMs: number;
  isTransitioning: boolean;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

export function getMercuryAtMs(elapsedMs: number): {
  sceneIndex: number;
  sceneProgress: number;
  totalProgress: number;
  elapsedMs: number;
} {
  const ms = Math.max(0, Math.min(MERCURY_TOTAL_MS, elapsedMs));
  for (let i = 0; i < MERCURY_SCENES.length; i++) {
    const sc = MERCURY_SCENES[i];
    if (ms < sc.endMs || i === MERCURY_SCENES.length - 1) {
      const local = Math.max(0, Math.min(sc.durationMs, ms - sc.startMs));
      return {
        sceneIndex: i,
        sceneProgress: sc.durationMs > 0 ? local / sc.durationMs : 1,
        totalProgress: MERCURY_TOTAL_MS > 0 ? ms / MERCURY_TOTAL_MS : 1,
        elapsedMs: ms,
      };
    }
  }
  return { sceneIndex: 0, sceneProgress: 0, totalProgress: 0, elapsedMs: 0 };
}

export function getMercuryTransitionState(
  elapsedMs: number,
  isAnimated: boolean
): MercuryTransitionState {
  const ms = isAnimated
    ? Math.max(0, Math.min(MERCURY_TOTAL_MS, elapsedMs))
    : (() => {
        const base = getMercuryAtMs(elapsedMs);
        const sc = MERCURY_SCENES[base.sceneIndex];
        return sc.startMs + sc.durationMs * 0.62;
      })();

  const { sceneIndex, sceneProgress } = getMercuryAtMs(ms);

  if (isAnimated) {
    for (let i = 1; i < MERCURY_SCENES.length; i++) {
      const boundary = MERCURY_SCENES[i].startMs;
      const winStart = boundary - TRANSITION_PRE_MS;
      const winEnd = boundary + TRANSITION_POST_MS;
      if (ms >= winStart && ms <= winEnd) {
        const u = clamp01((ms - winStart) / TRANSITION_TOTAL_MS);
        // Outgoing fades 1->0 in first 36% (finishes before boundary)
        const outgoingAlpha = 1 - smoothstep(0.0, 0.36, u);
        // Incoming fades 0->1 in last 38% (starts after shape morph reaches ~72%)
        const incomingAlpha = smoothstep(0.62, 1.0, u);
        const textStartMs = winStart + TRANSITION_TOTAL_MS * 0.62;
        return {
          elapsedMs: ms,
          sceneIndex,
          sceneProgress,
          outgoingScene: i - 1,
          incomingScene: i,
          transitionProgress: u,
          outgoingAlpha,
          incomingAlpha,
          chapterContentMs: Math.max(0, ms - textStartMs),
          isTransitioning: true,
        };
      }
    }
  }

  // Steady-state inside a chapter (not in a boundary transition)
  const sc = MERCURY_SCENES[sceneIndex];
  const textStartMs =
    sceneIndex === 0
      ? 1550
      : sc.startMs + TRANSITION_POST_MS * (0.62 * (TRANSITION_TOTAL_MS / TRANSITION_POST_MS) - 1);
  // Simpler exact content start: winStart + 0.62 * 850 = boundary + 127ms
  const exactContentStart =
    sceneIndex === 0 ? 1550 : sc.startMs + (TRANSITION_TOTAL_MS * 0.62 - TRANSITION_PRE_MS);

  const incomingAlpha =
    sceneIndex === 0 && isAnimated ? smoothstep(1550, 2250, ms) : 1;

  return {
    elapsedMs: ms,
    sceneIndex,
    sceneProgress,
    outgoingScene: null,
    incomingScene: sceneIndex,
    transitionProgress: 0,
    outgoingAlpha: 0,
    incomingAlpha,
    chapterContentMs: Math.max(0, ms - Math.max(textStartMs, exactContentStart)),
    isTransitioning: false,
  };
}
