import { VELOCITY_TOTAL_MS } from "./timeline";

export interface VelocityAudioOptions {
  connectSpeakers?: boolean;
  startOffsetMs?: number;
  withMusic?: boolean;
  musicVolume?: number;
  withSfx?: boolean;
  sfxVolume?: number;
}

export interface VelocityAudioHandle {
  stream: MediaStream;
  setMusicEnabled: (enabled: boolean) => void;
  setMusicVolume: (vol: number) => void;
  setSfxEnabled: (enabled: boolean) => void;
  setSfxVolume: (vol: number) => void;
  stop: () => void;
}

export function preloadVelocityAudio(): Promise<void> {
  return Promise.resolve();
}

// Match renderer.ts deterministic car position & tunnel coordinates
const TUNNEL_START = 330;
const TUNNEL_END = 422;

function getCarZAtTime(tSec: number): number {
  const startZ = 6.0;
  const cruiseSpeed = 18.8;
  if (tSec <= 3.0) {
    const u = tSec / 3.0;
    return startZ + cruiseSpeed * 3.0 * (u * u * (1.5 - 0.5 * u)) * 0.55;
  }
  const zAt3 = startZ + cruiseSpeed * 3.0 * 0.55;
  if (tSec <= 33.0) {
    return zAt3 + (tSec - 3.0) * cruiseSpeed;
  }
  const zAt33 = zAt3 + 30.0 * cruiseSpeed;
  const u = Math.min(1, (tSec - 33.0) / 6.0);
  const decel = u - (u * u * u) / 3;
  return zAt33 + cruiseSpeed * 6.0 * decel * 0.55;
}

function getCarSpeedNorm(tSec: number): number {
  const dt = 0.05;
  const v = (getCarZAtTime(tSec + dt) - getCarZAtTime(tSec)) / dt;
  return Math.max(0, Math.min(1.15, v / 18.8));
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function createNoiseBuffer(ctx: AudioContext, seconds: number, pink = false): AudioBuffer {
  const len = Math.max(1, Math.floor(ctx.sampleRate * seconds));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  let last = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    if (pink) {
      b0 = 0.99765 * b0 + white * 0.099046;
      b1 = 0.963 * b1 + white * 0.2965164;
      b2 = 0.57 * b2 + white * 1.0526913;
      data[i] = (b0 + b1 + b2 + white * 0.1848) * 0.18;
    } else {
      last = last * 0.85 + white * 0.15;
      data[i] = last;
    }
  }
  return buf;
}

function createTunnelImpulseResponse(ctx: AudioContext): AudioBuffer {
  const duration = 1.05;
  const len = Math.floor(ctx.sampleRate * duration);
  const ir = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const data = ir.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < len; i++) {
      const t = i / ctx.sampleRate;
      const decay = Math.exp(-t * 4.2);
      const early = i < ctx.sampleRate * 0.04 ? (Math.random() * 2 - 1) * 0.55 : 0;
      const white = Math.random() * 2 - 1;
      lp = lp * 0.72 + white * 0.28;
      data[i] = (lp * decay + early) * 0.45;
    }
  }
  return ir;
}

// Beyond the Horizon: 100 BPM (beat = 0.6s, bar = 2.4s)
// Warm Dmaj9 -> A/C# -> Bm7 -> Gmaj7 progression
interface HorizonBar {
  bass: number;
  chords: [number, number, number, number];
  guitar: Array<{ beat: number; freq: number; dur: number }>;
}

const HORIZON_BARS: readonly HorizonBar[] = [
  {
    // Dmaj9
    bass: 73.42, // D2
    chords: [146.83, 220.0, 277.18, 329.63],
    guitar: [
      { beat: 0.0, freq: 293.66, dur: 1.1 },
      { beat: 1.0, freq: 369.99, dur: 0.85 },
      { beat: 2.0, freq: 440.0, dur: 1.1 },
      { beat: 3.0, freq: 587.33, dur: 0.9 },
    ],
  },
  {
    // A/C#
    bass: 69.3, // C#2
    chords: [138.59, 220.0, 277.18, 329.63],
    guitar: [
      { beat: 0.0, freq: 329.63, dur: 1.0 },
      { beat: 1.5, freq: 440.0, dur: 0.85 },
      { beat: 2.5, freq: 554.37, dur: 1.1 },
    ],
  },
  {
    // Bm7
    bass: 61.74, // B1
    chords: [123.47, 185.0, 220.0, 293.66],
    guitar: [
      { beat: 0.0, freq: 246.94, dur: 1.1 },
      { beat: 1.0, freq: 369.99, dur: 0.9 },
      { beat: 2.0, freq: 440.0, dur: 1.0 },
      { beat: 3.0, freq: 493.88, dur: 0.9 },
    ],
  },
  {
    // Gmaj7
    bass: 98.0, // G2
    chords: [196.0, 246.94, 293.66, 369.99],
    guitar: [
      { beat: 0.0, freq: 392.0, dur: 1.2 },
      { beat: 1.5, freq: 369.99, dur: 0.95 },
      { beat: 2.5, freq: 293.66, dur: 1.2 },
    ],
  },
];

