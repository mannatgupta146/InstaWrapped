import { ABYSS_TOTAL_MS } from "./timeline";

export interface AbyssAudioOptions {
  connectSpeakers?: boolean;
  startOffsetMs?: number;
  withMusic?: boolean;
  musicVolume?: number;
  withSfx?: boolean;
  sfxVolume?: number;
}

export interface AbyssAudioHandle {
  stop: () => void;
  setMusicEnabled: (enabled: boolean) => void;
  setMusicVolume: (volume: number) => void;
  setSfxEnabled: (enabled: boolean) => void;
  setSfxVolume: (volume: number) => void;
  stream?: MediaStream;
}

// 90 BPM -> 0.6667s per quarter-note beat, 0.3333s per eighth-note step
const BEAT_SEC = 60 / 90;
const STEP_SEC = BEAT_SEC / 2;

interface DriftBar {
  guitar: number[]; // 6 eighth-note fingerpicking frequencies
  pianoChord: number[];
  melody: Array<number | null>; // 8 eighth-note melody slots
  harp: number[];
}

// Warm, uplifting G Major progression:
// Gmaj7 -> Dadd9 -> Em7 -> Cmaj9 -> Gmaj7 -> Bm7 -> Cmaj9 -> D6 -> Gmaj9
const DRIFT_BARS: DriftBar[] = [
  {
    // Bar 1: Gmaj7
    guitar: [196.0, 246.94, 293.66, 369.99, 293.66, 246.94],
    pianoChord: [196.0, 293.66, 369.99, 493.88],
    melody: [587.33, null, 659.25, null, 739.99, 659.25, 587.33, null],
    harp: [392.0, 493.88, 587.33, 739.99],
  },
  {
    // Bar 2: Dadd9
    guitar: [146.83, 220.0, 293.66, 329.63, 293.66, 220.0],
    pianoChord: [146.83, 220.0, 329.63, 369.99],
    melody: [659.25, null, 587.33, null, 493.88, null, 587.33, null],
    harp: [293.66, 440.0, 587.33, 659.25],
  },
  {
    // Bar 3: Em7
    guitar: [164.81, 246.94, 293.66, 392.0, 293.66, 246.94],
    pianoChord: [164.81, 246.94, 293.66, 392.0],
    melody: [783.99, null, 739.99, null, 659.25, 587.33, 493.88, null],
    harp: [329.63, 493.88, 587.33, 783.99],
  },
  {
    // Bar 4: Cmaj9
    guitar: [130.81, 196.0, 246.94, 293.66, 246.94, 196.0],
    pianoChord: [130.81, 196.0, 246.94, 329.63],
    melody: [587.33, null, 659.25, null, 783.99, null, 659.25, null],
    harp: [261.63, 392.0, 493.88, 659.25],
  },
  {
    // Bar 5: Gmaj7
    guitar: [196.0, 246.94, 293.66, 369.99, 293.66, 246.94],
    pianoChord: [196.0, 293.66, 369.99, 493.88],
    melody: [783.99, null, 880.0, null, 783.99, 739.99, 659.25, null],
    harp: [392.0, 493.88, 739.99, 987.77],
  },
  {
    // Bar 6: Bm7
    guitar: [123.47, 185.0, 246.94, 293.66, 246.94, 185.0],
    pianoChord: [123.47, 220.0, 293.66, 369.99],
    melody: [587.33, null, 659.25, null, 739.99, null, 587.33, null],
    harp: [246.94, 369.99, 493.88, 587.33],
  },
  {
    // Bar 7: Cmaj9
    guitar: [130.81, 196.0, 246.94, 329.63, 246.94, 196.0],
    pianoChord: [130.81, 196.0, 246.94, 329.63],
    melody: [659.25, null, 783.99, null, 880.0, 783.99, 659.25, null],
    harp: [261.63, 392.0, 587.33, 783.99],
  },
  {
    // Bar 8: D6 -> uplifting Gmaj9 resolution
    guitar: [146.83, 220.0, 293.66, 369.99, 329.63, 293.66],
    pianoChord: [196.0, 293.66, 369.99, 440.0],
    melody: [739.99, null, 783.99, null, 880.0, null, 783.99, null],
    harp: [392.0, 493.88, 587.33, 783.99],
  },
];

function createCalmWaterBuffer(ctx: AudioContext, seconds = 6): AudioBuffer {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    // Soft pink-like water smoothing (no harsh hiss or deep rumble)
    b0 = 0.997 * b0 + white * 0.025;
    b1 = 0.985 * b1 + white * 0.032;
    b2 = 0.95 * b2 + white * 0.02;
    data[i] = (b0 + b1 + b2) * 0.7;
  }
  return buf;
}

/**
 * "Ocean Drift" — Peaceful 90 BPM scuba-diving soundtrack for Abyss.
 * Features soft acoustic piano, gentle acoustic guitar, delicate harp,
 * light wooden percussion, and calm natural ocean ambience.
 */
