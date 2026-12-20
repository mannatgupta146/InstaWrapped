import { CAPTURED_SCENES, CAPTURED_TOTAL_MS } from "./timeline";

export interface CapturedAudioOptions {
  connectSpeakers?: boolean;
  startOffsetMs?: number;
  withMusic?: boolean;
  musicVolume?: number;
  withSfx?: boolean;
  sfxVolume?: number;
}

export interface CapturedAudioHandle {
  stream: MediaStream;
  setMusicEnabled: (enabled: boolean) => void;
  setMusicVolume: (vol: number) => void;
  setSfxEnabled: (enabled: boolean) => void;
  setSfxVolume: (vol: number) => void;
  stop: () => void;
}

interface ChordBar {
  bass: number;
  pad: [number, number, number, number];
  arp: [number, number, number, number];
  lead: [number, number, number, number];
}

// 116 BPM minimal electronic / chill house progression: Fmaj7 -> G6 -> Em7 -> Am9
const CHORD_BARS: readonly ChordBar[] = [
  {
    bass: 87.31, // F2
    pad: [174.61, 220.0, 261.63, 329.63], // F3 A3 C4 E4
    arp: [349.23, 440.0, 523.25, 659.25],
    lead: [659.25, 587.33, 523.25, 440.0],
  },
  {
    bass: 98.0, // G2
    pad: [196.0, 246.94, 293.66, 329.63], // G3 B3 D4 E4
    arp: [392.0, 493.88, 587.33, 659.25],
    lead: [659.25, 783.99, 659.25, 587.33],
  },
  {
    bass: 82.41, // E2
    pad: [164.81, 196.0, 246.94, 293.66], // E3 G3 B3 D4
    arp: [329.63, 392.0, 493.88, 587.33],
    lead: [587.33, 523.25, 493.88, 392.0],
  },
  {
    bass: 110.0, // A2
    pad: [220.0, 261.63, 329.63, 493.88], // A3 C4 E4 B4
    arp: [440.0, 523.25, 659.25, 783.99],
    lead: [783.99, 659.25, 587.33, 523.25],
  },
];

function createNoiseBuffer(ctx: AudioContext, seconds = 1.2): AudioBuffer {
  const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    // Gentle 1-pole smoothing for warm air/shaker texture
    last = last * 0.45 + white * 0.55;
    data[i] = last;
  }
  return buffer;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