function scheduleCleanGuitarNote(
  ctx: AudioContext,
  dest: AudioNode,
  freq: number,
  when: number,
  dur: number,
  gainAmount: number
): void {
  const osc1 = ctx.createOscillator();
  const osc2 = ctx.createOscillator();
  osc1.type = "triangle";
  osc2.type = "sine";
  osc1.frequency.setValueAtTime(freq, when);
  osc2.frequency.setValueAtTime(freq * 2, when);

  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(2400, when);
  filter.frequency.exponentialRampToValueAtTime(750, when + dur);

  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, when);
  g.gain.linearRampToValueAtTime(gainAmount, when + 0.018);
  g.gain.exponentialRampToValueAtTime(gainAmount * 0.35, when + 0.25);
  g.gain.exponentialRampToValueAtTime(0.0001, when + dur);

  const o2Gain = ctx.createGain();
  o2Gain.gain.value = 0.22;

  osc1.connect(filter);
  osc2.connect(o2Gain);
  o2Gain.connect(filter);
  filter.connect(g);
  g.connect(dest);

  osc1.start(when);
  osc2.start(when);
  osc1.stop(when + dur + 0.03);
  osc2.stop(when + dur + 0.03);
}

function scheduleSoftKick(ctx: AudioContext, dest: AudioNode, when: number, level: number): void {
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(105, when);
  osc.frequency.exponentialRampToValueAtTime(46, when + 0.14);
  g.gain.setValueAtTime(0.001, when);
  g.gain.linearRampToValueAtTime(level, when + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, when + 0.24);
  osc.connect(g);
  g.connect(dest);
  osc.start(when);
  osc.stop(when + 0.26);
}

function scheduleBrushHat(
  ctx: AudioContext,
  dest: AudioNode,
  noiseBuf: AudioBuffer,
  when: number,
  level: number
): void {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  const hp = ctx.createBiquadFilter();
  hp.type = "highpass";
  hp.frequency.value = 4800;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, when);
  g.gain.linearRampToValueAtTime(level, when + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0001, when + 0.065);
  src.connect(hp);
  hp.connect(g);
  g.connect(dest);
  src.start(when);
  src.stop(when + 0.08);
}

