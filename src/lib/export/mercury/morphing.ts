import { easeInOutCubic, segmentProgress } from "../cosmic/types";
import { MERCURY_SCENES, type MercuryTransitionState } from "./timeline";

/**
 * SDF Shape IDs in the Three.js liquid-chrome raymarcher:
 * 0 = Sphere
 * 1 = Organic Liquid Ribbon
 * 2 = Group of 3 Connected Silhouettes
 * 3 = Splitting/Merging Heart + Bookmark Pair
 * 4 = (reserved)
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
  aspect: number
): ChapterTransform {
  const isPortrait = aspect < 0.95;
  const isTallStory = aspect < 0.7; // 9:16 vs 4:5
  const rightX = isPortrait ? 0 : 0.52;
  const rightY = isPortrait ? (isTallStory ? -0.5 : -0.52) : 0.0;
  const stdScale = isPortrait ? (isTallStory ? 0.68 : 0.62) : 0.82;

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
    case 2: // Likes & Saves (starts as Heart 3, morphs mid-chapter into Bookmark 4)
      return {
        shape: 3,
        offsetX: rightX,
        offsetY: rightY,
        scale: isPortrait ? 0.74 : 0.88,
        rotX: 0.05,
        rotYBias: 0.0,
        floorAlpha: 0.18,
      };
    case 3: // Top Creators (Crown)
      return {
        shape: 5,
        offsetX: rightX,
        offsetY: rightY,
        scale: isPortrait ? 0.72 : 0.84,
        rotX: 0.14,
        rotYBias: 0.0,
        floorAlpha: 0.16,
      };
    case 4: // In the DMs (Paper Plane)
      return {
        shape: 6,
        offsetX: rightX,
        offsetY: rightY,
        scale: isPortrait ? 0.8 : 0.94,
        rotX: 0.62,
        rotYBias: -0.38,
        floorAlpha: 0.14,
      };
    case 5: // Top Searches (Magnifying Glass)
      return {
        shape: 7,
        offsetX: rightX,
        offsetY: rightY,
        scale: stdScale,
        rotX: 0.08,
        rotYBias: -0.12,
        floorAlpha: 0.14,
      };
    case 6: // IG Character (Abstract Personality Sculpture)
      return {
        shape: 8,
        offsetX: isPortrait ? (isTallStory ? 0 : 0.34) : rightX,
        offsetY: isPortrait ? (isTallStory ? -0.55 : -0.52) : rightY,
        scale: isPortrait ? (isTallStory ? 0.72 : 0.62) : 0.86,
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
  aspect: number,
  isAnimated: boolean
): MercuryMorphState {
  const isPortrait = aspect < 0.95;
  const elapsedSec = tr.elapsedMs / 1000;
  const gentleYaw = isAnimated ? Math.sin(elapsedSec * 0.7) * 0.18 : 0.08;

  // 1) Inside an 850ms boundary transition window: interpolate smoothly A -> B
  if (tr.isTransitioning && tr.outgoingScene !== null) {
    const from = getChapterTransform(tr.outgoingScene, aspect);
    const to = getChapterTransform(tr.incomingScene, aspect);
    // Outgoing from Likes & Saves ends on Bookmark (shape 4)
    const fromShape = tr.outgoingScene === 2 ? 4 : from.shape;

    const morphT = easeInOutCubic(segmentProgress(tr.transitionProgress, 0.05, 0.85));
    const moveT = easeInOutCubic(segmentProgress(tr.transitionProgress, 0.08, 0.92));
    const ripple = Math.sin(morphT * Math.PI) * 0.14;

    return {
      shapeA: fromShape,
      shapeB: to.shape,
      blend: morphT,
      ripple,
      rotY: gentleYaw + lerp(from.rotYBias, to.rotYBias, moveT),
      rotX: lerp(from.rotX, to.rotX, moveT),
      offsetX: lerp(from.offsetX, to.offsetX, moveT),
      offsetY: lerp(from.offsetY, to.offsetY, moveT),
      scale: lerp(from.scale, to.scale, moveT),
      floorAlpha: lerp(from.floorAlpha, to.floorAlpha, moveT),
    };
  }

  // 2) Scene 0 (0–4s): Sphere (0) -> Organic Ribbon (1) while rising above title
  if (tr.incomingScene === 0) {
    const sc = MERCURY_SCENES[0];
    const p = isAnimated ? tr.elapsedMs / sc.durationMs : 0.75;
    const m = easeInOutCubic(segmentProgress(p, 0.22, 0.72));
    const target = getChapterTransform(0, aspect);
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
    };
  }

  // 3) Scene 7 (34–38s): IG Camera (9) settles into Flowing Chrome Base (10) at lower edge
  if (tr.incomingScene === 7) {
    const sc = MERCURY_SCENES[7];
    const localMs = Math.max(0, tr.elapsedMs - sc.startMs);
    const p = isAnimated ? localMs / sc.durationMs : 0.55;
    const settle = easeInOutCubic(segmentProgress(p, 0.38, 0.78));
    const base = getChapterTransform(7, aspect);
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
    };
  }

  // 4) Steady-state for chapters 1–6
  const cur = getChapterTransform(tr.incomingScene, aspect);
  let shapeA = cur.shape;
  let shapeB = cur.shape;
  let blend = 0;
  let ripple = 0;
  let pulseScale = 0;

  if (tr.incomingScene === 2) {
    if (isAnimated) {
      const sc = MERCURY_SCENES[2];
      const p = (tr.elapsedMs - sc.startMs) / sc.durationMs;
      // Heart pulses smoothly at p=0.14..0.30, then morphs fluidly into Bookmark over p=0.32..0.58
      if (p >= 0.14 && p <= 0.3) {
        pulseScale = Math.sin(((p - 0.14) / 0.16) * Math.PI) * 0.08;
      }
      shapeA = 3;
      shapeB = 4;
      blend = easeInOutCubic(segmentProgress(p, 0.32, 0.58));
      ripple = Math.sin(blend * Math.PI) * 0.11;
    } else {
      shapeA = 3;
      shapeB = 4;
      blend = 0;
    }
  }

  return {
    shapeA,
    shapeB,
    blend,
    ripple,
    rotY: gentleYaw + cur.rotYBias,
    rotX: cur.rotX,
    offsetX: cur.offsetX,
    offsetY: cur.offsetY,
    scale: cur.scale + pulseScale,
    floorAlpha: cur.floorAlpha,
  };
}
