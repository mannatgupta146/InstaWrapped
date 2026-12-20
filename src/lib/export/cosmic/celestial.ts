import {
  drawCosmicPlate,
  drawMeteorPlate,
  getCosmicAsset,
} from "./assets";
import { Camera3D, easeInOutCubic, easeOutCubic, project3D } from "./types";

interface MeteorWaypoint {
  x: number;
  y: number;
  z: number;
}

const METEOR_WAYPOINTS: MeteorWaypoint[] = [
  { x: -1.4, y: -1.05, z: 3.1 },  // 0: Intro start (upper-left/mid)
  { x: 0.72, y: -0.18, z: 2.05 }, // 1: Intro end -> Your Circle start
  { x: 1.25, y: 0.25, z: 2.35 },  // 2: Your Circle end -> Likes & Saves
  { x: -0.95, y: 0.35, z: 1.95 }, // 3: Likes & Saves -> In the DMs
  { x: 0.25, y: -0.45, z: 1.7 },  // 4: In the DMs -> Top Liked Creators
  { x: 0.62, y: 0.08, z: 2.1 },   // 5: Top Liked Creators -> Top Searches
  { x: -0.75, y: 0.35, z: 2.5 },  // 6: Top Searches -> IG Character
  { x: 0.35, y: -0.35, z: 2.2 },  // 7: IG Character -> That's a Wrap
  { x: 0.65, y: -0.22, z: 2.6 },  // 8: That's a Wrap -> Export Summary
  { x: 1.5, y: -0.65, z: 4.8 },   // 9: Export Summary end (distant fade)
];

function sampleMeteorPath(chapter: number, p: number) {
  const idx = Math.max(0, Math.min(8, chapter));
  const w0 = METEOR_WAYPOINTS[idx];
  const w1 = METEOR_WAYPOINTS[idx + 1];
  const t = easeInOutCubic(p);

  const arcY = chapter === 1 ? Math.sin(p * Math.PI) * 0.34 : Math.sin(p * Math.PI) * 0.06;
  const x = w0.x + (w1.x - w0.x) * t;
  const y = w0.y + (w1.y - w0.y) * t + arcY;
  const z = w0.z + (w1.z - w0.z) * t;

  const dt = 0.01;
  const t2 = Math.min(1, t + dt);
  const arcY2 = chapter === 1 ? Math.sin((p + dt) * Math.PI) * 0.34 : Math.sin((p + dt) * Math.PI) * 0.06;
  const vx = w0.x + (w1.x - w0.x) * t2 - x;
  const vy = w0.y + (w1.y - w0.y) * t2 + arcY2 - y;

  return { x, y, z, vx, vy };
}

/**
 * Draws a bottom-anchored horizon asset so the curved Earth horizon always
 * occupies ~28-35% of the bottom of the frame across 16:9, 4:5, 1:1, and 9:16.
 */
function drawBottomHorizonAsset(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  width: number,
  height: number,
  scaleMult: number,
  offsetY: number,
  alpha: number
): void {
  const isPortrait = height > width;
  const baseScale = isPortrait
    ? Math.max(width / img.naturalWidth, (height * 0.62) / img.naturalHeight)
    : Math.max(width / img.naturalWidth, height / img.naturalHeight);
  const drawW = img.naturalWidth * baseScale * scaleMult;
  const drawH = img.naturalHeight * baseScale * scaleMult;

  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.globalCompositeOperation = "screen";
  ctx.drawImage(
    img,
    (width - drawW) * 0.5,
    height - drawH + offsetY,
    drawW,
    drawH
  );
  ctx.restore();
}

/**
 * Draws a right-side celestial object (planet / asteroid) so it occupies ~40-52%
 * of canvas width on landscape/square, or sits cleanly in the lower-right on portrait,
 * leaving the left/upper typography zone pure black.
 */
function drawRightFeatureAsset(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  width: number,
  height: number,
  scaleMult: number,
  rotation: number,
  offsetX: number,
  offsetY: number,
  alpha: number
): void {
  const isPortrait = height > width;
  if (!isPortrait) {
    drawCosmicPlate(ctx, img, width, height, {
      scale: scaleMult,
      rotation,
      offsetX,
      offsetY,
      alpha,
      blendMode: "screen",
    });
    return;
  }

  // Portrait framing: anchor toward lower-right so upper/left text stays unobstructed
  const fitScale = Math.max((width * 1.15) / img.naturalWidth, (height * 0.58) / img.naturalHeight);
  const drawW = img.naturalWidth * fitScale * scaleMult;
  const drawH = img.naturalHeight * fitScale * scaleMult;

  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.globalCompositeOperation = "screen";
  ctx.translate(width * 0.72 + offsetX, height * 0.72 + offsetY);
  if (rotation !== 0) ctx.rotate(rotation);
  ctx.drawImage(img, -drawW * 0.65, -drawH * 0.5, drawW, drawH);
  ctx.restore();
}