export function startAbyssAudioTrack(
  options: AbyssAudioOptions = {}
): AbyssAudioHandle {
  const {
    connectSpeakers = false,
    startOffsetMs = 0,
    withMusic = true,
    musicVolume = 0.85,
    withSfx = true,
    sfxVolume = 0.75,
  } = options;

  const noop: AbyssAudioHandle = {
    stop: () => {},
    setMusicEnabled: () => {},
    setMusicVolume: () => {},
    setSfxEnabled: () => {},
    setSfxVolume: () => {},
  };

  if (typeof window === "undefined") return noop;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) return noop;

  const ctx = new AudioCtx();
  void ctx.resume().catch(() => {});

  const master = ctx.createGain();
  master.gain.value = 0.9;

  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -14;
  comp.ratio.value = 3.0;
  comp.connect(master);

  // Separate music bus & calmer environmental water bus (quieter than music)
  const musicBus = ctx.createGain();
  musicBus.gain.value = withMusic ? Math.max(0, Math.min(1, musicVolume)) : 0;
  musicBus.connect(comp);

  const ambienceBus = ctx.createGain();
  ambienceBus.gain.value = withSfx
    ? Math.max(0, Math.min(1, sfxVolume)) * 0.24
    : 0;
  ambienceBus.connect(comp);

  if (connectSpeakers) {
    master.connect(ctx.destination);
  }
  const dest = ctx.createMediaStreamDestination();
  master.connect(dest);

  const offsetSec = Math.max(0, startOffsetMs / 1000);
  const totalSec = ABYSS_TOTAL_MS / 1000;
  const t0 = ctx.currentTime + 0.04;

  const atSongSec = (songSec: number): number | null => {
    const rel = songSec - offsetSec;
    if (rel < -0.04 || songSec > totalSec) return null;
    return t0 + Math.max(0, rel);
  };

  // Smooth fade-in and peaceful fade-out
  master.gain.setValueAtTime(0.001, t0);
  master.gain.linearRampToValueAtTime(0.9, t0 + 0.6);
  const endT = t0 + Math.max(0.5, totalSec - offsetSec);
  master.gain.setValueAtTime(0.9, Math.max(t0, endT - 2.2));
  master.gain.linearRampToValueAtTime(0.0001, endT);

  // -------------------------------------------------------------------------
  // WARM ACOUSTIC INSTRUMENTS
  // -------------------------------------------------------------------------
  const playAcousticPiano = (time: number, freq: number, dur = 1.6, amp = 0.095) => {
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(2400, time);
    filter.frequency.exponentialRampToValueAtTime(900, time + dur);
    filter.connect(musicBus);

    [1, 2, 3].forEach((mult, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx === 0 ? "triangle" : "sine";
      osc.frequency.setValueAtTime(freq * mult, time);
      const g = ctx.createGain();
      const voiceAmp = amp * (idx === 0 ? 1 : idx === 1 ? 0.34 : 0.12);
      g.gain.setValueAtTime(0.0001, time);
      g.gain.linearRampToValueAtTime(voiceAmp, time + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, time + dur * (idx === 0 ? 1 : 0.55));
      osc.connect(g);
      g.connect(filter);
      osc.start(time);
      osc.stop(time + dur + 0.05);
    });
  };

  const playAcousticGuitar = (time: number, freq: number, dur = 1.1, amp = 0.07) => {
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(2200, time);
    filter.frequency.exponentialRampToValueAtTime(680, time + dur);
    filter.connect(musicBus);

    const osc = ctx.createOscillator();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, time);
    const over = ctx.createOscillator();
    over.type = "sine";
    over.frequency.setValueAtTime(freq * 2, time);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(amp, time + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    const og = ctx.createGain();
    og.gain.setValueAtTime(0.0001, time);
    og.gain.linearRampToValueAtTime(amp * 0.35, time + 0.006);
    og.gain.exponentialRampToValueAtTime(0.0001, time + dur * 0.45);

    osc.connect(g);
    over.connect(og);
    g.connect(filter);
    og.connect(filter);
    osc.start(time);
    over.start(time);
    osc.stop(time + dur + 0.04);
    over.stop(time + dur + 0.04);
  };

  const playHarp = (time: number, freq: number, amp = 0.05) => {
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, time);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(amp, time + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, time + 1.3);
    osc.connect(g);
    g.connect(musicBus);
    osc.start(time);
    osc.stop(time + 1.35);
  };

  const playWoodPerc = (time: number, pitch = 390, amp = 0.042) => {
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(pitch * 1.15, time);
    osc.frequency.exponentialRampToValueAtTime(pitch, time + 0.018);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(amp, time + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, time + 0.14);
    osc.connect(g);
    g.connect(musicBus);
    osc.start(time);
    osc.stop(time + 0.16);
  };

  // -------------------------------------------------------------------------
  // LAYER 1: CONTINUOUS UPLIFTING "OCEAN DRIFT" MELODY (90 BPM)
  // -------------------------------------------------------------------------
  const barDur = STEP_SEC * 8; // 8 eighth-notes per bar (~2.667s)
  for (let barIdx = 0; barIdx * barDur < totalSec; barIdx++) {
    const bar = DRIFT_BARS[barIdx % DRIFT_BARS.length];
    const barStartSec = barIdx * barDur;

    // Warm piano chord pad on beat 1 of each bar
    const bt = atSongSec(barStartSec);
    if (bt !== null) {
      bar.pianoChord.forEach((f, idx) => {
        playAcousticPiano(bt + idx * 0.035, f, 2.3, 0.052);
      });
    }

    // Gentle acoustic guitar fingerpicking & melody across the 8 steps
    for (let s = 0; s < 8; s++) {
      const stepSec = barStartSec + s * STEP_SEC;
      const st = atSongSec(stepSec);
      if (st === null) continue;

      if (s < bar.guitar.length) {
        playAcousticGuitar(st, bar.guitar[s], 1.15, 0.068);
      }

      const mel = bar.melody[s];
      if (mel) {
        playAcousticPiano(st, mel, 1.45, 0.088);
      }

      // Light wooden percussion pulse on beats 2 & 4
      if (s === 2 || s === 6) {
        playWoodPerc(st, s === 2 ? 420 : 350, 0.036);
      }

      // Delicate sunlit harp arpeggio shimmer on bar transitions & final ascent
      if (s === 0 && (barStartSec >= 31.5 || barIdx % 2 === 1)) {
        bar.harp.forEach((hf, hi) => {
          playHarp(st + hi * 0.085, hf, barStartSec >= 31.5 ? 0.055 : 0.038);
        });
      }
    }
  }

  // -------------------------------------------------------------------------
  // LAYER 2: CALM NATURAL WATER AMBIENCE (Quieter than melody, no harsh rumble)
  // -------------------------------------------------------------------------
  const waterBuf = createCalmWaterBuffer(ctx, 6);
  const waterSrc = ctx.createBufferSource();
  waterSrc.buffer = waterBuf;
  waterSrc.loop = true;

  const waterHp = ctx.createBiquadFilter();
  waterHp.type = "highpass";
  waterHp.frequency.setValueAtTime(160, t0);

  const waterLp = ctx.createBiquadFilter();
  waterLp.type = "lowpass";
  waterLp.Q.value = 0.5;
  waterLp.frequency.setValueAtTime(offsetSec < 3 ? 720 : 460, t0);

  // Subtle natural water clarity shift with depth
  const setWaterCutoff = (songSec: number, hz: number) => {
    const t = atSongSec(songSec);
    if (t) waterLp.frequency.linearRampToValueAtTime(hz, t);
  };
  setWaterCutoff(3.0, 480);
  setWaterCutoff(17.0, 420);
  setWaterCutoff(32.5, 650);

  waterSrc.connect(waterHp);
  waterHp.connect(waterLp);
  waterLp.connect(ambienceBus);
  waterSrc.start(t0);
  waterSrc.stop(endT + 0.1);

  // Very sparse, delicate single water bubbles (no synthetic loops)
  [1.4, 5.2, 10.6, 19.2, 34.4].forEach((bSec) => {
    const bt = atSongSec(bSec);
    if (bt === null) return;
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(480, bt);
    osc.frequency.exponentialRampToValueAtTime(760, bt + 0.07);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, bt);
    g.gain.linearRampToValueAtTime(0.032, bt + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, bt + 0.08);
    osc.connect(g);
    g.connect(ambienceBus);
    osc.start(bt);
    osc.stop(bt + 0.09);
  });

  let closed = false;
  let currentMusicVol = musicVolume;
  let currentMusicEnabled = withMusic;
  let currentSfxVol = sfxVolume;
  let currentSfxEnabled = withSfx;

  return {
    stop: () => {
      if (closed) return;
      closed = true;
      try {
        master.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.04);
      } catch {
        // ignore
      }
      window.setTimeout(() => {
        void ctx.close().catch(() => {});
      }, 120);
    },
    setMusicEnabled: (enabled) => {
      currentMusicEnabled = enabled;
      if (closed) return;
      const v = enabled ? Math.max(0, Math.min(1, currentMusicVol)) : 0;
      musicBus.gain.setTargetAtTime(v, ctx.currentTime, 0.06);
    },
    setMusicVolume: (vol) => {
      currentMusicVol = vol;
      if (closed) return;
      const v = currentMusicEnabled ? Math.max(0, Math.min(1, vol)) : 0;
      musicBus.gain.setTargetAtTime(v, ctx.currentTime, 0.06);
    },
    setSfxEnabled: (enabled) => {
      currentSfxEnabled = enabled;
      if (closed) return;
      const v = enabled ? Math.max(0, Math.min(1, currentSfxVol)) * 0.24 : 0;
      ambienceBus.gain.setTargetAtTime(v, ctx.currentTime, 0.05);
    },
    setSfxVolume: (vol) => {
      currentSfxVol = vol;
      if (closed) return;
      const v = currentSfxEnabled ? Math.max(0, Math.min(1, vol)) * 0.24 : 0;
      ambienceBus.gain.setTargetAtTime(v, ctx.currentTime, 0.05);
    },
    stream: dest.stream,
  };
}
