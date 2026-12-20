export type CosmicAssetId =
  | "starfield"
  | "earthHorizon"
  | "planetCircle"
  | "asteroid"
  | "meteor";

const ASSET_PATHS: Record<CosmicAssetId, string> = {
  starfield: "/cosmic/starfield.jpg",
  earthHorizon: "/cosmic/earth-horizon.jpg",
  planetCircle: "/cosmic/planet-circle.jpg",
  asteroid: "/cosmic/asteroid.jpg",
  meteor: "/cosmic/meteor.jpg",
};

const loadedAssets = new Map<CosmicAssetId, HTMLImageElement>();
let preloadPromise: Promise<void> | null = null;

function loadSingleImage(src: string): Promise<HTMLImageElement | null> {
  if (typeof Image === "undefined") return Promise.resolve(null);
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/** Preloads and caches all local cosmic assets before video export or preview. */
export function preloadCosmicAssets(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  if (preloadPromise) return preloadPromise;

  const entries = Object.entries(ASSET_PATHS) as [CosmicAssetId, string][];
  preloadPromise = Promise.all(
    entries.map(async ([id, path]) => {
      if (loadedAssets.has(id)) return;
      const img = await loadSingleImage(path);
      if (img && img.naturalWidth > 0) {
        loadedAssets.set(id, img);
      }
    })
  ).then(() => undefined);

  return preloadPromise;
}

/** Returns a cached, decoded cosmic image asset if ready, triggering preload lazily. */
export function getCosmicAsset(id: CosmicAssetId): HTMLImageElement | null {
  const existing = loadedAssets.get(id);
  if (existing && existing.complete && existing.naturalWidth > 0) {
    return existing;
  }
  if (typeof window !== "undefined" && !preloadPromise) {
    void preloadCosmicAssets();
  }
  return null;
}

export interface LayerDrawOptions {
  scale?: number;
  offsetX?: number;
  offsetY?: number;
  rotation?: number;
  alpha?: number;
  blendMode?: GlobalCompositeOperation;
  anchorX?: number;
  anchorY?: number;
}

/**
 * Draws a 16:9 astronomical asset cleanly onto any aspect ratio canvas
 * using cover scaling, subtle camera pan/zoom, rotation, and blend mode.
 */
export function drawCosmicPlate(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  width: number,
  height: number,
  opts: LayerDrawOptions = {}
): void {
  const {
    scale = 1,
    offsetX = 0,
    offsetY = 0,
    rotation = 0,
    alpha = 1,
    blendMode = "source-over",
    anchorX = 0.5,
    anchorY = 0.5,
  } = opts;

  const coverScale = Math.max(width / img.naturalWidth, height / img.naturalHeight);
  const drawW = img.naturalWidth * coverScale * scale;
  const drawH = img.naturalHeight * coverScale * scale;

  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.globalCompositeOperation = blendMode;
  ctx.translate(width * anchorX + offsetX, height * anchorY + offsetY);
  if (rotation !== 0) {
    ctx.rotate(rotation);
  }
  ctx.drawImage(
    img,
    -drawW * anchorX,
    -drawH * anchorY,
    drawW,
    drawH
  );
  ctx.restore();
}

/**
 * Composites the photorealistic meteor VFX plate so its white-hot head sits
 * exactly at (x, y) and its plasma tail trails along `angleRad`.
 */
export function drawMeteorPlate(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angleRad: number,
  lengthPx: number,
  alpha = 1
): void {
  const img = getCosmicAsset("meteor");
  if (!img) return;

  // Measured anchor of the meteor head & natural diagonal streak angle in meteor.jpg
  const headX = 0.765;
  const headY = 0.675;
  const naturalAngle = 0.45; // ~25.8 deg downward-right

  const drawW = lengthPx * 1.45;
  const drawH = drawW * (img.naturalHeight / img.naturalWidth);

  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.globalCompositeOperation = "screen";
  ctx.translate(x, y);
  ctx.rotate(angleRad - naturalAngle);
  ctx.drawImage(img, -headX * drawW, -headY * drawH, drawW, drawH);
  ctx.restore();
}
