import { easeInOutCubic, easeOutCubic, segmentProgress } from "../cosmic/types";

/**
 * SDF Shape IDs in the Three.js liquid-chrome raymarcher:
 * 0 = Sphere
 * 1 = Organic Liquid Ribbon
 * 2 = Group of 3 People
 * 3 = Heart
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
  pulse: number;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function computeMercuryMorphState(
  sceneIndex: number,
  p: number,
  isPortrait: boolean,
  isAnimated: boolean
): MercuryMorphState {
  const t = isAnimated ? p : 0.62;

  // Helper for smooth morph window
  const morph = (start: number, end: number) =>
    easeInOutCubic(segmentProgress(t, start, end));
  const move = (start: number, end: number) =>
    easeOutCubic(segmentProgress(t, start, end));

  // Scene 0 (0–4s): Sphere (0) -> Ribbon (1)
  if (sceneIndex === 0) {
    const m = morph(0.28, 0.78);
    const ripple = Math.sin(m * Math.PI) * 0.14;
    return {
      shapeA: 0,
      shapeB: 1,
      blend: m,
      ripple,
      rotY: -0.35 + t * 0.85,
      rotX: 0.15 - t * 0.1,
      offsetX: 0,
      offsetY: lerp(isPortrait ? 0.04 : 0.04, isPortrait ? -0.22 : -0.24, move(0.35, 0.82)),
      scale: lerp(1.05, 0.82, move(0.35, 0.82)),
      floorAlpha: 0.55 * (1 - m * 0.5),
      pulse: 0,
    };
  }

  // Scene 1 (4–8s): Ribbon (1) -> Group of 3 People (2)
  if (sceneIndex === 1) {
    const m = morph(0.04, 0.42);
    const ripple = Math.sin(m * Math.PI) * 0.12;
    return {
      shapeA: 1,
      shapeB: 2,
      blend: m,
      ripple,
      rotY: -0.22 + t * 0.44,
      rotX: 0.08,
      offsetX: isPortrait ? 0 : lerp(0, 0.24, move(0.15, 0.55)),
      offsetY: isPortrait ? lerp(-0.18, 0.16, move(0.12, 0.5)) : 0.02,
      scale: isPortrait ? 0.82 : 0.9,
      floorAlpha: 0.22,
      pulse: 0,
    };
  }

  // Scene 2 (8–12s): People (2) -> Heart (3)
  if (sceneIndex === 2) {
    const m = morph(0.05, 0.42);
    const ripple = Math.sin(m * Math.PI) * 0.15;
    const pulse1 =
      t >= 0.46 && t <= 0.66
        ? Math.sin(((t - 0.46) / 0.2) * Math.PI) * 0.09
        : 0;
    const pulse2 =
      t >= 0.7 && t <= 0.9
        ? Math.sin(((t - 0.7) / 0.2) * Math.PI) * 0.07
        : 0;
    return {
      shapeA: 2,
      shapeB: 3,
      blend: m,
      ripple,
      rotY: -0.25 + t * 0.5,
      rotX: 0.08,
      offsetX: isPortrait ? 0 : lerp(0.12, 0.26, move(0.2, 0.6)),
      offsetY: isPortrait ? lerp(0.1, -0.18, move(0.2, 0.6)) : 0.0,
      scale: (isPortrait ? 0.86 : 0.94) + pulse1 + pulse2,
      floorAlpha: 0.18,
      pulse: pulse1 + pulse2,
    };
  }

  // Scene 3 (12–15s): Heart (3) -> Bookmark (4)
  if (sceneIndex === 3) {
    const m = morph(0.05, 0.44);
    const ripple = Math.sin(m * Math.PI) * 0.13;
    return {
      shapeA: 3,
      shapeB: 4,
      blend: m,
      ripple,
      rotY: -0.28 + t * 0.56,
      rotX: 0.1,
      offsetX: isPortrait ? 0 : lerp(0.22, -0.26, move(0.12, 0.55)),
      offsetY: isPortrait ? -0.16 : 0.02,
      scale: isPortrait ? 0.85 : 0.92,
      floorAlpha: 0.18,
      pulse: 0,
    };
  }

  // Scene 4 (15–20s): Bookmark (4) -> Crown (5)
  if (sceneIndex === 4) {
    const m = morph(0.04, 0.4);
    const ripple = Math.sin(m * Math.PI) * 0.14;
    return {
      shapeA: 4,
      shapeB: 5,
      blend: m,
      ripple,
      rotY: -0.3 + t * 0.6,
      rotX: 0.18,
      offsetX: isPortrait ? 0 : 0.28,
      offsetY: isPortrait ? 0.2 : -0.02,
      scale: isPortrait ? 0.68 : 0.8,
      floorAlpha: 0.15,
      pulse: 0,
    };
  }

  // Scene 5 (20–25s): Crown (5) -> Paper Plane (6)
  if (sceneIndex === 5) {
    const m = morph(0.04, 0.42);
    const glide = move(0.35, 0.95);
    const ripple = Math.sin(m * Math.PI) * 0.14;
    return {
      shapeA: 5,
      shapeB: 6,
      blend: m,
      ripple,
      rotY: -0.5 + t * 0.7,
      rotX: 0.22 - glide * 0.12,
      offsetX: isPortrait ? lerp(-0.08, 0.12, glide) : lerp(0.15, 0.28, glide),
      offsetY: isPortrait ? lerp(0.16, 0.22, glide) : lerp(-0.06, 0.04, glide),
      scale: isPortrait ? 0.74 : 0.86,
      floorAlpha: 0.12,
      pulse: 0,
    };
  }

  // Scene 6 (25–29s): Paper Plane (6) -> Magnifying Glass (7)
  if (sceneIndex === 6) {
    const m = morph(0.05, 0.42);
    const ripple = Math.sin(m * Math.PI) * 0.13;
    return {
      shapeA: 6,
      shapeB: 7,
      blend: m,
      ripple,
      rotY: -0.25 + t * 0.5,
      rotX: 0.12,
      offsetX: isPortrait ? 0 : 0.28,
      offsetY: isPortrait ? 0.22 : 0.0,
      scale: isPortrait ? 0.66 : 0.8,
      floorAlpha: 0.12,
      pulse: 0,
    };
  }

  // Scene 7 (29–34s): Magnifying Glass (7) -> Abstract Personality Sculpture (8)
  if (sceneIndex === 7) {
    const m = morph(0.05, 0.45);
    const ripple = Math.sin(m * Math.PI) * 0.16;
    return {
      shapeA: 7,
      shapeB: 8,
      blend: m,
      ripple,
      rotY: t * 0.9,
      rotX: 0.15 + Math.sin(t * Math.PI) * 0.12,
      offsetX: isPortrait ? 0 : -0.27,
      offsetY: isPortrait ? 0.22 : 0.0,
      scale: isPortrait ? 0.72 : 0.88,
      floorAlpha: 0.18,
      pulse: 0,
    };
  }

  // Scene 8 (34–38s): Abstract Sculpture (8) -> IG Camera (9) -> Flowing Chrome Base (10)
  if (t < 0.48) {
    const m = morph(0.0, 0.36);
    return {
      shapeA: 8,
      shapeB: 9,
      blend: m,
      ripple: Math.sin(m * Math.PI) * 0.14,
      rotY: -0.2 + t * 0.45,
      rotX: 0.08,
      offsetX: 0,
      offsetY: isPortrait ? 0.18 : 0.18,
      scale: isPortrait ? 0.72 : 0.78,
      floorAlpha: 0.22,
      pulse: 0,
    };
  }
  const settle = morph(0.48, 0.82);
  return {
    shapeA: 9,
    shapeB: 10,
    blend: settle,
    ripple: Math.sin(settle * Math.PI) * 0.12,
    rotY: t * 0.25,
    rotX: 0.1,
    offsetX: 0,
    offsetY: lerp(0.18, isPortrait ? -0.34 : -0.36, settle),
    scale: lerp(0.75, 1.05, settle),
    floorAlpha: lerp(0.22, 0.45, settle),
    pulse: 0,
  };
}
