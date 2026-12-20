export type UnfoldedSceneId =
  | "opening"
  | "circle"
  | "likes-saves"
  | "creators"
  | "messages"
  | "searches"
  | "open-story"
  | "character"
  | "summary";

export interface UnfoldedSceneDef {
  id: UnfoldedSceneId;
  durationMs: number;
}

export const CAPTURED_SCENES: readonly UnfoldedSceneDef[] = [
  { id: "opening", durationMs: 2000 },     // 0–2s: App opening
  { id: "circle", durationMs: 4000 },      // 2–6s: Your Circle
  { id: "likes-saves", durationMs: 5000 }, // 6–11s: Likes & Saves
  { id: "creators", durationMs: 4000 },    // 11–15s: Top Creators
  { id: "messages", durationMs: 5000 },    // 15–20s: Messages & Top Chats
  { id: "searches", durationMs: 4000 },    // 20–24s: Top Searches
  { id: "open-story", durationMs: 2000 },  // 24–26s: Return home & open own story
  { id: "character", durationMs: 5000 },   // 26–31s: IG Character
  { id: "summary", durationMs: 7000 },     // 31–38s: Final Summary
];

export const CAPTURED_TOTAL_MS = CAPTURED_SCENES.reduce(
  (sum, s) => sum + s.durationMs,
  0
);

export function getDeviceClockStrings(
  baseTimestampMs: number,
  elapsedMs: number
): { timeStr: string; dateStr: string } {
  const d = new Date(baseTimestampMs + elapsedMs);
  const hours = d.getHours();
  const mins = String(d.getMinutes()).padStart(2, "0");
  const h12 = hours % 12 || 12;
  const timeStr = `${h12}:${mins}`;
  const dateStr = d.toLocaleDateString("en-US", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
  return { timeStr, dateStr };
}

export function getCapturedAtMs(elapsedMs: number): {
  sceneIndex: number;
  sceneProgress: number;
  slideIndex: number;
} {
  const ms = Math.max(0, Math.min(CAPTURED_TOTAL_MS, elapsedMs));
  let acc = 0;
  for (let i = 0; i < CAPTURED_SCENES.length; i++) {
    const sc = CAPTURED_SCENES[i];
    if (ms < acc + sc.durationMs || i === CAPTURED_SCENES.length - 1) {
      const local = Math.max(0, Math.min(sc.durationMs, ms - acc));
      return {
        sceneIndex: i,
        sceneProgress: sc.durationMs > 0 ? local / sc.durationMs : 1,
        slideIndex: Math.min(8, i),
      };
    }
    acc += sc.durationMs;
  }
  return { sceneIndex: 0, sceneProgress: 0, slideIndex: 0 };
}
