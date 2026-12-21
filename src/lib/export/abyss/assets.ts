const ABYSS_VIDEO_PATHS: string[] = [
  "/abyss/videos/01-surface.mp4",
  "/abyss/videos/02-fish.mp4",
  "/abyss/videos/03-turtle.mp4",
  "/abyss/videos/04-openwater.mp4",
  "/abyss/videos/05-dolphins.mp4",
  "/abyss/videos/06-passage.mp4",
  "/abyss/videos/07-manta.mp4",
  "/abyss/videos/08-ascent.mp4",
];

const videoPool = new Map<number, HTMLVideoElement>();
let preloadPromise: Promise<void> | null = null;

function createAbyssVideoElement(src: string): HTMLVideoElement {
  const v = document.createElement("video");
  v.src = src;
  v.muted = true;
  v.playsInline = true;
  v.loop = true;
  v.preload = "auto";
  v.crossOrigin = "anonymous";
  return v;
}

function waitForVideoReady(v: HTMLVideoElement, timeoutMs = 6000): Promise<void> {
  if (v.readyState >= 2) return Promise.resolve();
  return new Promise((resolve) => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      v.removeEventListener("loadeddata", finish);
      v.removeEventListener("canplay", finish);
      v.removeEventListener("error", finish);
      window.clearTimeout(timer);
      resolve();
    };
    v.addEventListener("loadeddata", finish);
    v.addEventListener("canplay", finish);
    v.addEventListener("error", finish);
    const timer = window.setTimeout(finish, timeoutMs);
    v.load();
  });
}

export function preloadAbyssAssets(): Promise<void> {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return Promise.resolve();
  }
  if (preloadPromise) return preloadPromise;

  preloadPromise = Promise.all(
    ABYSS_VIDEO_PATHS.map(async (src, idx) => {
      let v = videoPool.get(idx);
      if (!v) {
        v = createAbyssVideoElement(src);
        videoPool.set(idx, v);
      }
      await waitForVideoReady(v);
    })
  ).then(() => undefined);

  return preloadPromise;
}

export function getAbyssVideo(sceneIndex: number): HTMLVideoElement | null {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return null;
  }
  const idx = Math.max(0, Math.min(ABYSS_VIDEO_PATHS.length - 1, sceneIndex));
  let v = videoPool.get(idx);
  if (!v) {
    v = createAbyssVideoElement(ABYSS_VIDEO_PATHS[idx]);
    videoPool.set(idx, v);
    v.load();
  }
  return v;
}

export function syncAbyssVideos(
  sceneIndex: number,
  p: number,
  isAnimated: boolean,
  sceneDurationSec: number
): void {
  const activeIdx = Math.max(0, Math.min(ABYSS_VIDEO_PATHS.length - 1, sceneIndex));
  const nextIdx = activeIdx < ABYSS_VIDEO_PATHS.length - 1 ? activeIdx + 1 : -1;
  const keepNextPlaying = isAnimated && nextIdx !== -1 && p >= 0.7;

  for (let i = 0; i < ABYSS_VIDEO_PATHS.length; i++) {
    const v = getAbyssVideo(i);
    if (!v) continue;

    const shouldPlay = isAnimated && (i === activeIdx || (keepNextPlaying && i === nextIdx));
    if (shouldPlay) {
      if (v.paused && v.readyState >= 2) {
        void v.play().catch(() => {});
      }
    } else {
      if (!v.paused) {
        v.pause();
      }
      if (!isAnimated && i === activeIdx && v.readyState >= 2 && Number.isFinite(v.duration) && v.duration > 0) {
        const targetTime = (p * sceneDurationSec) % v.duration;
        if (Math.abs(v.currentTime - targetTime) > 0.14) {
          v.currentTime = targetTime;
        }
      }
    }
  }
}
