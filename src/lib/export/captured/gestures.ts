/** Subtle photographic film grain overlay (deterministic, lightweight). */
export function drawSubtleGrain(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  alpha = 0.035
): void {
  ctx.save();
  ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
  const step = 42;
  for (let y = 12; y < height; y += step) {
    for (let x = 18; x < width; x += step) {
      const n = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
      const f = n - Math.floor(n);
      if (f > 0.62) {
        ctx.fillRect(x + f * 18, y + (1 - f) * 14, 1.5, 1.5);
      }
    }
  }
  ctx.restore();
}

/** Draws a subtle natural tap ripple (clean white ring, no neon). */
export function drawTapRipple(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  progress: number
): void {
  if (progress <= 0 || progress >= 1) return;
  const alpha = (1 - progress) * 0.55;
  ctx.save();
  ctx.strokeStyle = `rgba(255, 255, 255, ${alpha.toFixed(3)})`;
  ctx.lineWidth = Math.max(1.5, (1 - progress) * 3);
  ctx.beginPath();
  ctx.arc(x, y, radius * (0.35 + progress * 0.85), 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}