export function drawCelestialStory(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  baseScale: number,
  cam: Camera3D,
  chapter: number,
  p: number,
  globalTime: number
): void {
  const isPortrait = height > width;

  // --- CHAPTER 0: 01 · INTRO — Earth Horizon + Cinematic Meteor Arrival ---
  if (chapter === 0) {
    const earthImg = getCosmicAsset("earthHorizon");
    if (earthImg) {
      drawBottomHorizonAsset(
        ctx,
        earthImg,
        width,
        height,
        1.04 + p * 0.06,
        (1 - easeOutCubic(p)) * height * 0.025,
        0.98
      );
    }

    // Hero meteor streaking diagonally across upper-right sky above Earth's limb
    const mx = width * (isPortrait ? 0.25 + p * 0.55 : 0.44 + p * 0.34);
    const my = height * (isPortrait ? 0.52 + p * 0.08 : 0.22 + p * 0.14);
    const meteorLen = baseScale * (isPortrait ? 0.42 : 0.48) * (0.85 + p * 0.25);
    const angle = isPortrait ? 0.26 : 0.38;
    drawMeteorPlate(ctx, mx, my, angle, meteorLen, 0.96);
    return;
  }

  // --- CHAPTER 1: 02 · YOUR CIRCLE — Large Dark Planet + Orbital Meteor ---
  if (chapter === 1) {
    const planetImg = getCosmicAsset("planetCircle");
    if (planetImg) {
      drawRightFeatureAsset(
        ctx,
        planetImg,
        width,
        height,
        1.03 + p * 0.07,
        -0.015 + p * 0.03,
        (1 - p) * width * 0.018,
        0,
        0.98
      );
    }

    // Meteor sweeping along a smooth curved orbital slingshot around the planet
    const evalOrbit = (u: number) => {
      const t = easeInOutCubic(Math.max(0, Math.min(1, u)));
      if (isPortrait) {
        return {
          x: width * (0.14 + t * 0.76),
          y: height * (0.50 + Math.sin(t * Math.PI) * 0.11 - t * 0.04),
        };
      }
      // Quadratic Bezier curving from upper-mid (0.44, 0.14) around the planet's lower-left limb to (0.88, 0.84)
      const p0x = 0.44;
      const p0y = 0.14;
      const p1x = 0.47;
      const p1y = 0.68;
      const p2x = 0.88;
      const p2y = 0.84;
      const omt = 1 - t;
      return {
        x: width * (omt * omt * p0x + 2 * omt * t * p1x + t * t * p2x),
        y: height * (omt * omt * p0y + 2 * omt * t * p1y + t * t * p2y),
      };
    };

    const pos = evalOrbit(p);
    const nextPos = evalOrbit(Math.min(1, p + 0.015));
    const prevPos = evalOrbit(Math.max(0, p - 0.015));
    const angle = Math.atan2(nextPos.y - prevPos.y, nextPos.x - prevPos.x);
    const meteorLen =
      baseScale * 0.35 * (0.82 + Math.sin(easeInOutCubic(p) * Math.PI) * 0.26);
    const fade = p < 0.08 ? p / 0.08 : p > 0.9 ? (1 - p) / 0.1 : 1;
    drawMeteorPlate(ctx, pos.x, pos.y, angle, meteorLen, 0.9 * fade);
    return;
  }

  // --- CHAPTER 4: 05 · TOP LIKED CREATORS — Jagged Asteroid + Meteor Grazing Ridge ---
  if (chapter === 4) {
    const asteroidImg = getCosmicAsset("asteroid");
    if (asteroidImg) {
      drawRightFeatureAsset(
        ctx,
        asteroidImg,
        width,
        height,
        1.02 + p * 0.09,
        -0.03 + p * 0.055,
        (1 - p) * width * 0.02,
        Math.sin(p * Math.PI) * -height * 0.01,
        0.98
      );
    }

    // Meteor skimming past the sunlit upper-left ridge of the asteroid
    const t = easeOutCubic(Math.min(1, p * 1.15));
    const mx = width * (isPortrait ? 0.15 + t * 0.52 : 0.34 + t * 0.34);
    const my = height * (isPortrait ? 0.48 + t * 0.12 : 0.24 + t * 0.18);
    const meteorLen = baseScale * 0.34 * (0.8 + t * 0.25);
    const fadeOut = p > 0.78 ? 1 - (p - 0.78) / 0.22 : 1;
    drawMeteorPlate(ctx, mx, my, 0.42, meteorLen, 0.85 * fadeOut);
    return;
  }

  // --- CONTINUOUS METEOR FALLBACK FOR OTHER CHAPTERS (until remaining assets are added) ---
  if (chapter === 7) {
    const earthImg = getCosmicAsset("earthHorizon");
    if (earthImg) {
      drawBottomHorizonAsset(ctx, earthImg, width, height, 1.06 + p * 0.05, 0, 0.92);
    }
  }

  const m = sampleMeteorPath(chapter, p);
  const mProj = project3D(
    { x: m.x, y: m.y, z: m.z },
    cam,
    width * 0.5,
    height * 0.5
  );
  if (mProj) {
    const angle = Math.atan2(m.vy, m.vx);
    const lengthPx = baseScale * Math.max(0.22, Math.min(0.45, mProj.scale / 1800));
    const fade = chapter === 8 ? Math.max(0.15, 1 - p * 0.75) : 0.9;
    drawMeteorPlate(ctx, mProj.x, mProj.y, angle, lengthPx, fade);
  }
  void globalTime;
}
