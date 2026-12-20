const SANS =
  '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';

/** Draws a crisp minimalist matte-black smartphone frame and returns the inner screen rect. */
export function drawPhoneShell(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number
): { sx: number; sy: number; sw: number; sh: number; radius: number } {
  const outerR = Math.round(w * 0.115);
  const bezel = Math.max(8, Math.round(w * 0.032));
  const innerR = Math.max(6, outerR - bezel);

  ctx.save();
  // Subtle natural drop shadow on studio surface
  ctx.shadowColor = "rgba(0, 0, 0, 0.55)";
  ctx.shadowBlur = Math.round(w * 0.1);
  ctx.shadowOffsetY = Math.round(w * 0.035);

  ctx.fillStyle = "#18181b";
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, outerR);
  ctx.fill();
  ctx.restore();

  // Subtle brushed titanium rim
  ctx.save();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
  ctx.lineWidth = Math.max(1.5, w * 0.004);
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, outerR);
  ctx.stroke();

  // Inner screen background
  const sx = x + bezel;
  const sy = y + bezel;
  const sw = w - bezel * 2;
  const sh = h - bezel * 2;
  ctx.fillStyle = "#09090b";
  ctx.beginPath();
  ctx.roundRect(sx, sy, sw, sh, innerR);
  ctx.fill();
  ctx.restore();

  return { sx, sy, sw, sh, radius: innerR };
}

/** Draws the top status bar & dynamic island inside the phone screen. */
export function drawPhoneStatusBar(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  sw: number,
  timeStr = "12:00"
): void {
  const barH = Math.round(sw * 0.11);
  const islandW = Math.round(sw * 0.27);
  const islandH = Math.round(sw * 0.068);
  const islandX = sx + (sw - islandW) * 0.5;
  const islandY = sy + Math.round(barH * 0.26);

  ctx.save();
  ctx.fillStyle = "#000000";
  ctx.beginPath();
  ctx.roundRect(islandX, islandY, islandW, islandH, islandH * 0.5);
  ctx.fill();

  const fontSz = Math.round(sw * 0.038);
  ctx.fillStyle = "#f4f4f5";
  ctx.font = `600 ${fontSz}px ${SANS}`;
  ctx.textAlign = "left";
  ctx.fillText(timeStr, sx + Math.round(sw * 0.08), islandY + islandH * 0.78);

  // Subtle battery & signal bars on top-right
  const bx = sx + sw - Math.round(sw * 0.14);
  const by = islandY + Math.round(islandH * 0.22);
  ctx.strokeStyle = "rgba(244, 244, 245, 0.8)";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(bx, by, Math.round(sw * 0.06), Math.round(islandH * 0.55), 3);
  ctx.stroke();
  ctx.fillStyle = "#f4f4f5";
  ctx.fillRect(
    bx + 2,
    by + 2,
    Math.round(sw * 0.045),
    Math.max(2, Math.round(islandH * 0.55) - 4)
  );
  ctx.restore();
}

/** Draws a crisp minimalist heart icon (filled or outline). */
export function drawHeartIcon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  filled: boolean,
  color = "#f4f4f5",
  alpha = 1
): void {
  const r = size * 0.5;
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.translate(cx, cy);
  ctx.beginPath();
  ctx.moveTo(0, r * 0.82);
  ctx.bezierCurveTo(-r * 1.15, r * 0.1, -r * 1.05, -r * 0.82, -r * 0.45, -r * 0.82);
  ctx.bezierCurveTo(-r * 0.12, -r * 0.82, 0, -r * 0.45, 0, -r * 0.35);
  ctx.bezierCurveTo(0, -r * 0.45, r * 0.12, -r * 0.82, r * 0.45, -r * 0.82);
  ctx.bezierCurveTo(r * 1.05, -r * 0.82, r * 1.15, r * 0.1, 0, r * 0.82);
  ctx.closePath();

  if (filled) {
    ctx.fillStyle = color;
    ctx.fill();
  } else {
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(1.5, size * 0.08);
    ctx.stroke();
  }
  ctx.restore();
}