export function startCapturedAudioTrack(
  options: CapturedAudioOptions = {}
): CapturedAudioHandle | null {
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) return null;

  const ctx = new AudioCtx();
  const dest = ctx.createMediaStreamDestination();

  // Soft limiter to prevent clipping when music and SFX overlap
  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.setValueAtTime(-10, ctx.currentTime);
  compressor.knee.setValueAtTime(14, ctx.currentTime);
  compressor.ratio.setValueAtTime(4, ctx.currentTime);
  compressor.attack.setValueAtTime(0.005, ctx.currentTime);
  compressor.release.setValueAtTime(0.15, ctx.currentTime);

  const master = ctx.createGain();
  master.gain.setValueAtTime(0.85, ctx.currentTime);

  const musicBus = ctx.createGain();
  const sfxBus = ctx.createGain();

  let musicEnabled = options.withMusic ?? true;
  let musicVol = clamp01(options.musicVolume ?? 0.85);
  let sfxEnabled = options.withSfx ?? true;
  let sfxVol = clamp01(options.sfxVolume ?? 0.75);

  musicBus.gain.setValueAtTime(musicEnabled ? musicVol * 0.44 : 0, ctx.currentTime);
  sfxBus.gain.setValueAtTime(sfxEnabled ? sfxVol * 0.55 : 0, ctx.currentTime);

  // Subtle global low-pass on music for warm modern electronic tone
  const musicFilter = ctx.createBiquadFilter();
  musicFilter.type = "lowpass";
  musicFilter.frequency.setValueAtTime(2400, ctx.currentTime);
  musicFilter.Q.setValueAtTime(0.6, ctx.currentTime);

  musicFilter.connect(musicBus);
  musicBus.connect(compressor);
  sfxBus.connect(compressor);
  compressor.connect(master);
  master.connect(dest);
  if (options.connectSpeakers) {
    master.connect(ctx.destination);
  }

  const totalSec = CAPTURED_TOTAL_MS / 1000;
  const offsetSec = Math.max(
    0,
    Math.min(totalSec, (options.startOffsetMs ?? 0) / 1000)
  );
  const baseNow = ctx.currentTime;

  // Smooth fade-in and natural ending fade-out on master
  master.gain.setValueAtTime(0.001, baseNow);
  master.gain.linearRampToValueAtTime(0.85, baseNow + 0.22);
  const endRemain = Math.max(0.2, totalSec - offsetSec);
  if (endRemain > 1.4) {
    master.gain.setValueAtTime(0.85, baseNow + endRemain - 1.2);
    master.gain.linearRampToValueAtTime(0.001, baseNow + endRemain);
  }

  // Filter automation for chapter progression (build-up at 24-26s, peak at 26-34s)
  const scheduleFilterPoint = (tSec: number, freq: number) => {
    if (tSec < offsetSec) return;
    musicFilter.frequency.linearRampToValueAtTime(
      freq,
      baseNow + (tSec - offsetSec)
    );
  };
  if (offsetSec < 2) {
    musicFilter.frequency.setValueAtTime(1150, baseNow);
  } else if (offsetSec < 6) {
    musicFilter.frequency.setValueAtTime(1600, baseNow);
  } else if (offsetSec < 24) {
    musicFilter.frequency.setValueAtTime(2400, baseNow);
  } else if (offsetSec < 26) {
    musicFilter.frequency.setValueAtTime(2000, baseNow);
  } else {
    musicFilter.frequency.setValueAtTime(3200, baseNow);
  }
  scheduleFilterPoint(2.0, 1650);
  scheduleFilterPoint(6.0, 2450);
  scheduleFilterPoint(24.0, 1500);
  scheduleFilterPoint(26.0, 3400);
  scheduleFilterPoint(35.5, 2200);
  scheduleFilterPoint(38.0, 1100);

  const noiseBuf = createNoiseBuffer(ctx, 1.2);

  // =========================================================================
  // MUSIC SCHEDULER (116 BPM: 16th note = 0.12931s, 1 bar = 2.06897s)
  // =========================================================================
  const stepSec = 60 / 116 / 4;
  const barSec = stepSec * 16;
  const totalBars = Math.ceil(totalSec / barSec);

  // 1) Warm atmospheric synth pads per bar
  for (let b = 0; b < totalBars; b++) {
    const barStart = b * barSec;
    const barEnd = Math.min(totalSec, (b + 1) * barSec);
    if (barEnd <= offsetSec) continue;

    const chord = CHORD_BARS[b % CHORD_BARS.length];
    const startAt = baseNow + Math.max(0, barStart - offsetSec);
    const dur = Math.max(0.15, barEnd - Math.max(barStart, offsetSec));
    const isPeak = barStart >= 25.5 && barStart < 35.5;
    const padVol = barStart < 2 ? 0.065 : isPeak ? 0.08 : 0.055;

    chord.pad.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = idx % 2 === 0 ? "triangle" : "sine";
      osc.frequency.setValueAtTime(freq, startAt);
      g.gain.setValueAtTime(0.001, startAt);
      g.gain.linearRampToValueAtTime(padVol, startAt + Math.min(0.28, dur * 0.35));
      g.gain.setValueAtTime(padVol, startAt + Math.max(0.05, dur - 0.2));
      g.gain.exponentialRampToValueAtTime(0.001, startAt + dur);
      osc.connect(g);
      g.connect(musicFilter);
      osc.start(startAt);
      osc.stop(startAt + dur + 0.03);
    });
  }

  // Helper voice triggers
  const triggerKick = (when: number, vol: number) => {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(135, when);
    osc.frequency.exponentialRampToValueAtTime(46, when + 0.085);
    g.gain.setValueAtTime(0.001, when);
    g.gain.linearRampToValueAtTime(vol, when + 0.006);
    g.gain.exponentialRampToValueAtTime(0.001, when + 0.24);
    osc.connect(g);
    g.connect(musicFilter);
    osc.start(when);
    osc.stop(when + 0.26);
  };

  const triggerHat = (when: number, vol: number, open = false) => {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.setValueAtTime(6800, when);
    const g = ctx.createGain();
    const dur = open ? 0.11 : 0.035;
    g.gain.setValueAtTime(vol, when);
    g.gain.exponentialRampToValueAtTime(0.001, when + dur);
    src.connect(hp);
    hp.connect(g);
    g.connect(musicFilter);
    src.start(when);
    src.stop(when + dur + 0.01);
  };

  const triggerClap = (when: number, vol: number) => {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(1750, when);
    bp.Q.setValueAtTime(1.2, when);
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, when);
    g.gain.exponentialRampToValueAtTime(0.001, when + 0.1);
    src.connect(bp);
    bp.connect(g);
    g.connect(musicFilter);
    src.start(when);
    src.stop(when + 0.12);
  };

  const triggerBass = (when: number, freq: number, dur: number, vol: number) => {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, when);
    g.gain.setValueAtTime(0.001, when);
    g.gain.linearRampToValueAtTime(vol, when + 0.012);
    g.gain.exponentialRampToValueAtTime(0.001, when + dur);
    osc.connect(g);
    g.connect(musicFilter);
    osc.start(when);
    osc.stop(when + dur + 0.02);
  };

  const triggerPluck = (
    when: number,
    freq: number,
    dur: number,
    vol: number
  ) => {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, when);
    g.gain.setValueAtTime(0.001, when);
    g.gain.linearRampToValueAtTime(vol, when + 0.008);
    g.gain.exponentialRampToValueAtTime(0.001, when + dur);
    osc.connect(g);
    g.connect(musicFilter);
    osc.start(when);
    osc.stop(when + dur + 0.02);

    const over = ctx.createOscillator();
    const og = ctx.createGain();
    over.type = "triangle";
    over.frequency.setValueAtTime(freq * 2, when);
    og.gain.setValueAtTime(0.001, when);
    og.gain.linearRampToValueAtTime(vol * 0.25, when + 0.006);
    og.gain.exponentialRampToValueAtTime(0.001, when + dur * 0.45);
    over.connect(og);
    og.connect(musicFilter);
    over.start(when);
    over.stop(when + dur * 0.5);
  };

  // 2) Step-grid groove synchronized to timeline sections
  for (let t = 0, step = 0; t < totalSec - 0.5; t += stepSec, step++) {
    if (t < offsetSec - 0.02) continue;
    const when = baseNow + Math.max(0, t - offsetSec);
    const barIdx = Math.floor(step / 16) % CHORD_BARS.length;
    const bar = CHORD_BARS[barIdx];
    const s = step % 16;

    // 0-2s: Soft atmospheric intro, gentle signature pulse only
    if (t < 2.0) {
      if (s === 0 || s === 8) {
        triggerPluck(when, bar.arp[s === 0 ? 0 : 2], 0.55, 0.06);
      }
      continue;
    }

    // 24-26s: Story transition build-up (kick drops out, rising 8th-note pulse)
    if (t >= 24.0 && t < 26.0) {
      if (s % 2 === 0) {
        const riseProgress = (t - 24.0) / 2.0;
        triggerHat(when, 0.025 + riseProgress * 0.035, false);
        triggerPluck(when, bar.arp[(s / 2) % 4], 0.2, 0.06 + riseProgress * 0.04);
      }
      continue;
    }

    // 35.5-38s: Natural resolution & decay
    if (t >= 35.5) {
      if (t < 36.2 && s % 4 === 0) {
        triggerPluck(when, CHORD_BARS[0].arp[(s / 4) % 4], 0.9, 0.075);
      }
      continue;
    }

    // Warm chill-house kick (starts at 6s, softer pulse at 2-6s)
    if (t >= 6.0 && s % 4 === 0) {
      triggerKick(when, t >= 26.0 ? 0.34 : 0.28);
    } else if (t >= 2.0 && t < 6.0 && s % 8 === 0) {
      triggerKick(when, 0.18);
    }

    // Crisp offbeat hi-hats & subtle groove shakers
    if (t >= 2.0) {
      if (s % 4 === 2) {
        triggerHat(when, t >= 6.0 ? 0.055 : 0.032, t >= 6.0 && s === 10);
      } else if (t >= 15.0 && s % 2 === 1) {
        triggerHat(when, 0.018, false);
      }
    }

    // Subtle electronic clap/rim on beats 2 & 4 (6s-24s & 26s-35.5s)
    if (t >= 6.0 && (s === 4 || s === 12)) {
      triggerClap(when, t >= 26.0 ? 0.075 : 0.052);
    }

    // Warm electronic bassline (2s+)
    if (s === 0 || s === 3 || s === 6 || s === 10 || s === 14) {
      const octaveBoost = s === 14 ? 2 : 1;
      triggerBass(when, bar.bass * octaveBoost, stepSec * 2.4, t >= 6.0 ? 0.22 : 0.16);
    }

    // Melodic accents & arpeggios
    if (t >= 11.0 && t < 24.0) {
      // Top Creators (11-15s), Messages (15-20s), Top Searches (20-24s)
      if (s === 0 || s === 3 || s === 6 || s === 8 || s === 12) {
        const note = bar.arp[s % 4];
        triggerPluck(when, note, stepSec * 2.8, t >= 15.0 ? 0.08 : 0.065);
      }
    } else if (t >= 26.0 && t < 35.5) {
      // Emotional & melodic peak (IG Character + Final Summary)
      if (s === 0 || s === 4 || s === 6 || s === 10 || s === 12) {
        const leadIdx = s === 0 ? 0 : s === 4 ? 1 : s === 6 ? 2 : 3;
        triggerPluck(when, bar.lead[leadIdx], stepSec * 3.8, 0.11);
      }
    }
  }

  // Final warm Fmaj9 resolution chord at 36.0s
  if (offsetSec < 36.2) {
    const finAt = baseNow + Math.max(0, 36.0 - offsetSec);
    [174.61, 261.63, 329.63, 392.0, 440.0].forEach((freq) => {
      triggerPluck(finAt, freq, 1.8, 0.055);
    });
  }

  // =========================================================================
  // RESTRAINED SOUND EFFECTS (Synchronized to visual interactions)
  // =========================================================================
  const playWhoosh = (tSec: number, startHz = 420, endHz = 1400, dur = 0.22, vol = 0.07) => {
    if (tSec < offsetSec - 0.02) return;
    const when = baseNow + Math.max(0, tSec - offsetSec);
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(startHz, when);
    bp.frequency.exponentialRampToValueAtTime(endHz, when + dur);
    bp.Q.setValueAtTime(1.5, when);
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

  const playPop = (tSec: number, f0: number, f1: number, dur: number, vol: number) => {
    if (tSec < offsetSec - 0.02) return;
    const when = baseNow + Math.max(0, tSec - offsetSec);
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(f0, when);
    osc.frequency.exponentialRampToValueAtTime(f1, when + dur * 0.65);
    g.gain.setValueAtTime(0.001, when);
    g.gain.linearRampToValueAtTime(vol, when + 0.008);
    g.gain.exponentialRampToValueAtTime(0.001, when + dur);
    osc.connect(g);
    g.connect(sfxBus);
    osc.start(when);
    osc.stop(when + dur + 0.02);
  };

  const playChime = (tSec: number, freqs: number[], step = 0.09, vol = 0.08) => {
    freqs.forEach((f, idx) => {
      const ft = tSec + idx * step;
      if (ft < offsetSec - 0.02) return;
      const when = baseNow + Math.max(0, ft - offsetSec);
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(f, when);
      g.gain.setValueAtTime(0.001, when);
      g.gain.linearRampToValueAtTime(vol, when + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, when + 0.85);
      osc.connect(g);
      g.connect(sfxBus);
      osc.start(when);
      osc.stop(when + 0.9);
    });
  };

  // Gentle whoosh on chapter transitions
  let accMs = 0;
  for (let i = 0; i < CAPTURED_SCENES.length; i++) {
    if (i > 0) {
      playWhoosh(accMs / 1000, 380, 1250, 0.2, 0.055);
    }
    accMs += CAPTURED_SCENES[i].durationMs;
  }

  // Opening signature chime (0.2s)
  playChime(0.2, [523.25, 659.25], 0.11, 0.065);

  // Likes & Saves: soft heart pop (6.80s) & subtle bookmark click (7.50s)
  playPop(6.8, 320, 620, 0.11, 0.14);
  playPop(6.85, 880, 1240, 0.08, 0.05);
  playPop(7.5, 920, 420, 0.04, 0.1);

  // Top Creators: restrained subtle accents for top 3 reveals
  playChime(11.75, [523.25], 0, 0.05);
  playChime(12.1, [659.25], 0, 0.045);
  playChime(12.45, [783.99], 0, 0.04);

  // Messages: light paper-plane sound (15.35s)
  playWhoosh(15.35, 650, 2300, 0.24, 0.08);

  // Top Searches: minimal soft typing sounds (20.72s–21.36s)
  [20.72, 20.88, 21.04, 21.2, 21.36].forEach((tt, idx) => {
    playWhoosh(tt, 2200 + idx * 120, 1600, 0.025, 0.045);
  });

  // Open story tap (24.75s)
  playPop(24.75, 480, 740, 0.07, 0.09);

  // IG Character: soft chime for personality reveal (26.35s)
  playChime(26.35, [659.25, 783.99, 987.77], 0.08, 0.075);

  // Final Summary: signature closing chime (31.35s)
  playChime(31.35, [698.46, 1046.5], 0.12, 0.075);

  return {
    stream: dest.stream,
    setMusicEnabled: (enabled: boolean) => {
      musicEnabled = enabled;
      musicBus.gain.setTargetAtTime(
        musicEnabled ? musicVol * 0.44 : 0,
        ctx.currentTime,
        0.03
      );
    },
    setMusicVolume: (vol: number) => {
      musicVol = clamp01(vol);
      musicBus.gain.setTargetAtTime(
        musicEnabled ? musicVol * 0.44 : 0,
        ctx.currentTime,
        0.03
      );
    },
    setSfxEnabled: (enabled: boolean) => {
      sfxEnabled = enabled;
      sfxBus.gain.setTargetAtTime(
        sfxEnabled ? sfxVol * 0.55 : 0,
        ctx.currentTime,
        0.03
      );
    },
    setSfxVolume: (vol: number) => {
      sfxVol = clamp01(vol);
      sfxBus.gain.setTargetAtTime(
        sfxEnabled ? sfxVol * 0.55 : 0,
        ctx.currentTime,
        0.03
      );
    },
    stop: () => {
      void ctx.close();
    },
  };
}
