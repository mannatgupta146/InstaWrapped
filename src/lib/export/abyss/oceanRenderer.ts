import { getAbyssVideo, syncAbyssVideos } from "./assets";
import { ABYSS_CHAPTERS, easeInOutCubic, segmentProgress } from "./timeline";

function drawVideoCover(
  ctx: CanvasRenderingContext2D,
  video: HTMLVideoElement,
  width: number,
  height: number,
  zoom: number,
  panX: number,
  panY: number,
  alpha: number
): boolean {
  if (alpha <= 0.005 || video.readyState < 2 || video.videoWidth === 0 || video.videoHeight === 0) {
    return false;
  }
  const baseScale = Math.max(width / video.videoWidth, height / video.videoHeight);
  const drawW = video.videoWidth * baseScale * zoom;
  const drawH = video.videoHeight * baseScale * zoom;
  const dx = (width - drawW) * 0.5 + panX;
  const dy = (height - drawH) * 0.5 + panY;

  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.drawImage(video, dx, dy, drawW, drawH);
  ctx.restore();
  return true;
}

/**
 * Renders the continuous real-footage underwater exploration backdrop:
 * - Synchronized HD underwater video clips for all 8 chapters
 * - Smooth cross-dissolves into pre-started next-chapter footage
 * - Unified tropical blue-teal ocean color grading across all clips
 * - Subtle continuous marine snow particles and top sunlight glow
 * - Local contrast scrim behind text zones
 */
export function drawAbyssOceanBackdrop(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  sceneIndex: number,
  p: number,
  depthMeters: number,
  timeMs: number,
  isAnimated: boolean
): void {
  const isPortrait = height > width;
  const ch = ABYSS_CHAPTERS[sceneIndex] ?? ABYSS_CHAPTERS[0];
  const sceneDurSec = (ch.endMs - ch.startMs) / 1000;
  const tSec = timeMs / 1000;

  syncAbyssVideos(sceneIndex, p, isAnimated, sceneDurSec);

  // 1. Base ocean color fallback
  const bg = ctx.createLinearGradient(0, 0, 0, height);
  bg.addColorStop(0, "#0b526e");
  bg.addColorStop(1, "#041c2b");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // 2. Active HD underwater video + smooth cross-dissolve into next chapter
  const activeVideo = getAbyssVideo(sceneIndex);
  const nextVideo = sceneIndex < 7 ? getAbyssVideo(sceneIndex + 1) : null;
  const crossT =
    isAnimated && nextVideo && p >= 0.82
      ? easeInOutCubic(segmentProgress(p, 0.82, 1.0))
      : 0;

  const zoom = 1.03 + p * 0.04;
  const swayX = Math.sin(tSec * 0.5) * width * 0.008;
  const swayY = Math.cos(tSec * 0.4) * height * 0.006;

  if (activeVideo) {
    drawVideoCover(
      ctx,
      activeVideo,
      width,
      height,
      zoom,
      swayX,
      swayY,
      1 - crossT * 0.25
    );
  }
  if (nextVideo && crossT > 0.01) {
    drawVideoCover(ctx, nextVideo, width, height, 1.03, swayX, swayY, crossT);
  }

  // 3. Unified tropical ocean color grading so all 8 clips feel like one ocean
  const depthNorm = Math.min(1, Math.max(0, (depthMeters - 3) / 24));
  ctx.save();
  const gradeGrad = ctx.createLinearGradient(0, 0, 0, height);
  gradeGrad.addColorStop(0, `rgba(12, 92, 124, ${(0.16 + depthNorm * 0.08).toFixed(3)})`);
  gradeGrad.addColorStop(1, `rgba(4, 30, 48, ${(0.24 + depthNorm * 0.12).toFixed(3)})`);
  ctx.fillStyle = gradeGrad;
  ctx.fillRect(0, 0, width, height);

  // Subtle top sunlight glow
  const sunGlow = ctx.createRadialGradient(
    width * 0.55,
    -height * 0.1,
    width * 0.05,
    width * 0.55,
    0,
    Math.max(width, height) * 0.72
  );
  sunGlow.addColorStop(0, `rgba(150, 232, 255, ${(0.16 - depthNorm * 0.08).toFixed(3)})`);
  sunGlow.addColorStop(1, "rgba(150, 232, 255, 0)");
  ctx.fillStyle = sunGlow;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();

  // 4. Delicate continuous suspended marine particles
  ctx.save();
  for (let i = 0; i < 36; i++) {
    const px = ((i * 0.6180339 + tSec * (0.008 + (i % 3) * 0.004)) % 1) * width;
    const py = ((i * 0.381966 + Math.sin(tSec * 0.7 + i) * 0.03 - tSec * 0.012) % 1 + 1) % 1 * height;
    const r = 1.0 + (i % 3) * 0.6;
    ctx.fillStyle = `rgba(205, 244, 255, ${(0.14 + (i % 4) * 0.05).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // 5. Adaptive local contrast scrim behind text zone without darkening the whole scene
  ctx.save();
  if (sceneIndex === 0 || sceneIndex === 7) {
    const radGrad = ctx.createRadialGradient(
      width * 0.5,
      height * 0.5,
      Math.min(width, height) * 0.1,
      width * 0.5,
      height * 0.5,
      Math.max(width, height) * 0.65
    );
    radGrad.addColorStop(0, "rgba(3, 20, 34, 0.48)");
    radGrad.addColorStop(1, "rgba(3, 20, 34, 0.14)");
    ctx.fillStyle = radGrad;
    ctx.fillRect(0, 0, width, height);
  } else if (isPortrait) {
    const vGrad = ctx.createLinearGradient(0, 0, 0, height);
    vGrad.addColorStop(0, "rgba(3, 20, 34, 0.66)");
    vGrad.addColorStop(0.55, "rgba(3, 20, 34, 0.42)");
    vGrad.addColorStop(1, "rgba(3, 20, 34, 0.16)");
    ctx.fillStyle = vGrad;
    ctx.fillRect(0, 0, width, height);
  } else if (sceneIndex === 2 || sceneIndex === 5) {
    // Right-side scrim for right-aligned chapters
    const rGrad = ctx.createLinearGradient(width * 0.34, 0, width, 0);
    rGrad.addColorStop(0, "rgba(3, 20, 34, 0)");
    rGrad.addColorStop(0.38, "rgba(3, 20, 34, 0.36)");
    rGrad.addColorStop(1, "rgba(3, 20, 34, 0.72)");
    ctx.fillStyle = rGrad;
    ctx.fillRect(width * 0.34, 0, width * 0.66, height);
  } else {
    const hGrad = ctx.createLinearGradient(0, 0, width * 0.66, 0);
    hGrad.addColorStop(0, "rgba(3, 20, 34, 0.7)");
    hGrad.addColorStop(0.62, "rgba(3, 20, 34, 0.36)");
    hGrad.addColorStop(1, "rgba(3, 20, 34, 0)");
    ctx.fillStyle = hGrad;
    ctx.fillRect(0, 0, width * 0.66, height);
  }
  ctx.restore();
}
