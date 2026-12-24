export type VelocitySceneId =
  | "beginning"
  | "circle"
  | "likes-saves"
  | "creators"
  | "dms"
  | "searches"
  | "personality"
  | "destination";

export interface VelocitySceneDef {
  id: VelocitySceneId;
  durationMs: number;
  startMs: number;
  endMs: number;
}

const RAW_SCENES: Array<{ id: VelocitySceneId; durationMs: number }> = [
  { id: "beginning", durationMs: 4000 },   // 00–04s: Highway launch & ignition
  { id: "circle", durationMs: 4000 },      // 04–08s: Open mountain highway
  { id: "likes-saves", durationMs: 5000 }, // 08–13s: Alpine forest pass
  { id: "creators", durationMs: 5000 },    // 13–18s: High ridge straightaway
  { id: "dms", durationMs: 5000 },         // 18–23s: Illuminated mountain tunnel
  { id: "searches", durationMs: 5000 },    // 23–28s: Tunnel exit & coastal approach
  { id: "personality", durationMs: 5000 }, // 28–33s: Coastal cliffside highway
  { id: "destination", durationMs: 6000 }, // 33–39s: Golden-hour viewpoint pull-back
];

export const VELOCITY_SCENES: readonly VelocitySceneDef[] = (() => {
  let acc = 0;
  return RAW_SCENES.map((s) => {
    const def = { ...s, startMs: acc, endMs: acc + s.durationMs };
    acc += s.durationMs;
    return def;
  });
})();

export const VELOCITY_TOTAL_MS = VELOCITY_SCENES[VELOCITY_SCENES.length - 1].endMs;

export const TRANSITION_PRE_MS = 380;
export const TRANSITION_POST_MS = 420;
export const TRANSITION_TOTAL_MS = TRANSITION_PRE_MS + TRANSITION_POST_MS;

export interface VelocityTransitionState {
  elapsedMs: number;
  sceneIndex: number;
  sceneProgress: number;
  outgoingScene: number | null;
  incomingScene: number;
  transitionProgress: number;
  outgoingAlpha: number;
  incomingAlpha: number;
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

export function getVelocityAtMs(elapsedMs: number): {
  sceneIndex: number;
  sceneProgress: number;
  totalProgress: number;
  elapsedMs: number;
} {
  const ms = Math.max(0, Math.min(VELOCITY_TOTAL_MS, elapsedMs));
  for (let i = 0; i < VELOCITY_SCENES.length; i++) {
    const sc = VELOCITY_SCENES[i];
    if (ms < sc.endMs || i === VELOCITY_SCENES.length - 1) {
      const local = Math.max(0, Math.min(sc.durationMs, ms - sc.startMs));
      return {
        sceneIndex: i,
        sceneProgress: sc.durationMs > 0 ? local / sc.durationMs : 1,
        totalProgress: VELOCITY_TOTAL_MS > 0 ? ms / VELOCITY_TOTAL_MS : 1,
        elapsedMs: ms,
      };
    }
  }
  return { sceneIndex: 0, sceneProgress: 0, totalProgress: 0, elapsedMs: 0 };
}

export function getVelocityTransitionState(
  sceneIndex: number,
  sceneProgress: number
): VelocityTransitionState {
  const idx = Math.max(0, Math.min(VELOCITY_SCENES.length - 1, sceneIndex));
  const def = VELOCITY_SCENES[idx];
  const elapsedMs = def.startMs + clamp01(sceneProgress) * def.durationMs;

  if (idx < VELOCITY_SCENES.length - 1) {
    const remaining = def.endMs - elapsedMs;
    if (remaining <= TRANSITION_PRE_MS) {
      const tp = clamp01((TRANSITION_PRE_MS - remaining) / TRANSITION_TOTAL_MS);
      return {
        elapsedMs,
        sceneIndex: idx,
        sceneProgress,
        outgoingScene: idx,
        incomingScene: idx + 1,
        transitionProgress: tp,
        outgoingAlpha: 1 - smoothstep(0.0, 0.55, tp),
        incomingAlpha: smoothstep(0.45, 1.0, tp),
        chapterContentMs: Math.max(0, elapsedMs - def.startMs),
        isTransitioning: true,
      };
    }
  }

  if (idx > 0) {
    const sinceStart = elapsedMs - def.startMs;
    if (sinceStart < TRANSITION_POST_MS) {
      const tp = clamp01((TRANSITION_PRE_MS + sinceStart) / TRANSITION_TOTAL_MS);
      return {
        elapsedMs,
        sceneIndex: idx,
        sceneProgress,
        outgoingScene: idx - 1,
        incomingScene: idx,
        transitionProgress: tp,
        outgoingAlpha: 1 - smoothstep(0.0, 0.55, tp),
        incomingAlpha: smoothstep(0.45, 1.0, tp),
        chapterContentMs: sinceStart,
        isTransitioning: true,
      };
    }
  }

  return {
    elapsedMs,
    sceneIndex: idx,
    sceneProgress,
    outgoingScene: null,
    incomingScene: idx,
    transitionProgress: 0,
    outgoingAlpha: 0,
    incomingAlpha: 1,
    chapterContentMs: Math.max(0, elapsedMs - def.startMs),
    isTransitioning: false,
  };
}
