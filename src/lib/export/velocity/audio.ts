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

interface RoadBar {
  bass: number;
  pad: [number, number, number, number];
  arp: [number, number, number, number];
}

// Peaceful cinematic road-trip progression: Dmaj9 -> Bm7 -> Gmaj7 -> A6
const ROAD_BARS: readonly RoadBar[] = [
  {
    bass: 73.42, // D2
    pad: [146.83, 220.0, 277.18, 329.63], // D3 A3 C#4 E4
    arp: [293.66, 369.99, 440.0, 659.25],
  },
  {
    bass: 61.74, // B1
    pad: [123.47, 185.0, 220.0, 293.66], // B2 F#3 A3 D4
    arp: [246.94, 329.63, 369.99, 587.33],
  },
  {
    bass: 98.0, // G2
    pad: [196.0, 246.94, 293.66, 369.99], // G3 B3 D4 F#4
    arp: [246.94, 293.66, 369.99, 493.88],
  },
  {
    bass: 55.0, // A1
    pad: [110.0, 164.81, 220.0, 277.18], // A2 E3 A3 C#4
    arp: [220.0, 277.18, 329.63, 440.0],
  },
];

function createWindNoise(ctx: AudioContext, seconds = 2.0): AudioBuffer {
  const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    last = last * 0.82 + white * 0.18;
    data[i] = last;
  }
  return buffer;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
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
  compressor.threshold.value = -16;
  compressor.ratio.value = 3;
  compressor.connect(dest);
  if (options.connectSpeakers) {
    compressor.connect(ctx.destination);
  }

  let musicOn = options.withMusic ?? true;
  let sfxOn = options.withSfx ?? true;
  let musicVol = clamp01(options.musicVolume ?? 0.85);
  let sfxVol = clamp01(options.sfxVolume ?? 0.75);

  const musicBus = ctx.createGain();
  musicBus.gain.value = musicOn ? musicVol * 0.44 : 0;
  musicBus.connect(compressor);

  const sfxBus = ctx.createGain();
  sfxBus.gain.value = sfxOn ? sfxVol * 0.28 : 0;
  sfxBus.connect(compressor);

  const startOffsetMs = Math.max(0, Math.min(VELOCITY_TOTAL_MS, options.startOffsetMs ?? 0));
  const startOffsetSec = startOffsetMs / 1000;
  const remainingSec = Math.max(0.5, (VELOCITY_TOTAL_MS - startOffsetMs) / 1000);
  const baseTime = ctx.currentTime;

  // Ambient road / tire wind loop with tunnel acoustic resonance (18–23s)
  const windBuffer = createWindNoise(ctx, 2.5);
  const windSource = ctx.createBufferSource();
  windSource.buffer = windBuffer;
  windSource.loop = true;

  const windFilter = ctx.createBiquadFilter();
  windFilter.type = "bandpass";
  windFilter.frequency.value = 260;
  windFilter.Q.value = 0.7;

  const windGain = ctx.createGain();
  windGain.gain.setValueAtTime(0.08, baseTime);

  windSource.connect(windFilter);
  windFilter.connect(windGain);
  windGain.connect(sfxBus);
  windSource.start(baseTime);
  windSource.stop(baseTime + remainingSec + 0.1);

  // Subtle warm engine purr
  const engineOsc = ctx.createOscillator();
  engineOsc.type = "triangle";
  const engineFilter = ctx.createBiquadFilter();
  engineFilter.type = "lowpass";
  engineFilter.frequency.value = 180;
  const engineGain = ctx.createGain();
  engineGain.gain.setValueAtTime(0.11, baseTime);

  engineOsc.connect(engineFilter);
  engineFilter.connect(engineGain);
  engineGain.connect(sfxBus);

  const scheduleAtSongSec = (songSec: number, fn: (t: number) => void) => {
    const dt = songSec - startOffsetSec;
    if (dt >= -0.05 && dt <= remainingSec) {
      fn(baseTime + Math.max(0, dt));
    }
  };

  // Ignition rev at 0.25s -> cruise -> tunnel resonance (18-23s) -> deceleration stop (33-39s)
  engineOsc.frequency.setValueAtTime(startOffsetSec < 1.5 ? 48 : 74, baseTime);
  scheduleAtSongSec(0.25, (t) => {
    engineOsc.frequency.setValueAtTime(48, t);
    engineOsc.frequency.exponentialRampToValueAtTime(102, t + 0.55);
    engineOsc.frequency.exponentialRampToValueAtTime(74, t + 1.4);
  });
  scheduleAtSongSec(18.0, (t) => {
    windFilter.frequency.linearRampToValueAtTime(420, t + 0.6);
    windFilter.Q.linearRampToValueAtTime(2.2, t + 0.6);
  });
  scheduleAtSongSec(23.0, (t) => {
    windFilter.frequency.linearRampToValueAtTime(260, t + 0.6);
    windFilter.Q.linearRampToValueAtTime(0.7, t + 0.6);
  });
  scheduleAtSongSec(33.0, (t) => {
    engineOsc.frequency.linearRampToValueAtTime(44, t + 3.5);
    engineGain.gain.linearRampToValueAtTime(0.02, t + 4.5);
    windGain.gain.linearRampToValueAtTime(0.025, t + 4.0);
  });

  engineOsc.start(baseTime);
  engineOsc.stop(baseTime + remainingSec + 0.1);

  // Uplifting instrumental pad + gentle arpeggio
  const barSec = 2.5;
  const totalSongSec = VELOCITY_TOTAL_MS / 1000;
  for (let s = 0, barIdx = 0; s < totalSongSec; s += barSec, barIdx++) {
    const dt = s - startOffsetSec;
    if (dt + barSec < 0 || dt > remainingSec) continue;
    const t = baseTime + Math.max(0, dt);
    const dur = Math.min(barSec, remainingSec - Math.max(0, dt));
    const bar = ROAD_BARS[barIdx % ROAD_BARS.length];
    const emotionalBoost = s >= 28 ? 1.32 : 1.0;

    // Warm sub bass
    const bass = ctx.createOscillator();
    const bGain = ctx.createGain();
    bass.type = "sine";
    bass.frequency.setValueAtTime(bar.bass, t);
    bGain.gain.setValueAtTime(0.001, t);
    bGain.gain.linearRampToValueAtTime(0.24 * emotionalBoost, t + 0.25);
    bGain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    bass.connect(bGain);
    bGain.connect(musicBus);
    bass.start(t);
    bass.stop(t + dur + 0.04);

    // Lush atmospheric pad voices
    bar.pad.forEach((freq) => {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, t);
      filter.type = "lowpass";
      filter.frequency.value = s >= 28 ? 1400 : 950;
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.068 * emotionalBoost, t + 0.45);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(musicBus);
      osc.start(t);
      osc.stop(t + dur + 0.05);
    });

    // Gentle road-trip pluck notes
    bar.arp.forEach((freq, nIdx) => {
      const nt = t + nIdx * (barSec / 4);
      if (nt >= baseTime + remainingSec) return;
      const pluck = ctx.createOscillator();
      const pGain = ctx.createGain();
      pluck.type = "sine";
      pluck.frequency.setValueAtTime(freq, nt);
      pGain.gain.setValueAtTime(0.001, nt);
      pGain.gain.linearRampToValueAtTime(0.075 * emotionalBoost, nt + 0.02);
      pGain.gain.exponentialRampToValueAtTime(0.001, nt + 0.72);
      pluck.connect(pGain);
      pGain.connect(musicBus);
      pluck.start(nt);
      pluck.stop(nt + 0.75);
    });
  }

  return {
    stream: dest.stream,
    setMusicEnabled: (enabled) => {
      musicOn = enabled;
      musicBus.gain.setTargetAtTime(musicOn ? musicVol * 0.44 : 0, ctx.currentTime, 0.05);
    },
    setMusicVolume: (vol) => {
      musicVol = clamp01(vol);
      if (musicOn) {
        musicBus.gain.setTargetAtTime(musicVol * 0.44, ctx.currentTime, 0.05);
      }
    },
    setSfxEnabled: (enabled) => {
      sfxOn = enabled;
      sfxBus.gain.setTargetAtTime(sfxOn ? sfxVol * 0.28 : 0, ctx.currentTime, 0.05);
    },
    setSfxVolume: (vol) => {
      sfxVol = clamp01(vol);
      if (sfxOn) {
        sfxBus.gain.setTargetAtTime(sfxVol * 0.28, ctx.currentTime, 0.05);
      }
    },
    stop: () => {
      void ctx.close();
    },
  };
}
