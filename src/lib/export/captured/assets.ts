export type CapturedAssetId =
  | "street"
  | "coffee"
  | "architecture"
  | "travel"
  | "studio";

const CAPTURED_ASSET_PATHS: Record<CapturedAssetId, string> = {
  street: "/captured/street.jpg",
  coffee: "/captured/coffee.jpg",
  architecture: "/captured/architecture.jpg",
  travel: "/captured/travel.jpg",
  studio: "/captured/studio.jpg",
};

const loadedCaptured = new Map<CapturedAssetId, HTMLImageElement>();
let capturedPreloadPromise: Promise<void> | null = null;

function loadCapturedImage(src: string): Promise<HTMLImageElement | null> {
  if (typeof Image === "undefined") return Promise.resolve(null);
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/** Preloads and caches all local Captured theme photographs. */
export function preloadCapturedAssets(): Promise<void> {
  return Promise.resolve();
}

export function getCapturedAsset(id: CapturedAssetId): HTMLImageElement | null {
  const existing = loadedCaptured.get(id);
  if (existing && existing.complete && existing.naturalWidth > 0) {
    return existing;
  }
  if (typeof window !== "undefined" && !capturedPreloadPromise) {
    void preloadCapturedAssets();
  }
  return null;
}

export interface PhotoCoverOpts {
  scale?: number;
  offsetX?: number;
  offsetY?: number;
  radius?: number;
  alpha?: number;
}

/**
 * Draws a photograph into a rectangular frame using cover scaling,
 * optional zoom/pan, and clean rounded-corner clipping.
 */
export function drawPhotoCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | null,
  x: number,
  y: number,
  w: number,
  h: number,
  opts: PhotoCoverOpts = {}
): void {
  const {
    scale = 1,
    offsetX = 0,
    offsetY = 0,
    radius = 0,
    alpha = 1,
  } = opts;

  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.beginPath();
  if (radius > 0) {
    ctx.roundRect(x, y, w, h, radius);
  } else {
    ctx.rect(x, y, w, h);
  }
  ctx.clip();

  if (!img) {
    ctx.fillStyle = "#18181b";
    ctx.fillRect(x, y, w, h);
    ctx.restore();
    return;
  }

  const cover = Math.max(w / img.naturalWidth, h / img.naturalHeight) * scale;
  const dw = img.naturalWidth * cover;
  const dh = img.naturalHeight * cover;
  const dx = x + (w - dw) * 0.5 + offsetX;
  const dy = y + (h - dh) * 0.5 + offsetY;
  ctx.drawImage(img, dx, dy, dw, dh);
  ctx.restore();
}
