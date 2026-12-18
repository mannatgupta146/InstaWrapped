import JSZip from "jszip";
import type { WrappedReportData } from "@/types";
import { formatCompactCount, formatCount } from "@/lib/formatters";

export type CardRatio = "wide" | "9:16" | "4:5" | "1:1";

export interface WrappedSlide {
  eyebrow: string;
  title: string;
  stat: string;
  subtitle: string;
  list?: string[];
  colors: [string, string, string];
}

export function buildWrappedSlides(data: WrappedReportData): WrappedSlide[] {
  return [
    {
      eyebrow: "YOUR INSTAGRAM WRAPPED",
      title: `@${data.username}`,
      stat:
        data.earliestYear && data.latestYear
          ? data.earliestYear === data.latestYear
            ? `${data.latestYear}`
            : `${data.earliestYear} - ${data.latestYear}`
          : "All Time",
      subtitle: data.fullName
        ? `Welcome back, ${data.fullName}. Here is your year in numbers.`
        : "Your entire Instagram story, distilled into shareable slides.",
      colors: ["#1a0b2e", "#831843", "#f97316"],
    },
    {
      eyebrow: "YOUR CIRCLE",
      title: `${formatCompactCount(data.followersCount)} Followers`,
      stat: `${formatCompactCount(data.mutualsCount)} Mutuals`,
      subtitle: `You follow ${formatCount(data.followingCount)} accounts. ${formatCount(
        data.notFollowingBack.length
      )} don't follow you back.`,
      colors: ["#0f0c29", "#5b21b6", "#ec4899"],
    },
    {
      eyebrow: "DOUBLE-TAPS & SAVES",
      title: `${formatCompactCount(data.likesCount)} Likes`,
      stat: `${formatCompactCount(data.savedCount)} Saved`,
      subtitle: `Plus ${formatCount(data.commentsCount)} comments and ${formatCount(
        data.storyInteractionsCount
      )} story interactions.`,
      colors: ["#2d0a18", "#dc2626", "#fb923c"],
    },
    {
      eyebrow: "IN THE DMS",
      title: `${formatCompactCount(data.messagesCount)} Messages`,
      stat: data.topConversations[0]?.label ?? "Quiet Inbox",
      subtitle: data.topConversations[0]
        ? `Your #1 chat with ${formatCount(data.topConversations[0].count)} messages.`
        : "No DM threads were included in this export.",
      colors: ["#091540", "#1d4ed8", "#7c3aed"],
    },
    {
      eyebrow: "TOP LIKED CREATORS",
      title: data.topLikedCreators[0]?.label ?? "Feed Explorer",
      stat: data.topLikedCreators[0]
        ? `${formatCount(data.topLikedCreators[0].count)} likes`
        : `${formatCount(data.likesCount)} likes`,
      subtitle: "Your most-liked accounts:",
      list: data.topLikedCreators
        .slice(0, 5)
        .map((c, i) => `${i + 1}. ${c.label} (${formatCount(c.count)})`),
      colors: ["#022c22", "#0d9488", "#06b6d4"],
    },
    {
      eyebrow: "TOP CHATS & SEARCHES",
      title: data.topSearches[0]?.label
        ? `"${data.topSearches[0].label}"`
        : "Top Searches",
      stat: `${formatCount(data.searchesCount)} total searches`,
      subtitle: "Your top DM threads:",
      list: data.topConversations
        .slice(0, 5)
        .map((c, i) => `${i + 1}. ${c.label} (${formatCount(c.count)} msgs)`),
      colors: ["#0c1445", "#0284c7", "#4f46e5"],
    },
    {
      eyebrow: "YOUR IG CHARACTER",
      title: `${data.persona.emoji} ${data.persona.title}`,
      stat: "Personality Unlocked",
      subtitle: data.persona.description,
      colors: ["#09090b", "#701a75", "#4c1d95"],
    },
    {
      eyebrow: "FULL YEAR SUMMARY",
      title: `@${data.username} Wrapped`,
      stat: `${formatCompactCount(
        data.likesCount + data.savedCount + data.commentsCount + data.messagesCount
      )} Total Actions`,
      subtitle: "Highlights from your archive:",
      list: [
        `Followers: ${formatCount(data.followersCount)} | Following: ${formatCount(data.followingCount)}`,
        `Likes: ${formatCount(data.likesCount)} | Saved: ${formatCount(data.savedCount)}`,
        `Messages: ${formatCount(data.messagesCount)} | Comments: ${formatCount(data.commentsCount)}`,
        `Searches: ${formatCount(data.searchesCount)} | Stories: ${formatCount(data.storyInteractionsCount)}`,
      ],
      colors: ["#1e1b4b", "#be185d", "#2563eb"],
    },
  ];
}

