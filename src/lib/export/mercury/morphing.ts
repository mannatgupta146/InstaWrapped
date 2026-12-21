import { easeInOutCubic, segmentProgress } from "../cosmic/types";
import { MERCURY_SCENES, type MercuryTransitionState } from "./timeline";

/**
 * SDF Shape IDs in the Three.js liquid-chrome raymarcher:
 * 0 = Sphere
 * 1 = Organic Liquid Ribbon
 * 2 = Group of 3 Connected Silhouettes
 * 3 = Symmetrical Hollow Tubular Heart
 * 4 = Bookmark
 * 5 = Crown
 * 6 = Paper Plane
 * 7 = Magnifying Glass
 * 8 = Abstract Personality Sculpture
 * 9 = Instagram-inspired Camera Symbol
 * 10 = Flowing Chrome Base Wave
 */
export interface MercuryMorphState {
  shapeA: number;
  shapeB: number;
  blend: number;
  ripple: number;
  rotY: number;
  rotX: number;
  offsetX: number;
  offsetY: number;
  scale: number;
  floorAlpha: number;
  heartFill: number;
}

interface ChapterTransform {
  shape: number;
  offsetX: number;
  offsetY: number;
  scale: number;
  rotX: number;
  rotYBias: number;
  floorAlpha: number;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function getChapterTransform(
  chapterIdx: number,
  isPortrait: boolean
): ChapterTransform {
  // vUv.x = 0.5 + offsetX * 0.5 -> offsetX = 0.52 centers object at 76% width (right 45% zone)
  const rightX = isPortrait ? 0 : 0.52;
  const rightY = isPortrait ? -0.27 : 0.0;
  const stdScale = isPortrait ? 0.7 : 0.82;

  switch (chapterIdx) {
    case 0: // Opening (settled ribbon above title)
      return {
        shape: 1,
        offsetX: 0,
        offsetY: isPortrait ? 0.24 : 0.26,
        scale: isPortrait ? 0.94 : 1.08,
        rotX: 0.08,
        rotYBias: 0.0,
        floorAlpha: 0.24,
      };
    case 1: // Your Circle (People)
      return {
        shape: 2,
        offsetX: rightX,
        offsetY: rightY,
        scale: stdScale,
        rotX: 0.06,
        rotYBias: 0.0,
        floorAlpha: 0.2,
      };
    case 2: // Likes (Heart)
      return {
        shape: 3,
        offsetX: rightX,
        offsetY: rightY,
        scale: isPortrait ? 0.78 : 0.92,
        rotX: 0.04,
        rotYBias: 0.0,
        floorAlpha: 0.18,
      };
    case 3: // Saves (Bookmark)
      return {
        shape: 4,
        offsetX: rightX,
        offsetY: rightY,
        scale: stdScale,
        rotX: 0.08,
        rotYBias: -0.15,
        floorAlpha: 0.18,
      };
    case 4: // Top Creators (Crown)
      return {
        shape: 5,
        offsetX: rightX,
        offsetY: rightY,
        scale: isPortrait ? 0.72 : 0.86,
        rotX: 0.16,
        rotYBias: 0.0,
        floorAlpha: 0.16,
      };
    case 5: // In the DMs (Paper Plane - 3/4 top-front angle showing V-fold & notched wings)
      return {
        shape: 6,
        offsetX: rightX,
        offsetY: rightY,
        scale: isPortrait ? 0.8 : 0.94,
        rotX: 0.62,
        rotYBias: -0.38,
        floorAlpha: 0.14,
      };
    case 6: // Top Searches (Magnifying Glass)
      return {
        shape: 7,
        offsetX: rightX,
        offsetY: rightY,
        scale: stdScale,
        rotX: 0.08,
        rotYBias: -0.12,
        floorAlpha: 0.14,
      };
    case 7: // IG Character (Abstract Personality Sculpture)
      return {
        shape: 8,
        offsetX: rightX,
        offsetY: rightY,
        scale: isPortrait ? 0.74 : 0.88,
        rotX: 0.14,
        rotYBias: 0.18,
        floorAlpha: 0.18,
      };
    default: // Final Summary (IG Camera -> Flowing Chrome Base at bottom edge)
      return {
        shape: 9,
        offsetX: 0,
        offsetY: isPortrait ? -0.58 : -0.58,
        scale: isPortrait ? 0.46 : 0.48,
        rotX: 0.06,
        rotYBias: 0.0,
        floorAlpha: 0.25,
      };
  }
}

export function computeMercuryMorphState(
  tr: MercuryTransitionState,
  isPortrait: boolean,
  isAnimated: boolean
): MercuryMorphState {
  const elapsedSec = tr.elapsedMs / 1000;
  const gentleYaw = isAnimated ? Math.sin(elapsedSec * 0.7) * 0.18 : 0.08;

  // 1) Inside an 850ms boundary transition window: interpolate smoothly A -> B
  if (tr.isTransitioning && tr.outgoingScene !== null) {
    const from = getChapterTransform(tr.outgoingScene, isPortrait);
    const to = getChapterTransform(tr.incomingScene, isPortrait);

    const morphT = easeInOutCubic(segmentProgress(tr.transitionProgress, 0.05, 0.85));
    const moveT = easeInOutCubic(segmentProgress(tr.transitionProgress, 0.08, 0.92));
    const ripple = Math.sin(morphT * Math.PI) * 0.14;

    return {
      shapeA: from.shape,
      shapeB: to.shape,
      blend: morphT,
      ripple,
      rotY: gentleYaw + lerp(from.rotYBias, to.rotYBias, moveT),
      rotX: lerp(from.rotX, to.rotX, moveT),
      offsetX: lerp(from.offsetX, to.offsetX, moveT),
      offsetY: lerp(from.offsetY, to.offsetY, moveT),
      scale: lerp(from.scale, to.scale, moveT),
      floorAlpha: lerp(from.floorAlpha, to.floorAlpha, moveT),
      heartFill: tr.outgoingScene === 2 ? 1 - morphT : tr.incomingScene === 2 ? 0 : 0,
    };
  }

  // 2) Scene 0 (0–4s): Sphere (0) -> Organic Ribbon (1) while rising above title
  if (tr.incomingScene === 0) {
    const sc = MERCURY_SCENES[0];
    const p = isAnimated ? tr.elapsedMs / sc.durationMs : 0.75;
    const m = easeInOutCubic(segmentProgress(p, 0.22, 0.72));
    const target = getChapterTransform(0, isPortrait);
    return {
      shapeA: 0,
      shapeB: 1,
      blend: m,
      ripple: Math.sin(m * Math.PI) * 0.14,
      rotY: gentleYaw,
      rotX: lerp(0.14, target.rotX, m),
      offsetX: 0,
      offsetY: lerp(0.04, target.offsetY, m),
      scale: lerp(1.02, target.scale, m),
      floorAlpha: lerp(0.55, target.floorAlpha, m),
      heartFill: 0,
    };
  }

  // 3) Scene 8 (34–38s): IG Camera (9) settles into Flowing Chrome Base (10) at lower edge
  if (tr.incomingScene === 8) {
    const sc = MERCURY_SCENES[8];
    const localMs = Math.max(0, tr.elapsedMs - sc.startMs);
    const p = isAnimated ? localMs / sc.durationMs : 0.55;
    const settle = easeInOutCubic(segmentProgress(p, 0.38, 0.78));
    const base = getChapterTransform(8, isPortrait);
    return {
      shapeA: 9,
      shapeB: 10,
      blend: settle,
      ripple: Math.sin(settle * Math.PI) * 0.11,
      rotY: gentleYaw * 0.6,
      rotX: lerp(base.rotX, 0.12, settle),
      offsetX: 0,
      offsetY: lerp(base.offsetY, isPortrait ? -0.66 : -0.68, settle),
      scale: lerp(base.scale, isPortrait ? 0.88 : 0.94, settle),
      floorAlpha: lerp(base.floorAlpha, 0.44, settle),
      heartFill: 0,
    };
  }

  // 4) Steady-state for chapters 1–7 (with click/fill & pulse in Likes chapter)
  const cur = getChapterTransform(tr.incomingScene, isPortrait);
  let pulseScale = 0;
  let heartFill = 0;
  if (tr.incomingScene === 2) {
    if (isAnimated) {
      const sc = MERCURY_SCENES[2];
      const p = (tr.elapsedMs - sc.startMs) / sc.durationMs;
      // Like-click liquid fill flows smoothly inward over p=0.25..0.62
      heartFill = easeInOutCubic(segmentProgress(p, 0.25, 0.62));
      if (p >= 0.28 && p <= 0.5) {
        pulseScale = Math.sin(((p - 0.28) / 0.22) * Math.PI) * 0.085;
      } else if (p >= 0.58 && p <= 0.78) {
        pulseScale = Math.sin(((p - 0.58) / 0.2) * Math.PI) * 0.05;
      }
    } else {
      heartFill = 1;
    }
  }

  return {
    shapeA: cur.shape,
    shapeB: cur.shape,
    blend: 0,
    ripple: 0,
    rotY: gentleYaw + cur.rotYBias,
    rotX: cur.rotX,
    offsetX: cur.offsetX,
    offsetY: cur.offsetY,
    scale: cur.scale + pulseScale,
    floorAlpha: cur.floorAlpha,
    heartFill,
  };
}
