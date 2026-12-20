import { drawCosmicPlate, getCosmicAsset } from "./assets";
import { Camera3D, project3D } from "./types";

/**
 * Renders the deep-space cosmic starfield layer:
 * 1. Pure black (#000000) base.
 * 2. High-resolution `starfield.jpg` plate with slow camera push-in & parallax pan.
 * 3. Subtle foreground 3D parallax dust stars for cinematic depth.
 * 4. Chapter 4 perspective-based star trails during hyperspace acceleration.
 */
export function drawParallaxStarfield(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  cam: Camera3D,
  chapter: number,
  p: number,
  globalTime: number
): void {
  // Pure black void base
  ctx.fillStyle = "#000000";
  ctx.fillRect(0, 0, width, height);

  // Layer 1: High-resolution photographic starfield with slow parallax & push-in
  const starImg = getCosmicAsset("starfield");
  if (starImg) {
    const slowZoom = 1.06 + globalTime * 0.0022 + p * 0.025;
    const panX = -cam.x * 16 - globalTime * 1.4;
    const panY = -cam.y * 12;
    drawCosmicPlate(ctx, starImg, width, height, {
      scale: slowZoom,
      offsetX: panX,
      offsetY: panY,
      rotation: cam.roll * 0.35,
      alpha: 0.96,
      blendMode: "source-over",
    });
  }

  // Layer 2: Subtle 3D foreground parallax stars for depth (restrained, zero neon)
  const starCount = 55;
  for (let i = 0; i < starCount; i++) {
    const layer = i % 3;
    const speedFactor = layer === 0 ? 0.14 : layer === 1 ? 0.32 : 0.6;
    const seed1 = Math.sin(i * 12.9898 + 4.1414) * 43758.5453;
    const seed2 = Math.sin(i * 78.233 + 1.732) * 43758.5453;
    const seed3 = Math.sin(i * 39.425 + 9.21) * 43758.5453;
    const rx = seed1 - Math.floor(seed1);
    const ry = seed2 - Math.floor(seed2);
    const rz = seed3 - Math.floor(seed3);

    const worldX = (rx - 0.5) * 9.5 + cam.x * (1 - speedFactor);
    const worldY = (ry - 0.5) * 6.5 + cam.y * (1 - speedFactor);
    let worldZ = 1.6 + rz * 10.5 - ((globalTime * 0.18 * speedFactor) % 10.5);
    if (worldZ < 0.7) worldZ += 10.5;

    const proj = project3D(
      { x: worldX, y: worldY, z: worldZ },
      cam,
      width * 0.5,
      height * 0.5
    );
    if (!proj) continue;
    if (proj.x < -20 || proj.x > width + 20 || proj.y < -20 || proj.y > height + 20) {
      continue;
    }

    const twinkle = 0.72 + 0.28 * Math.sin(globalTime * 1.4 + i * 2.1);
    const baseAlpha = Math.min(
      0.8,
      (layer === 0 ? 0.24 : layer === 1 ? 0.44 : 0.68) * twinkle
    );
    const starR = Math.max(0.55, (0.75 + layer * 0.4) * (proj.scale / 580));

    ctx.fillStyle =
      i % 7 === 0
        ? `rgba(253, 232, 200, ${baseAlpha.toFixed(3)})`
        : i % 5 === 0
          ? `rgba(205, 224, 248, ${baseAlpha.toFixed(3)})`
          : `rgba(244, 244, 245, ${baseAlpha.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(proj.x, proj.y, starR, 0, Math.PI * 2);
    ctx.fill();

    // Chapter 4: Perspective-based star trails with natural motion blur
    if (chapter === 3 && layer >= 1) {
      const warpIntensity = Math.sin(p * Math.PI);
      const streakLen = (0.04 + warpIntensity * 0.22) * (layer === 2 ? 1.4 : 0.85);
      const tailProj = project3D(
        { x: worldX, y: worldY, z: worldZ + streakLen * 4.5 },
        cam,
        width * 0.5,
        height * 0.5
      );
      if (tailProj) {
        const grad = ctx.createLinearGradient(proj.x, proj.y, tailProj.x, tailProj.y);
        grad.addColorStop(0, `rgba(226, 238, 255, ${(baseAlpha * 0.85).toFixed(3)})`);
        grad.addColorStop(1, "rgba(180, 210, 255, 0)");
        ctx.strokeStyle = grad;
        ctx.lineWidth = Math.max(0.8, starR * 1.15);
        ctx.beginPath();
        ctx.moveTo(proj.x, proj.y);
        ctx.lineTo(tailProj.x, tailProj.y);
        ctx.stroke();
      }
    }
  }
}