function getCanvasDimensions(ratio: CardRatio): { width: number; height: number } {
  switch (ratio) {
    case "9:16":
      return { width: 1080, height: 1920 };
    case "4:5":
      return { width: 1080, height: 1350 };
    case "1:1":
      return { width: 1080, height: 1080 };
    case "wide":
    default:
      return { width: 1200, height: 900 };
  }
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(" ");
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export function drawSlideToCanvas(
  canvas: HTMLCanvasElement,
  slides: WrappedSlide[],
  slideIndex: number,
  ratio: CardRatio,
  slideProgress = 1
): void {
  const { width, height } = getCanvasDimensions(ratio);
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const slide = slides[slideIndex];
  const grad = ctx.createLinearGradient(0, 0, width, height);
  grad.addColorStop(0, slide.colors[0]);
  grad.addColorStop(0.5, slide.colors[1]);
  grad.addColorStop(1, slide.colors[2]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // 3D glowing ambient spheres
  const orb1 = ctx.createRadialGradient(
    width * 0.85,
    height * 0.15,
    10,
    width * 0.85,
    height * 0.15,
    width * 0.45
  );
  orb1.addColorStop(0, "rgba(255,255,255,0.28)");
  orb1.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = orb1;
  ctx.fillRect(0, 0, width, height);

  const orb2 = ctx.createRadialGradient(
    width * 0.15,
    height * 0.85,
    10,
    width * 0.15,
    height * 0.85,
    width * 0.5
  );
  orb2.addColorStop(0, "rgba(255,255,255,0.22)");
  orb2.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = orb2;
  ctx.fillRect(0, 0, width, height);

  const baseScale = Math.min(width, height);

  // 3D Floating Glass Sphere (top-right)
  const sphereX = width * 0.88;
  const sphereY = height * 0.22;
  const sphereR = baseScale * 0.16;
  const sphereGrad = ctx.createRadialGradient(
    sphereX - sphereR * 0.35,
    sphereY - sphereR * 0.35,
    sphereR * 0.1,
    sphereX,
    sphereY,
    sphereR
  );
  sphereGrad.addColorStop(0, "rgba(255,255,255,0.24)");
  sphereGrad.addColorStop(1, "rgba(255,255,255,0.04)");
  ctx.fillStyle = sphereGrad;
  ctx.beginPath();
  ctx.arc(sphereX, sphereY, sphereR, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.22)";
  ctx.lineWidth = 2;
  ctx.stroke();

  // 3D Tilted Glass Square (bottom-left)
  ctx.save();
  ctx.translate(width * 0.08, height * 0.78);
  ctx.rotate(-0.22);
  const sqSize = baseScale * 0.22;
  ctx.fillStyle = "rgba(255,255,255,0.07)";
  ctx.beginPath();
  ctx.roundRect(-sqSize / 2, -sqSize / 2, sqSize, sqSize, 28);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.2)";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();

  const pad = Math.round(width * 0.08);
  const contentWidth = width - pad * 2;
  const isCompactHeight = height <= width;

  // Eyebrow
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  ctx.font = `700 ${Math.round(baseScale * 0.024)}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
  ctx.fillText(slide.eyebrow, pad, Math.round(height * (isCompactHeight ? 0.08 : 0.09)));

  // Pre-measure content so the 3D glass card hugs it snugly & centers vertically
  const innerPadX = Math.round(width * 0.06);
  const innerWidth = contentWidth - innerPadX * 2;

  const titleFontSize = Math.round(baseScale * (isCompactHeight ? 0.056 : 0.066));
  ctx.font = `900 ${titleFontSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
  const titleLines = wrapText(ctx, slide.title, innerWidth);

  const statFontSize = Math.round(baseScale * 0.032);
  ctx.font = `700 ${statFontSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
  const statWidth = Math.min(innerWidth, ctx.measureText(slide.stat).width + 48);
  const pillHeight = statFontSize + 26;

  const subFontSize = Math.round(baseScale * 0.028);
  ctx.font = `400 ${subFontSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
  const subLines = wrapText(ctx, slide.subtitle, innerWidth);

  const listSize = Math.round(baseScale * 0.025);
  ctx.font = `600 ${listSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
  const listWrapped: string[] = [];
  if (slide.list && slide.list.length > 0) {
    for (const row of slide.list) {
      listWrapped.push(...wrapText(ctx, row, innerWidth - 24));
    }
  }

  const cardPadY = Math.round(baseScale * 0.06);
  const totalContentHeight =
    titleLines.length * (titleFontSize * 1.15) +
    16 +
    pillHeight +
    28 +
    subLines.length * (subFontSize * 1.38) +
    (listWrapped.length > 0 ? 28 + listWrapped.length * (listSize * 1.55) : 0);

  const panelHeight = totalContentHeight + cardPadY * 2;
  const panelTop = Math.round((height - panelHeight) / 2);

  // Elevated 3D Glass Panel
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.38)";
  ctx.shadowBlur = 48;
  ctx.shadowOffsetY = 22;
  const panelGrad = ctx.createLinearGradient(pad, panelTop, pad + contentWidth, panelTop + panelHeight);
  panelGrad.addColorStop(0, "rgba(255,255,255,0.16)");
  panelGrad.addColorStop(1, "rgba(255,255,255,0.07)");
  ctx.fillStyle = panelGrad;
  ctx.beginPath();
  ctx.roundRect(pad, panelTop, contentWidth, panelHeight, 32);
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = "rgba(255,255,255,0.3)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(pad, panelTop, contentWidth, panelHeight, 32);
  ctx.stroke();

  // Render content inside glass panel
  const innerX = pad + innerPadX;
  let y = panelTop + cardPadY + titleFontSize * 0.85;

  ctx.fillStyle = "#ffffff";
  ctx.font = `900 ${titleFontSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
  for (const l of titleLines) {
    ctx.fillText(l, innerX, y);
    y += titleFontSize * 1.15;
  }

  y += 8;
  ctx.font = `700 ${statFontSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
  ctx.fillStyle = "rgba(255,255,255,0.18)";
  ctx.beginPath();
  ctx.roundRect(innerX, y, statWidth, pillHeight, 18);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.28)";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = "#ffffff";
  ctx.fillText(slide.stat, innerX + 24, y + statFontSize + 7);
  y += pillHeight + 34;

  ctx.font = `400 ${subFontSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
  ctx.fillStyle = "rgba(255,255,255,0.92)";
  for (const l of subLines) {
    ctx.fillText(l, innerX, y);
    y += subFontSize * 1.38;
  }

  if (listWrapped.length > 0) {
    // Subtle divider line
    ctx.strokeStyle = "rgba(255,255,255,0.18)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(innerX, y - 4);
    ctx.lineTo(innerX + innerWidth, y - 4);
    ctx.stroke();

    y += 22;
    ctx.font = `600 ${listSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
    for (const l of listWrapped) {
      ctx.fillStyle = "rgba(255,255,255,0.85)";
      ctx.beginPath();
      ctx.arc(innerX + 5, y - listSize * 0.3, 4, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#ffffff";
      ctx.fillText(l, innerX + 20, y);
      y += listSize * 1.55;
    }
  }

  // Watermark footer
  ctx.fillStyle = "rgba(255,255,255,0.7)";
  ctx.font = `600 ${Math.round(width * 0.022)}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
  ctx.fillText("Insta Wrapped", pad, height - Math.round(height * 0.05));
}

export async function downloadSingleSlidePng(
  slides: WrappedSlide[],
  slideIndex: number,
  ratio: CardRatio,
  username: string
): Promise<void> {
  const canvas = document.createElement("canvas");
  drawSlideToCanvas(canvas, slides, slideIndex, ratio, 1);
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/png")
  );
  if (!blob) throw new Error("Failed to generate PNG");
  triggerDownload(blob, `${username}-wrapped-slide-${slideIndex + 1}.png`);
}

export async function downloadAllSlidesZip(
  slides: WrappedSlide[],
  ratio: CardRatio,
  username: string
): Promise<void> {
  const zip = new JSZip();
  const canvas = document.createElement("canvas");
  for (let i = 0; i < slides.length; i++) {
    drawSlideToCanvas(canvas, slides, i, ratio, 1);
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/png")
    );
    if (blob) {
      zip.file(`${username}-slide-${i + 1}.png`, blob);
    }
  }
  const zipBlob = await zip.generateAsync({ type: "blob" });
  triggerDownload(zipBlob, `${username}-wrapped-images.zip`);
}

export function startWrappedSynthTrack(
  totalMs: number,
  options: { connectSpeakers?: boolean } = {}
): {
  stream: MediaStream;
  stop: () => void;
} | null {
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) return null;

  const ctx = new AudioCtx();
  const dest = ctx.createMediaStreamDestination();
  const master = ctx.createGain();
  master.gain.value = 0.28;
  master.connect(dest);
  if (options.connectSpeakers) {
    master.connect(ctx.destination);
  }

  // Smooth lo-fi / synth-pop progression: Fmaj7 -> Em7 -> Dm7 -> Cmaj7
  const chords = [
    [174.61, 220.0, 261.63, 329.63],
    [164.81, 196.0, 246.94, 293.66],
    [146.83, 174.61, 220.0, 261.63],
    [130.81, 164.81, 196.0, 246.94],
  ];
  const melody = [
    523.25, 659.25, 587.33, 440.0,
    493.88, 587.33, 523.25, 392.0,
    440.0, 523.25, 493.88, 349.23,
    392.0, 493.88, 523.25, 659.25,
  ];

  // Pre-build short noise buffer for soft hi-hat
  const hatBuffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.05), ctx.sampleRate);
  const hatData = hatBuffer.getChannelData(0);
  for (let i = 0; i < hatData.length; i++) {
    hatData[i] = (Math.random() * 2 - 1) * Math.exp(-i / (hatData.length * 0.25));
  }

  const stepSec = 0.275; // ~109 BPM 8th-note groove
  const totalSec = totalMs / 1000;

  for (let t = 0, step = 0; t < totalSec; t += stepSec, step++) {
    const startTime = ctx.currentTime + t;
    const barIndex = Math.floor(step / 8) % chords.length;
    const chord = chords[barIndex];

    // Warm pad + bass on beat 1 of each bar
    if (step % 8 === 0) {
      const bass = ctx.createOscillator();
      const bassGain = ctx.createGain();
      bass.type = "sine";
      bass.frequency.setValueAtTime(chord[0] / 2, startTime);
      bassGain.gain.setValueAtTime(0.001, startTime);
      bassGain.gain.exponentialRampToValueAtTime(0.32, startTime + 0.03);
      bassGain.gain.exponentialRampToValueAtTime(0.001, startTime + stepSec * 7.5);
      bass.connect(bassGain);
      bassGain.connect(master);
      bass.start(startTime);
      bass.stop(startTime + stepSec * 7.8);

      for (const freq of chord) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, startTime);
        gain.gain.setValueAtTime(0.001, startTime);
        gain.gain.exponentialRampToValueAtTime(0.09, startTime + 0.08);
        gain.gain.exponentialRampToValueAtTime(0.001, startTime + stepSec * 7.5);
        osc.connect(gain);
        gain.connect(master);
        osc.start(startTime);
        osc.stop(startTime + stepSec * 7.8);
      }
    }

    // Soft kick on beats 1 & 5
    if (step % 4 === 0) {
      const kick = ctx.createOscillator();
      const kickGain = ctx.createGain();
      kick.type = "sine";
      kick.frequency.setValueAtTime(115, startTime);
      kick.frequency.exponentialRampToValueAtTime(42, startTime + 0.11);
      kickGain.gain.setValueAtTime(0.38, startTime);
      kickGain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.14);
      kick.connect(kickGain);
      kickGain.connect(master);
      kick.start(startTime);
      kick.stop(startTime + 0.16);
    }

    // Crisp off-beat hi-hat
    if (step % 2 === 1) {
      const hat = ctx.createBufferSource();
      hat.buffer = hatBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = "highpass";
      filter.frequency.value = 6500;
      const hatGain = ctx.createGain();
      hatGain.gain.value = 0.12;
      hat.connect(filter);
      filter.connect(hatGain);
      hatGain.connect(master);
      hat.start(startTime);
    }

    // Bell-like lead melody on every 2nd step
    if (step % 2 === 0) {
      const note = melody[Math.floor(step / 2) % melody.length];
      const lead = ctx.createOscillator();
      const leadGain = ctx.createGain();
      lead.type = "sine";
      lead.frequency.setValueAtTime(note, startTime);
      leadGain.gain.setValueAtTime(0.001, startTime);
      leadGain.gain.exponentialRampToValueAtTime(0.16, startTime + 0.02);
      leadGain.gain.exponentialRampToValueAtTime(0.001, startTime + stepSec * 1.7);
      lead.connect(leadGain);
      leadGain.connect(master);
      lead.start(startTime);
      lead.stop(startTime + stepSec * 1.8);
    }
  }

  return {
    stream: dest.stream,
    stop: () => {
      void ctx.close();
    },
  };
}