export function startVelocityAudioTrack(
  options: VelocityAudioOptions = {}
): VelocityAudioHandle | null {
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) return null;

  const ctx = new AudioCtx();
  const dest = ctx.createMediaStreamDestination();

  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.value = -14;
  compressor.knee.value = 12;
  compressor.ratio.value = 3.5;
  compressor.attack.value = 0.008;
  compressor.release.value = 0.18;
  compressor.connect(dest);
  if (options.connectSpeakers) {
    compressor.connect(ctx.destination);
  }

  let musicOn = options.withMusic ?? true;
  let sfxOn = options.withSfx ?? true;
  let musicVol = clamp01(options.musicVolume ?? 0.85);
  let sfxVol = clamp01(options.sfxVolume ?? 0.75);

  const musicBus = ctx.createGain();
  musicBus.gain.value = musicOn ? musicVol * 0.56 : 0;
  musicBus.connect(compressor);

  const sfxBus = ctx.createGain();
  sfxBus.gain.value = sfxOn ? sfxVol * 0.34 : 0;
  sfxBus.connect(compressor);

  const startOffsetMs = Math.max(0, Math.min(VELOCITY_TOTAL_MS, options.startOffsetMs ?? 0));
  const startOffsetSec = startOffsetMs / 1000;
  const totalSec = VELOCITY_TOTAL_MS / 1000;
  const remainingSec = Math.max(0.25, totalSec - startOffsetSec);
  const baseTime = ctx.currentTime;

  // ── 1. Environmental Ambience (Tyres, Wind, Tunnel Convolver, Spatial Pan) ──
  const roadPanner = ctx.createStereoPanner();
  const roadDry = ctx.createGain();
  const tunnelSend = ctx.createGain();
  const tunnelConvolver = ctx.createConvolver();
  tunnelConvolver.buffer = createTunnelImpulseResponse(ctx);
  const tunnelWet = ctx.createGain();
  tunnelWet.gain.value = 0.55;

  roadPanner.connect(roadDry);
  roadDry.connect(sfxBus);
  roadPanner.connect(tunnelSend);
  tunnelSend.connect(tunnelConvolver);
  tunnelConvolver.connect(tunnelWet);
  tunnelWet.connect(sfxBus);

  // Subtle tyre / asphalt contact noise
  const tyreBuf = createNoiseBuffer(ctx, 2.5, true);
  const tyreSrc = ctx.createBufferSource();
  tyreSrc.buffer = tyreBuf;
  tyreSrc.loop = true;
  const tyreFilter = ctx.createBiquadFilter();
  tyreFilter.type = "lowpass";
  tyreFilter.frequency.value = 320;
  const tyreGain = ctx.createGain();
  tyreSrc.connect(tyreFilter);
  tyreFilter.connect(tyreGain);
  tyreGain.connect(roadPanner);
  tyreSrc.start(baseTime);
  tyreSrc.stop(baseTime + remainingSec + 0.05);

  // Open-air wind noise
  const windBuf = createNoiseBuffer(ctx, 2.5, false);
  const windSrc = ctx.createBufferSource();
  windSrc.buffer = windBuf;
  windSrc.loop = true;
  const windFilter = ctx.createBiquadFilter();
  windFilter.type = "bandpass";
  windFilter.frequency.value = 360;
  windFilter.Q.value = 0.7;
  const windGain = ctx.createGain();
  windSrc.connect(windFilter);
  windFilter.connect(windGain);
  windGain.connect(sfxBus);
  windSrc.start(baseTime);
  windSrc.stop(baseTime + remainingSec + 0.05);

  const stepSec = 0.15;
  for (let s = startOffsetSec; s <= totalSec + 0.01; s += stepSec) {
    const t = baseTime + (s - startOffsetSec);
    const speed = getCarSpeedNorm(s);
    const carZ = getCarZAtTime(s);

    const inTunnel =
      smoothstep(TUNNEL_START - 18, TUNNEL_START + 6, carZ) *
      (1 - smoothstep(TUNNEL_END - 6, TUNNEL_END + 18, carZ));

    const finalPull = smoothstep(33.0, 39.0, s);
    const sideShift = -1.6 + Math.sin(s * 0.16) * 2.8 - finalPull * 2.4;
    const pan = Math.max(-0.24, Math.min(0.24, -sideShift * 0.05));
    roadPanner.pan.setValueAtTime(pan, t);

    tunnelSend.gain.setValueAtTime(0.05 + inTunnel * 0.65, t);
    roadDry.gain.setValueAtTime(0.95 - inTunnel * 0.2, t);

    const tyreLvl = (0.03 + speed * 0.16) * (1 - finalPull * 0.7);
    tyreGain.gain.setValueAtTime(Math.max(0.004, tyreLvl), t);
    tyreFilter.frequency.setValueAtTime(220 + speed * 240 + inTunnel * 130, t);

    const windLvl = (0.02 + speed * 0.12) * (1 - inTunnel * 0.55) * (1 - finalPull * 0.72);
    windGain.gain.setValueAtTime(Math.max(0.004, windLvl), t);
    windFilter.frequency.setValueAtTime(inTunnel > 0.3 ? 240 : 360 + speed * 220, t);
  }

  // ── 2. "Beyond the Horizon" Instrumental Soundtrack (100 BPM) ──
  const beatSec = 0.6;
  const barSec = beatSec * 4;
  const hatNoise = createNoiseBuffer(ctx, 0.1, false);

  for (let s = 0, barIdx = 0; s < totalSec; s += barSec, barIdx++) {
    const dt = s - startOffsetSec;
    if (dt + barSec < 0 || dt > remainingSec) continue;
    const barStart = baseTime + Math.max(0, dt);
    const barOffset = Math.max(0, -dt);
    const barDur = Math.min(barSec - barOffset, remainingSec - Math.max(0, dt));
    if (barDur <= 0.05) continue;

    const bar = HORIZON_BARS[barIdx % HORIZON_BARS.length];
    const isIntro = s < 3.6;
    const hasDrums = s >= 7.2 && s < 33.6;
    const isBrightLift = s >= 23.0 && s < 33.6;
    const isOutro = s >= 33.6;

    // Warm melodic bass
    const bass = ctx.createOscillator();
    const bFilter = ctx.createBiquadFilter();
    const bGain = ctx.createGain();
    bass.type = "triangle";
    bass.frequency.setValueAtTime(bar.bass, barStart);
    bFilter.type = "lowpass";
    bFilter.frequency.value = 240;
    const bassAmp = isIntro ? 0.14 : isOutro ? 0.16 : 0.28;
    bGain.gain.setValueAtTime(0.0001, barStart);
    bGain.gain.linearRampToValueAtTime(bassAmp, barStart + 0.18);
    bGain.gain.exponentialRampToValueAtTime(0.0001, barStart + barDur);
    bass.connect(bFilter);
    bFilter.connect(bGain);
    bGain.connect(musicBus);
    bass.start(barStart);
    bass.stop(barStart + barDur + 0.03);

    // Subtle electric-piano / Rhodes chord pad
    bar.chords.forEach((freq) => {
      const osc = ctx.createOscillator();
      const lp = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, barStart);
      lp.type = "lowpass";
      lp.frequency.value = isBrightLift ? 1700 : 1200;
      const chordAmp = isIntro ? 0.045 : isBrightLift ? 0.075 : 0.06;
      g.gain.setValueAtTime(0.0001, barStart);
      g.gain.linearRampToValueAtTime(chordAmp, barStart + 0.25);
      g.gain.exponentialRampToValueAtTime(0.0001, barStart + barDur);
      osc.connect(lp);
      lp.connect(g);
      g.connect(musicBus);
      osc.start(barStart);
      osc.stop(barStart + barDur + 0.04);
    });

    // Clean electric guitar melody (enters gently at 4s)
    if (!isIntro) {
      bar.guitar.forEach((note) => {
        const noteSongTime = s + note.beat * beatSec;
        if (noteSongTime < startOffsetSec - 0.02 || noteSongTime >= totalSec - 0.15) return;
        const when = baseTime + Math.max(0, noteSongTime - startOffsetSec);
        const dur = Math.min(note.dur, totalSec - noteSongTime);
        if (dur <= 0.08) return;
        const gAmp = isOutro ? 0.095 : isBrightLift ? 0.135 : 0.11;
        scheduleCleanGuitarNote(ctx, musicBus, note.freq, when, dur, gAmp);
      });
    }

    // Soft acoustic percussion (kick on 1 & 3, gentle brush hats on 8ths)
    if (hasDrums) {
      for (let b = 0; b < 4; b++) {
        const bt = s + b * beatSec;
        if (bt >= startOffsetSec && bt < totalSec - 0.2) {
          const when = baseTime + (bt - startOffsetSec);
          if (b === 0 || b === 2) {
            scheduleSoftKick(ctx, musicBus, when, isBrightLift ? 0.26 : 0.2);
          }
          scheduleBrushHat(ctx, musicBus, hatNoise, when, 0.045);
          if (bt + beatSec * 0.5 < totalSec - 0.2) {
            scheduleBrushHat(ctx, musicBus, hatNoise, when + beatSec * 0.5, 0.03);
          }
        }
      }
    }
  }

  return {
    stream: dest.stream,
    setMusicEnabled: (enabled) => {
      musicOn = enabled;
      musicBus.gain.setTargetAtTime(musicOn ? musicVol * 0.56 : 0, ctx.currentTime, 0.05);
    },
    setMusicVolume: (vol) => {
      musicVol = clamp01(vol);
      if (musicOn) {
        musicBus.gain.setTargetAtTime(musicVol * 0.56, ctx.currentTime, 0.05);
      }
    },
    setSfxEnabled: (enabled) => {
      sfxOn = enabled;
      sfxBus.gain.setTargetAtTime(sfxOn ? sfxVol * 0.34 : 0, ctx.currentTime, 0.05);
    },
    setSfxVolume: (vol) => {
      sfxVol = clamp01(vol);
      if (sfxOn) {
        sfxBus.gain.setTargetAtTime(sfxVol * 0.34, ctx.currentTime, 0.05);
      }
    },
    stop: () => {
      void ctx.close();
    },
  };
}
