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

  // Portrait framing: anchor toward lower-right so upper/mid text stays unobstructed
  const fitScale = Math.max((width * 1.12) / img.naturalWidth, (height * 0.54) / img.naturalHeight);
  const drawW = img.naturalWidth * fitScale * scaleMult;
  const drawH = img.naturalHeight * fitScale * scaleMult;

  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.globalCompositeOperation = "screen";
  ctx.translate(width * 0.74 + offsetX, height * 0.79 + offsetY);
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

    // Hero meteor streaking diagonally across upper-right sky and exiting off-screen
    const mx = width * (isPortrait ? 0.25 + p * 0.93 : 0.44 + p * 0.72);
    const my = height * (isPortrait ? 0.52 + p * 0.22 : 0.22 + p * 0.32);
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

    // Straight diagonal hypersonic meteor streak past the planet and out of screen
    const t = easeInOutCubic(Math.max(0, Math.min(1, p)));
    const startX = width * (isPortrait ? 0.14 : 0.36);
    const startY = height * (isPortrait ? 0.48 : 0.16);
    const endX = width * 1.18;
    const endY = height * (isPortrait ? 0.72 : 0.84);
    const mx = startX + (endX - startX) * t;
    const my = startY + (endY - startY) * t;
    const angle = Math.atan2(endY - startY, endX - startX);
    const meteorLen = baseScale * 0.36 * (0.85 + t * 0.25);
    const fade = p < 0.08 ? p / 0.08 : 1;
    drawMeteorPlate(ctx, mx, my, angle, meteorLen, 0.9 * fade);
    return;
  }

  // --- CHAPTER 4: 05 · TOP LIKED CREATORS — Jagged Asteroid + Real Meteor Impact & Vibration ---
  if (chapter === 4) {
    const tImpact = 0.42;
    const startX = width * (isPortrait ? 0.1 : 0.28);
    const startY = height * (isPortrait ? 0.36 : 0.08);
    const impactX = width * (isPortrait ? 0.62 : 0.625);
    const impactY = height * (isPortrait ? 0.72 : 0.365);
    const angle = Math.atan2(impactY - startY, impactX - startX);

    // Damped asteroid recoil + high-frequency shudder after impact
    let vibX = 0;
    let vibY = 0;
    let vibRot = 0;
    if (p >= tImpact) {
      const dt = p - tImpact;
      const decay = Math.exp(-dt * 12.5);
      vibX = (Math.sin(dt * 96) * 0.011 + 0.013) * decay * width;
      vibY = (Math.cos(dt * 84) * 0.009 + 0.008) * decay * height;
      vibRot = Math.sin(dt * 72) * decay * 0.016;
    }

    const asteroidImg = getCosmicAsset("asteroid");
    if (asteroidImg) {
      drawRightFeatureAsset(
        ctx,
        asteroidImg,
        width,
        height,
        1.02 + p * 0.09,
        -0.03 + p * 0.055 + vibRot,
        (1 - p) * width * 0.02 + vibX,
        Math.sin(p * Math.PI) * -height * 0.01 + vibY,
        0.98
      );
    }

    // Phase 1: Meteor streaking toward the sunlit ridge and vaporizing on impact
    if (p <= tImpact) {
      const rawU = p / tImpact;
      const u = rawU * (0.65 + 0.35 * rawU);
      const mx = startX + (impactX - startX) * u;
      const my = startY + (impactY - startY) * u;
      const meteorLen = baseScale * 0.32 * (0.8 + u * 0.25);
      const fadeIn = p < 0.06 ? p / 0.06 : 1;
      drawMeteorPlate(ctx, mx, my, angle, meteorLen, 0.96 * fadeIn);
    } else if (p < tImpact + 0.1) {
      const tailFade = 1 - (p - tImpact) / 0.1;
      drawMeteorPlate(
        ctx,
        impactX + vibX * 0.5,
        impactY + vibY * 0.5,
        angle,
        baseScale * 0.24 * tailFade,
        0.85 * tailFade
      );
    }

    // Phase 2: Impact flash, expanding shockwave, and ejected debris sparks
    if (p >= tImpact) {
      const dt = p - tImpact;
      const ix = impactX + vibX * 0.65;
      const iy = impactY + vibY * 0.65;

      ctx.save();
      ctx.globalCompositeOperation = "screen";

      // Hot white-gold flash -> cooling crater ember
      if (dt < 0.48) {
        const flashU = dt / 0.48;
        const flashAlpha = dt < 0.035 ? dt / 0.035 : Math.pow(1 - flashU, 1.6);
        const flashR = baseScale * (0.04 + easeOutCubic(Math.min(1, dt * 6)) * 0.11);
        const grad = ctx.createRadialGradient(ix, iy, 0, ix, iy, flashR);
        grad.addColorStop(0, `rgba(255, 252, 235, ${0.95 * flashAlpha})`);
        grad.addColorStop(0.28, `rgba(255, 195, 105, ${0.78 * flashAlpha})`);
        grad.addColorStop(0.65, `rgba(235, 110, 35, ${0.34 * flashAlpha})`);
        grad.addColorStop(1, "rgba(235, 110, 35, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(ix, iy, flashR, 0, Math.PI * 2);
        ctx.fill();
      }

      // Expanding impact shockwave ring
      if (dt < 0.3) {
        const ringU = easeOutCubic(dt / 0.3);
        const ringR = baseScale * (0.015 + ringU * 0.16);
        const ringAlpha = (1 - ringU) * 0.55;
        ctx.strokeStyle = `rgba(255, 215, 155, ${ringAlpha})`;
        ctx.lineWidth = Math.max(1.5, baseScale * 0.004 * (1 - ringU));
        ctx.beginPath();
        ctx.arc(ix, iy, ringR, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Ejected sparks & rock fragments spraying away from impact
      if (dt < 0.42) {
        const sparkU = easeOutCubic(dt / 0.42);
        const sparkAlpha = Math.pow(1 - dt / 0.42, 1.4);
        const sparkCount = 10;
        for (let i = 0; i < sparkCount; i++) {
          const spread = ((i / (sparkCount - 1)) - 0.5) * 2.1;
          const sAngle = angle + Math.PI + spread;
          const speed = baseScale * (0.08 + ((i * 37) % 10) * 0.014);
          const dist = speed * sparkU;
          const sx = ix + Math.cos(sAngle) * dist;
          const sy = iy + Math.sin(sAngle) * dist;
          const tail = baseScale * 0.022 * (1 - sparkU);
          ctx.strokeStyle = `rgba(255, 210, 130, ${0.85 * sparkAlpha})`;
          ctx.lineWidth = Math.max(1.2, baseScale * 0.0028);
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(sx - Math.cos(sAngle) * tail, sy - Math.sin(sAngle) * tail);
          ctx.stroke();
        }
      }

      ctx.restore();
    }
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