export async function downloadWrappedVideo(
  slides: WrappedSlide[],
  ratio: CardRatio,
  username: string,
  onProgress?: (pct: number) => void,
  withMusic = true
): Promise<void> {
  if (typeof MediaRecorder === "undefined") {
    throw new Error("Video recording is not supported in this browser.");
  }

  const canvas = document.createElement("canvas");
  drawSlideToCanvas(canvas, slides, 0, ratio, 0);

  const msPerSlide = 2200;
  const totalMs = slides.length * msPerSlide;

  const videoStream = canvas.captureStream(30);
  const audio = withMusic ? startWrappedSynthTrack(totalMs) : null;
  const combinedStream = new MediaStream([
    ...videoStream.getVideoTracks(),
    ...(audio ? audio.stream.getAudioTracks() : []),
  ]);

  const mimeType = MediaRecorder.isTypeSupported("video/webm;codecs=vp9,opus")
    ? "video/webm;codecs=vp9,opus"
    : MediaRecorder.isTypeSupported("video/webm;codecs=vp9")
      ? "video/webm;codecs=vp9"
      : "video/webm";
  const recorder = new MediaRecorder(combinedStream, { mimeType });
  const chunks: Blob[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data);
  };

  const stopped = new Promise<Blob>((resolve) => {
    recorder.onstop = () => resolve(new Blob(chunks, { type: "video/webm" }));
  });

  recorder.start();

  const start = performance.now();

  await new Promise<void>((resolve) => {
    const tick = () => {
      const elapsed = performance.now() - start;
      if (elapsed >= totalMs) {
        drawSlideToCanvas(canvas, slides, slides.length - 1, ratio, 1);
        onProgress?.(100);
        resolve();
        return;
      }
      const slideIdx = Math.min(
        slides.length - 1,
        Math.floor(elapsed / msPerSlide)
      );
      const slideProgress = (elapsed % msPerSlide) / msPerSlide;
      drawSlideToCanvas(canvas, slides, slideIdx, ratio, slideProgress);
      onProgress?.(Math.round((elapsed / totalMs) * 100));
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });

  recorder.stop();
  audio?.stop();
  const videoBlob = await stopped;
  triggerDownload(videoBlob, `${username}-wrapped-video.webm`);
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
