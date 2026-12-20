import { MERCURY_SCENES, MERCURY_TOTAL_MS } from "./timeline";

export interface MercuryAudioOptions {
  connectSpeakers?: boolean;
  startOffsetMs?: number;
  withMusic?: boolean;
  musicVolume?: number;
  withSfx?: boolean;
  sfxVolume?: number;
}

export interface MercuryAudioHandle {
  stream: MediaStream;
  setMusicEnabled: (enabled: boolean) => void;
  setMusicVolume: (vol: number) => void;
  setSfxEnabled: (enabled: boolean) => void;
  setSfxVolume: (vol: number) => void;
  stop: () => void;
}

interface SilverBar {
  bass: number;
  pad: [number, number, number, number];
  bell: [number, number, number];
}

// "Liquid Silver" (108 BPM minimal luxury electronic): Cm9 -> Abmaj7 -> EbMaj7 -> Bb6
const SILVER_BARS: readonly SilverBar[] = [
  {
    bass: 65.41, // C2
    pad: [130.81, 196.0, 233.08, 293.66], // C3 G3 Bb3 D4
    bell: [523.25, 587.33, 783.99],
  },
  {
    bass: 51.91, // Ab1
    pad: [103.83, 155.56, 196.0, 261.63], // Ab2 Eb3 G3 C4
    bell: [415.3, 523.25, 622.25],
  },
  {
    bass: 77.78, // Eb2
    pad: [155.56, 196.0, 233.08, 293.66], // Eb3 G3 Bb3 D4
    bell: [622.25, 783.99, 932.33],
  },
  {
    bass: 58.27, // Bb1
    pad: [116.54, 174.61, 220.0, 293.66], // Bb2 F3 A3 D4
    bell: [466.16, 587.33, 698.46],
  },
];

function createSmoothNoise(ctx: AudioContext, seconds = 1.5): AudioBuffer {
  const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    last = last * 0.6 + white * 0.4;
    data[i] = last;
  }
  return buffer;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