/** Draws a crisp bookmark icon (filled or outline). */
export function drawBookmarkIcon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  filled: boolean,
  color = "#f4f4f5",
  alpha = 1
): void {
  const w = size * 0.72;
  const h = size * 0.92;
  const x0 = cx - w * 0.5;
  const y0 = cy - h * 0.5;

  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x0 + w, y0);
  ctx.lineTo(x0 + w, y0 + h);
  ctx.lineTo(cx, y0 + h * 0.68);
  ctx.lineTo(x0, y0 + h);
  ctx.closePath();

  if (filled) {
    ctx.fillStyle = color;
    ctx.fill();
  } else {
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(1.5, size * 0.08);
    ctx.stroke();
  }
  ctx.restore();
}

/** Draws an authentic minimal camera viewfinder overlay (rule-of-thirds grid, focus bracket, shutter button). */
export function drawCameraViewfinder(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  sw: number,
  sh: number,
  shutterProgress: number,
  focusPulse: number
): void {
  const topBarH = Math.round(sh * 0.11);
  const botBarH = Math.round(sh * 0.18);
  const frameY = sy + topBarH;
  const frameH = sh - topBarH - botBarH;

  // Rule of thirds grid
  ctx.save();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.22)";
  ctx.lineWidth = 1;
  for (let i = 1; i <= 2; i++) {
    const gx = sx + (sw * i) / 3;
    const gy = frameY + (frameH * i) / 3;
    ctx.beginPath();
    ctx.moveTo(gx, frameY);
    ctx.lineTo(gx, frameY + frameH);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(sx, gy);
    ctx.lineTo(sx + sw, gy);
    ctx.stroke();
  }

  // Yellow-gold focus reticle settling smoothly
  const fSize = Math.round(sw * (0.19 - focusPulse * 0.03));
  const fx = sx + sw * 0.56 - fSize * 0.5;
  const fy = frameY + frameH * 0.48 - fSize * 0.5;
  const corner = Math.round(fSize * 0.24);
  ctx.strokeStyle = "rgba(250, 204, 21, 0.9)";
  ctx.lineWidth = Math.max(1.5, sw * 0.0045);

  const corners: [number, number, number, number][] = [
    [fx, fy, 1, 1],
    [fx + fSize, fy, -1, 1],
    [fx, fy + fSize, 1, -1],
    [fx + fSize, fy + fSize, -1, -1],
  ];
  corners.forEach(([cx, cy, dx, dy]) => {
    ctx.beginPath();
    ctx.moveTo(cx + dx * corner, cy);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx, cy + dy * corner);
    ctx.stroke();
  });

  // Top & bottom matte camera bars
  ctx.fillStyle = "rgba(9, 9, 11, 0.88)";
  ctx.fillRect(sx, sy, sw, topBarH);
  ctx.fillRect(sx, sy + sh - botBarH, sw, botBarH);

  // Mode label ("PHOTO")
  const modeSz = Math.round(sw * 0.032);
  ctx.fillStyle = "#facc15";
  ctx.font = `600 ${modeSz}px ${SANS}`;
  ctx.textAlign = "center";
  ctx.fillText("PHOTO", sx + sw * 0.5, sy + sh - botBarH + Math.round(botBarH * 0.24));

  // Shutter button
  const btnX = sx + sw * 0.5;
  const btnY = sy + sh - botBarH + Math.round(botBarH * 0.62);
  const outerR = Math.round(sw * 0.092);
  const pressScale =
    shutterProgress > 0 && shutterProgress < 1
      ? 1 - Math.sin(shutterProgress * Math.PI) * 0.14
      : 1;

  ctx.strokeStyle = "#f4f4f5";
  ctx.lineWidth = Math.max(2, sw * 0.008);
  ctx.beginPath();
  ctx.arc(btnX, btnY, outerR, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = "#f4f4f5";
  ctx.beginPath();
  ctx.arc(btnX, btnY, outerR * 0.82 * pressScale, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
