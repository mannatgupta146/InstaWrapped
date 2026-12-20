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
}

export const MERCURY_SCENES: readonly MercurySceneDef[] = [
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

export const MERCURY_TOTAL_MS = MERCURY_SCENES.reduce(
  (sum, s) => sum + s.durationMs,
  0
);

export function getMercuryAtMs(elapsedMs: number): {
  sceneIndex: number;
  sceneProgress: number;
  totalProgress: number;
  elapsedMs: number;
} {
  const ms = Math.max(0, Math.min(MERCURY_TOTAL_MS, elapsedMs));
  let acc = 0;
  for (let i = 0; i < MERCURY_SCENES.length; i++) {
    const sc = MERCURY_SCENES[i];
    if (ms < acc + sc.durationMs || i === MERCURY_SCENES.length - 1) {
      const local = Math.max(0, Math.min(sc.durationMs, ms - acc));
      return {
        sceneIndex: i,
        sceneProgress: sc.durationMs > 0 ? local / sc.durationMs : 1,
        totalProgress: MERCURY_TOTAL_MS > 0 ? ms / MERCURY_TOTAL_MS : 1,
        elapsedMs: ms,
      };
    }
    acc += sc.durationMs;
  }
  return { sceneIndex: 0, sceneProgress: 0, totalProgress: 0, elapsedMs: 0 };
}