export function startMercuryAudioTrack(
  options: MercuryAudioOptions = {}
): MercuryAudioHandle | null {
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) return null;

  const ctx = new AudioCtx();
  const dest = ctx.createMediaStreamDestination();

  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.setValueAtTime(-10, ctx.currentTime);
  compressor.knee.setValueAtTime(14, ctx.currentTime);
  compressor.ratio.setValueAtTime(4, ctx.currentTime);
  compressor.attack.setValueAtTime(0.005, ctx.currentTime);
  compressor.release.setValueAtTime(0.18, ctx.currentTime);

  const master = ctx.createGain();
  master.gain.setValueAtTime(0.85, ctx.currentTime);

  const musicBus = ctx.createGain();
  const sfxBus = ctx.createGain();

  let musicEnabled = options.withMusic ?? true;
  let musicVol = clamp01(options.musicVolume ?? 0.85);
  let sfxEnabled = options.withSfx ?? true;
  let sfxVol = clamp01(options.sfxVolume ?? 0.75);

  musicBus.gain.setValueAtTime(musicEnabled ? musicVol * 0.46 : 0, ctx.currentTime);
  sfxBus.gain.setValueAtTime(sfxEnabled ? sfxVol * 0.52 : 0, ctx.currentTime);

  const musicFilter = ctx.createBiquadFilter();
  musicFilter.type = "lowpass";
  musicFilter.frequency.setValueAtTime(2100, ctx.currentTime);
  musicFilter.Q.setValueAtTime(0.7, ctx.currentTime);

  musicFilter.connect(musicBus);
  musicBus.connect(compressor);
  sfxBus.connect(compressor);
  compressor.connect(master);
  master.connect(dest);
  if (options.connectSpeakers) {
    master.connect(ctx.destination);
  }

  const totalSec = MERCURY_TOTAL_MS / 1000;
  const offsetSec = Math.max(
    0,
    Math.min(totalSec, (options.startOffsetMs ?? 0) / 1000)
  );
  const baseNow = ctx.currentTime;

  // Smooth fade-in and cinematic ending resolution
  master.gain.setValueAtTime(0.001, baseNow);
  master.gain.linearRampToValueAtTime(0.85, baseNow + 0.3);
  const remain = Math.max(0.2, totalSec - offsetSec);
  if (remain > 1.6) {
    master.gain.setValueAtTime(0.85, baseNow + remain - 1.4);
    master.gain.linearRampToValueAtTime(0.001, baseNow + remain);
  }

  const noiseBuf = createSmoothNoise(ctx, 1.5);

  // =========================================================================
  // LIQUID SILVER MUSIC SCHEDULER (108 BPM: 16th = 0.13889s, 1 bar = 2.222s)
  // =========================================================================
  const stepSec = 60 / 108 / 4;
  const barSec = stepSec * 16;
  const totalBars = Math.ceil(totalSec / barSec);

  for (let b = 0; b < totalBars; b++) {
    const barStart = b * barSec;
    const barEnd = Math.min(totalSec, (b + 1) * barSec);
    if (barEnd <= offsetSec) continue;

    const bar = SILVER_BARS[b % SILVER_BARS.length];
    const startAt = baseNow + Math.max(0, barStart - offsetSec);
    const dur = Math.max(0.2, barEnd - Math.max(barStart, offsetSec));
    const padVol = barStart < 4 ? 0.065 : barStart >= 29 && barStart < 35 ? 0.08 : 0.055;

    bar.pad.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = idx === 0 ? "sine" : "triangle";
      osc.frequency.setValueAtTime(freq, startAt);
      g.gain.setValueAtTime(0.001, startAt);
      g.gain.linearRampToValueAtTime(padVol, startAt + Math.min(0.35, dur * 0.35));
      g.gain.setValueAtTime(padVol, startAt + Math.max(0.05, dur - 0.25));
      g.gain.exponentialRampToValueAtTime(0.001, startAt + dur);
      osc.connect(g);
      g.connect(musicFilter);
      osc.start(startAt);
      osc.stop(startAt + dur + 0.04);
    });
  }

  const triggerSubKick = (when: number, vol: number) => {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(115, when);
    osc.frequency.exponentialRampToValueAtTime(42, when + 0.095);
    g.gain.setValueAtTime(0.001, when);
    g.gain.linearRampToValueAtTime(vol, when + 0.006);
    g.gain.exponentialRampToValueAtTime(0.001, when + 0.28);
    osc.connect(g);
    g.connect(musicFilter);
    osc.start(when);
    osc.stop(when + 0.3);
  };

  const triggerTick = (when: number, vol: number) => {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.setValueAtTime(7500, when);
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, when);
    g.gain.exponentialRampToValueAtTime(0.001, when + 0.03);
    src.connect(hp);
    hp.connect(g);
    g.connect(musicFilter);
    src.start(when);
    src.stop(when + 0.04);
  };

  const triggerWarmBass = (when: number, freq: number, dur: number, vol: number) => {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, when);
    g.gain.setValueAtTime(0.001, when);
    g.gain.linearRampToValueAtTime(vol, when + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, when + dur);
    osc.connect(g);
    g.connect(musicFilter);
    osc.start(when);
    osc.stop(when + dur + 0.02);
  };

  const triggerMetallicBell = (when: number, freq: number, dur: number, vol: number) => {
    // Subtle FM-like crystalline metallic texture
    const carrier = ctx.createOscillator();
    const mod = ctx.createOscillator();
    const modGain = ctx.createGain();
    const g = ctx.createGain();

    carrier.type = "sine";
    carrier.frequency.setValueAtTime(freq, when);
    mod.type = "sine";
    mod.frequency.setValueAtTime(freq * 2.41, when);
    modGain.gain.setValueAtTime(freq * 0.25, when);
    modGain.gain.exponentialRampToValueAtTime(1, when + dur * 0.4);

    g.gain.setValueAtTime(0.001, when);
    g.gain.linearRampToValueAtTime(vol, when + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, when + dur);

    mod.connect(modGain);
    modGain.connect(carrier.frequency);
    carrier.connect(g);
    g.connect(musicFilter);

    mod.start(when);
    carrier.start(when);
    mod.stop(when + dur + 0.03);
    carrier.stop(when + dur + 0.03);
  };

  for (let t = 0, step = 0; t < totalSec - 0.6; t += stepSec, step++) {
    if (t < offsetSec - 0.02) continue;
    const when = baseNow + Math.max(0, t - offsetSec);
    const bar = SILVER_BARS[Math.floor(step / 16) % SILVER_BARS.length];
    const s = step % 16;

    // 0-4s: Atmospheric opening, soft metallic shimmer only
    if (t < 4.0) {
      if (s === 0 || s === 10) {
        triggerMetallicBell(when, bar.bell[s === 0 ? 0 : 2], 0.9, 0.045);
      }
      continue;
    }

    // 35.5-38s: Clean cinematic resolution
    if (t >= 35.5) {
      if (t < 36.0 && s === 0) {
        triggerMetallicBell(when, 523.25, 1.5, 0.06);
      }
      continue;
    }

    // Deep warm kick (4s+)
    if (s === 0 || (t >= 8.0 && s === 8)) {
      triggerSubKick(when, t >= 29.0 ? 0.34 : 0.28);
    }

    // Clean minimal percussion ticks
    if (s % 4 === 2) {
      triggerTick(when, t >= 15.0 ? 0.04 : 0.025);
    }

    // Warm sub bass
    if (s === 0 || s === 6 || s === 12) {
      triggerWarmBass(when, bar.bass * (s === 12 ? 2 : 1), stepSec * 3.5, 0.24);
    }

    // Melodic build-up at IG Character (29-34s) & early Summary
    if (t >= 29.0 && (s === 0 || s === 4 || s === 10)) {
      const bIdx = s === 0 ? 0 : s === 4 ? 1 : 2;
      triggerMetallicBell(when, bar.bell[bIdx], 0.65, 0.065);
    } else if (t >= 12.0 && t < 29.0 && (s === 2 || s === 10)) {
      triggerMetallicBell(when, bar.bell[s === 2 ? 0 : 1], 0.5, 0.038);
    }
  }

  // =========================================================================
  // LIQUID & METALLIC SOUND EFFECTS
  // =========================================================================
  const playLiquidMorph = (tSec: number, startHz = 260, endHz = 680, dur = 0.42, vol = 0.065) => {
    if (tSec < offsetSec - 0.02) return;
    const when = baseNow + Math.max(0, tSec - offsetSec);
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(startHz, when);
    bp.frequency.exponentialRampToValueAtTime(endHz, when + dur);
    bp.Q.setValueAtTime(3.2, when);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, when);
    g.gain.linearRampToValueAtTime(vol, when + dur * 0.45);
    g.gain.exponentialRampToValueAtTime(0.001, when + dur);
    src.connect(bp);
    bp.connect(g);
    g.connect(sfxBus);
    src.start(when);
    src.stop(when + dur + 0.02);
  };

  const playMetalResonance = (tSec: number, freq: number, dur = 1.0, vol = 0.07) => {
    if (tSec < offsetSec - 0.02) return;
    const when = baseNow + Math.max(0, tSec - offsetSec);
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, when);
    g.gain.setValueAtTime(0.001, when);
    g.gain.linearRampToValueAtTime(vol, when + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, when + dur);
    osc.connect(g);
    g.connect(sfxBus);
    osc.start(when);
    osc.stop(when + dur + 0.03);
  };

  // Liquid-metal transformation sweeps at chapter morph boundaries
  let accMs = 0;
  for (let i = 0; i < MERCURY_SCENES.length; i++) {
    if (i > 0) {
      playLiquidMorph(accMs / 1000, 280, 840, 0.4, 0.06);
    }
    accMs += MERCURY_SCENES[i].durationMs;
  }

  // Signature metallic cues per chapter
  playMetalResonance(0.35, 392.0, 1.3, 0.07);  // Sphere formation
  playMetalResonance(8.8, 329.63, 0.55, 0.07); // Heart pulse 1
  playMetalResonance(9.8, 392.0, 0.55, 0.055); // Heart pulse 2
  playLiquidMorph(12.4, 520, 320, 0.28, 0.06); // Bookmark fold
  playMetalResonance(15.6, 587.33, 0.9, 0.065); // Crown reveal
  playLiquidMorph(20.5, 400, 1400, 0.35, 0.065); // Paper plane glide
  playMetalResonance(25.5, 698.46, 0.85, 0.06); // Magnifier formation
  playMetalResonance(29.5, 783.99, 1.1, 0.075); // Personality reveal
  playMetalResonance(34.5, 523.25, 1.4, 0.075); // Final summary

  return {
    stream: dest.stream,
    setMusicEnabled: (enabled: boolean) => {
      musicEnabled = enabled;
      musicBus.gain.setTargetAtTime(
        musicEnabled ? musicVol * 0.46 : 0,
        ctx.currentTime,
        0.03
      );
    },
    setMusicVolume: (vol: number) => {
      musicVol = clamp01(vol);
      musicBus.gain.setTargetAtTime(
        musicEnabled ? musicVol * 0.46 : 0,
        ctx.currentTime,
        0.03
      );
    },
    setSfxEnabled: (enabled: boolean) => {
      sfxEnabled = enabled;
      sfxBus.gain.setTargetAtTime(
        sfxEnabled ? sfxVol * 0.52 : 0,
        ctx.currentTime,
        0.03
      );
    },
    setSfxVolume: (vol: number) => {
      sfxVol = clamp01(vol);
      sfxBus.gain.setTargetAtTime(
        sfxEnabled ? sfxVol * 0.52 : 0,
        ctx.currentTime,
        0.03
      );
    },
    stop: () => {
      void ctx.close();
    },
  };
}
