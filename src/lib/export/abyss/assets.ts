export type AbyssAssetId =
  | "surface"
  | "turtleReef"
  | "whale"
  | "dolphins"
  | "cave"
  | "manta";

const ABYSS_ASSET_PATHS: Record<AbyssAssetId, string> = {
  surface: "/abyss/surface.jpg",
  turtleReef: "/abyss/turtle-reef.jpg",
  whale: "/abyss/whale.jpg",
  dolphins: "/abyss/dolphins.jpg",
  cave: "/abyss/cave.jpg",
  manta: "/abyss/manta.jpg",
};

const loadedAbyss = new Map<AbyssAssetId, HTMLImageElement>();
let abyssPreloadPromise: Promise<void> | null = null;

function loadAbyssImage(src: string): Promise<HTMLImageElement | null> {
  if (typeof Image === "undefined") return Promise.resolve(null);
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export function preloadAbyssAssets(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  if (abyssPreloadPromise) return abyssPreloadPromise;

  abyssPreloadPromise = Promise.all(
    (Object.keys(ABYSS_ASSET_PATHS) as AbyssAssetId[]).map(async (id) => {
      const img = await loadAbyssImage(ABYSS_ASSET_PATHS[id]);
      if (img) loadedAbyss.set(id, img);
    })
  ).then(() => undefined);

  return abyssPreloadPromise;
}

export function getAbyssAsset(id: AbyssAssetId): HTMLImageElement | null {
  const existing = loadedAbyss.get(id);
  if (existing && existing.complete && existing.naturalWidth > 0) {
    return existing;
  }
  if (typeof window !== "undefined" && !abyssPreloadPromise) {
    void preloadAbyssAssets();
  }
  return null;
}
