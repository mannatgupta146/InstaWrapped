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

// 80 BPM -> 0.75s per quarter-note beat
const BEAT_SEC = 0.75;

/**
 * Original 39-second "Echoes of the Deep" composition:
 * D Dorian -> Bbmaj7 -> Gm9 -> C6/9 -> Am7 -> Fmaj7 -> G6 -> Dmaj9 (sunlit resolution).
 */
interface ProgressionSection {
  startSec: number;
  endSec: number;
  celloBass: number;
  chord: number[];
  melody: number[];
}

const SECTIONS: ProgressionSection[] = [
  {
    // 0–3s: Opening — Surface descent
    startSec: 0,
    endSec: 3,
    celloBass: 73.42, // D2
    chord: [146.83, 220.0, 293.66, 329.63], // D3 A3 D4 E4
    melody: [440.0, 329.63, 293.66, 349.23],
  },
  {
    // 3–7s: Your Circle — Harp plucks & fish school
    startSec: 3,
    endSec: 7.5,
    celloBass: 73.42, // D2
    chord: [146.83, 220.0, 261.63, 349.23], // D3 A3 C4 F4
    melody: [293.66, 349.23, 440.0, 523.25, 440.0, 349.23],
  },
  {
    // 7.5–12s: Likes & Saves — Coral reef marimba & harp
    startSec: 7.5,
    endSec: 12,
    celloBass: 116.54, // Bb2
    chord: [116.54, 174.61, 220.0, 293.66], // Bb2 F3 A3 D4
    melody: [349.23, 440.0, 587.33, 523.25, 440.0, 392.0],
  },
  {
    // 12–17s: Top Creators — Deep cello & whale calls
    startSec: 12,
    endSec: 17.25,
    celloBass: 98.0, // G2
    chord: [146.83, 196.0, 233.08, 329.63], // D3 G3 Bb3 E4
    melody: [392.0, 349.23, 293.66, 261.63, 293.66, 349.23],
  },
  {
    // 17.25–22s: In the DMs — Flowing currents & dolphin clicks
    startSec: 17.25,
    endSec: 22.5,
    celloBass: 65.41, // C2
    chord: [130.81, 196.0, 246.94, 329.63], // C3 G3 B3 E4
    melody: [329.63, 392.0, 493.88, 523.25, 493.88, 392.0],
  },
  {
    // 22.5–27s: Top Searches — Echo cavern suspense
    startSec: 22.5,
    endSec: 27,
    celloBass: 110.0, // A2
    chord: [110.0, 164.81, 246.94, 261.63], // A2 E3 B3 C4
    melody: [329.63, 293.66, 246.94, 261.63, 329.63, 440.0],
  },
  {
    // 27–32s: IG Character — Emotional piano & rising strings
    startSec: 27,
    endSec: 32.25,
    celloBass: 87.31, // F2
    chord: [174.61, 220.0, 261.63, 329.63], // F3 A3 C4 E4
    melody: [440.0, 523.25, 587.33, 659.25, 587.33, 523.25],
  },
  {
    // 32.25–39s: Final Summary — Sunlit orchestral Dmaj9 resolution
    startSec: 32.25,
    endSec: 39,
    celloBass: 73.42, // D2
    chord: [146.83, 220.0, 277.18, 369.99], // D3 A3 C#4 F#4 -> warm Dmaj9
    melody: [587.33, 659.25, 739.99, 659.25, 587.33, 440.0, 587.33],
  },
];

function createOceanNoiseBuffer(ctx: AudioContext, seconds = 6): AudioBuffer {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  // Smooth brown/pink ocean noise
  let last = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.028 * white) / 1.028;
    data[i] = last * 2.8;
  }
  return buf;
}

/**
 * Exclusive "Echoes of the Deep" audio engine for Abyss:
 * 4 independent layers (orchestral music, ocean ambience, marine creatures, cavern/water SFX)
 * synchronized to the 39-second underwater exploration timeline at 80 BPM.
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
  master.gain.value = 0.92;

  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -15;
  comp.ratio.value = 3.5;
  comp.connect(master);

  // Layer 1: Original Orchestral Music Bus
  const musicBus = ctx.createGain();
  musicBus.gain.value = withMusic ? Math.max(0, Math.min(1, musicVolume)) : 0;
  musicBus.connect(comp);

  // Layer 2: Environmental Ocean Ambience Bus (follows music/audio enablement gently)
  const ambienceBus = ctx.createGain();
  ambienceBus.gain.value = withMusic
    ? Math.max(0, Math.min(1, musicVolume)) * 0.42
    : 0;
  ambienceBus.connect(comp);

  // Layer 3 & 4: Creature Vocalizations + Restrained Exploration SFX Bus
  const sfxBus = ctx.createGain();
  sfxBus.gain.value = withSfx ? Math.max(0, Math.min(1, sfxVolume)) : 0;
  sfxBus.connect(comp);

  if (connectSpeakers) {
    master.connect(ctx.destination);
  }
  const dest = ctx.createMediaStreamDestination();
  master.connect(dest);

  const offsetSec = Math.max(0, startOffsetMs / 1000);
  const totalSec = ABYSS_TOTAL_MS / 1000;
  const t0 = ctx.currentTime + 0.05;

  const atSongSec = (songSec: number): number | null => {
    const rel = songSec - offsetSec;
    if (rel < -0.05 || songSec > totalSec) return null;
    return t0 + Math.max(0, rel);
  };

  // Smooth master fade-in & natural ending fade-out
  master.gain.setValueAtTime(0.001, t0);
  master.gain.linearRampToValueAtTime(0.92, t0 + 0.7);
  const endT = t0 + Math.max(0.5, totalSec - offsetSec);
  master.gain.setValueAtTime(0.92, Math.max(t0, endT - 2.0));
  master.gain.linearRampToValueAtTime(0.0001, endT);

  // -------------------------------------------------------------------------
  // INSTRUMENT SYNTHESIS HELPERS (Organic Piano, Cello, Strings, Harp, Marimba)
  // -------------------------------------------------------------------------
  const playPiano = (time: number, freq: number, dur = 1.8, amp = 0.09) => {
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(1900, time);
    filter.frequency.exponentialRampToValueAtTime(750, time + dur);
    filter.connect(musicBus);

    [1, 2, 3].forEach((mult, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx === 0 ? "triangle" : "sine";
      osc.frequency.setValueAtTime(freq * mult, time);
      const g = ctx.createGain();
      const level = amp * (idx === 0 ? 1 : idx === 1 ? 0.32 : 0.1);
      g.gain.setValueAtTime(0.0001, time);
      g.gain.linearRampToValueAtTime(level, time + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
      osc.connect(g);
      g.connect(filter);
      osc.start(time);
      osc.stop(time + dur + 0.04);
    });
  };

  const playHarp = (time: number, freq: number, amp = 0.075) => {
    const osc1 = ctx.createOscillator();
    osc1.type = "sine";
    osc1.frequency.setValueAtTime(freq, time);
    const osc2 = ctx.createOscillator();
    osc2.type = "sine";
    osc2.frequency.setValueAtTime(freq * 2, time);

    const g1 = ctx.createGain();
    g1.gain.setValueAtTime(0.0001, time);
    g1.gain.linearRampToValueAtTime(amp, time + 0.006);
    g1.gain.exponentialRampToValueAtTime(0.0001, time + 1.15);

    const g2 = ctx.createGain();
    g2.gain.setValueAtTime(0.0001, time);
    g2.gain.linearRampToValueAtTime(amp * 0.25, time + 0.005);
    g2.gain.exponentialRampToValueAtTime(0.0001, time + 0.45);

    osc1.connect(g1);
    osc2.connect(g2);
    g1.connect(musicBus);
    g2.connect(musicBus);
    osc1.start(time);
    osc2.start(time);
    osc1.stop(time + 1.2);
    osc2.stop(time + 0.5);
  };

  const playMarimba = (time: number, freq: number, amp = 0.085) => {
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, time);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(amp, time + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, time + 0.48);

    // Woody 4x overtone transient
    const wood = ctx.createOscillator();
    wood.type = "sine";
    wood.frequency.setValueAtTime(freq * 4, time);
    const wg = ctx.createGain();
    wg.gain.setValueAtTime(0.0001, time);
    wg.gain.linearRampToValueAtTime(amp * 0.22, time + 0.003);
    wg.gain.exponentialRampToValueAtTime(0.0001, time + 0.045);

    osc.connect(g);
    wood.connect(wg);
    g.connect(musicBus);
    wg.connect(musicBus);
    osc.start(time);
    wood.start(time);
    osc.stop(time + 0.52);
    wood.stop(time + 0.06);
  };

  const playCello = (time: number, freq: number, dur: number, amp = 0.14) => {
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(520, time);
    filter.Q.value = 1.4;
    filter.connect(musicBus);

    const osc = ctx.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(freq, time);

    const lfo = ctx.createOscillator();
    lfo.frequency.value = 4.6;
    const lfoG = ctx.createGain();
    lfoG.gain.value = 1.8;
    lfo.connect(lfoG);
    lfoG.connect(osc.frequency);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(amp, time + Math.min(0.45, dur * 0.25));
    g.gain.setValueAtTime(amp, time + Math.max(0.5, dur - 0.65));
    g.gain.linearRampToValueAtTime(0.0001, time + dur);

    osc.connect(g);
    g.connect(filter);
    osc.start(time);
    lfo.start(time);
    osc.stop(time + dur + 0.05);
    lfo.stop(time + dur + 0.05);
  };

  const playStrings = (
    time: number,
    chord: number[],
    dur: number,
    amp = 0.042
  ) => {
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(1450, time);
    filter.connect(musicBus);

    chord.forEach((freq) => {
      [-4, 4].forEach((detune) => {
        const osc = ctx.createOscillator();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(freq, time);
        osc.detune.setValueAtTime(detune, time);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, time);
        g.gain.linearRampToValueAtTime(amp, time + Math.min(1.0, dur * 0.35));
        g.gain.setValueAtTime(amp, time + Math.max(1.0, dur - 1.1));
        g.gain.linearRampToValueAtTime(0.0001, time + dur);
        osc.connect(g);
        g.connect(filter);
        osc.start(time);
        osc.stop(time + dur + 0.05);
      });
    });
  };

  const playOrganicTom = (time: number, amp = 0.09) => {
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(118, time);
    osc.frequency.exponentialRampToValueAtTime(52, time + 0.14);
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(240, time);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, time);
    g.gain.linearRampToValueAtTime(amp, time + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, time + 0.24);
    osc.connect(filter);
    filter.connect(g);
    g.connect(musicBus);
    osc.start(time);
    osc.stop(time + 0.26);
  };

  // -------------------------------------------------------------------------
  // LAYER 2: ENVIRONMENTAL OCEAN AMBIENCE (Surface -> Deep -> Cavern -> Sunlit)
  // -------------------------------------------------------------------------
  const noiseBuf = createOceanNoiseBuffer(ctx, 6);
  const oceanSrc = ctx.createBufferSource();
  oceanSrc.buffer = noiseBuf;
  oceanSrc.loop = true;

  const oceanFilter = ctx.createBiquadFilter();
  oceanFilter.type = "lowpass";
  oceanFilter.Q.value = 0.7;

  // Depth-based acoustic filter automation
  const setOceanCutoff = (songSec: number, hz: number, ramp = true) => {
    const t = atSongSec(songSec);
    if (t === null) return;
    if (ramp) oceanFilter.frequency.linearRampToValueAtTime(hz, t);
    else oceanFilter.frequency.setValueAtTime(hz, t);
  };
  oceanFilter.frequency.setValueAtTime(offsetSec < 3 ? 1350 : 340, t0);
  setOceanCutoff(0.1, 1350, false);
  setOceanCutoff(3.0, 360, true);  // dive underwater
  setOceanCutoff(12.0, 260, true); // deep open water
  setOceanCutoff(22.5, 190, true); // echo cavern muffled
  setOceanCutoff(32.5, 540, true); // ascending toward sunlight
  setOceanCutoff(38.0, 960, true);

  oceanSrc.connect(oceanFilter);
  oceanFilter.connect(ambienceBus);
  oceanSrc.start(t0);
  oceanSrc.stop(endT + 0.1);

  // Occasional soft underwater bubbles
  [3.6, 8.8, 18.4, 33.8].forEach((bSec) => {
    const bt = atSongSec(bSec);
    if (bt === null) return;
    [0, 0.14, 0.26].forEach((dt, i) => {
      const osc = ctx.createOscillator();
      osc.type = "sine";
      const baseF = 420 + i * 160;
      osc.frequency.setValueAtTime(baseF, bt + dt);
      osc.frequency.exponentialRampToValueAtTime(baseF * 1.65, bt + dt + 0.08);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, bt + dt);
      g.gain.linearRampToValueAtTime(0.032, bt + dt + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, bt + dt + 0.09);
      osc.connect(g);
      g.connect(sfxBus);
      osc.start(bt + dt);
      osc.stop(bt + dt + 0.1);
    });
  });

  // -------------------------------------------------------------------------
  // LAYER 1: TIMELINE-SYNCHRONIZED ORCHESTRAL SCORE (80 BPM)
  // -------------------------------------------------------------------------
  SECTIONS.forEach((sec) => {
    const secStartT = atSongSec(sec.startSec);
    const dur = sec.endSec - sec.startSec;

    // Cello bass & Strings swell
    if (secStartT !== null) {
      playCello(
        secStartT,
        sec.celloBass,
        dur,
        sec.startSec >= 12 && sec.startSec < 17 ? 0.17 : 0.12
      );
      if (sec.startSec >= 27) {
        // Rising emotional strings in IG Character & Final Summary
        playStrings(secStartT, sec.chord, dur, sec.startSec >= 32 ? 0.055 : 0.044);
      } else if (sec.startSec >= 7 && sec.startSec < 22) {
        playStrings(secStartT, sec.chord, dur, 0.026);
      }
    }

    // Beat-by-beat melody & organic percussion
    let step = 0;
    for (let s = sec.startSec; s < sec.endSec - 0.1; s += BEAT_SEC * 0.5, step++) {
      const bt = atSongSec(s);
      if (bt === null) continue;
      const melNote = sec.melody[step % sec.melody.length];

      // 0–3s Opening: soft piano notes
      if (s < 3 && step % 2 === 0) {
        playPiano(bt, melNote, 1.9, 0.085);
      }
      // 3–7.5s Your Circle: delicate harp plucks + gentle organic tom
      else if (s >= 3 && s < 7.5) {
        playHarp(bt, melNote, 0.07);
        if (step % 2 === 0) playOrganicTom(bt, 0.065);
      }
      // 7.5–12s Likes & Saves: warm marimba melody + harp
      else if (s >= 7.5 && s < 12) {
        playMarimba(bt, melNote, 0.082);
        if (step % 4 === 0) playHarp(bt, sec.chord[0] * 2, 0.06);
        if (step % 2 === 0) playOrganicTom(bt, 0.07);
      }
      // 12–17.25s Top Creators: deep cello + sparse resonant piano
      else if (s >= 12 && s < 17.25) {
        if (step % 2 === 0) playPiano(bt, melNote, 2.1, 0.09);
        if (step % 4 === 0) playOrganicTom(bt, 0.075);
      }
      // 17.25–22.5s In the DMs: marimba + harp + soft rhythmic percussion
      else if (s >= 17.25 && s < 22.5) {
        playMarimba(bt, melNote, 0.075);
        if (step % 2 === 0) playOrganicTom(bt, 0.075);
      }
      // 22.5–27s Top Searches (Echo Cavern): percussion drops out, sparse echoing harp/piano suspense
      else if (s >= 22.5 && s < 27) {
        if (step % 3 === 0) playPiano(bt, melNote, 2.4, 0.075);
      }
      // 27–32.25s IG Character: expressive piano melody + rising strings
      else if (s >= 27 && s < 32.25) {
        if (step % 2 === 0) playPiano(bt, melNote, 2.0, 0.105);
        if (step % 2 === 1) playHarp(bt, melNote * 0.5, 0.045);
      }
      // 32.25–39s Final Summary: full emotional piano + orchestral resolution
      else if (s >= 32.25 && s < 37.5) {
        if (step % 2 === 0) playPiano(bt, melNote, 2.4, 0.1);
        playHarp(bt, sec.chord[step % sec.chord.length] * 2, 0.045);
      }
    }
  });

  // -------------------------------------------------------------------------
  // LAYER 3 & 4: SYNCHRONIZED MARINE CREATURES & CAVERN ECHOES
  // -------------------------------------------------------------------------
  // 12–17s: Distant Humpback Whale Vocalization
  [12.8, 15.1].forEach((wSec, idx) => {
    const wt = atSongSec(wSec);
    if (wt === null) return;
    const dur = idx === 0 ? 2.1 : 1.7;
    const fStart = idx === 0 ? 188 : 156;
    const fMid = idx === 0 ? 118 : 132;

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(420, wt);
    filter.connect(sfxBus);

    [1, 2].forEach((harm, hIdx) => {
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(fStart * harm, wt);
      osc.frequency.exponentialRampToValueAtTime(fMid * harm, wt + dur * 0.72);
      osc.frequency.exponentialRampToValueAtTime((fMid + 14) * harm, wt + dur);
      const g = ctx.createGain();
      const amp = hIdx === 0 ? 0.12 : 0.04;
      g.gain.setValueAtTime(0.0001, wt);
      g.gain.linearRampToValueAtTime(amp, wt + 0.4);
      g.gain.exponentialRampToValueAtTime(0.0001, wt + dur);
      osc.connect(g);
      g.connect(filter);
      osc.start(wt);
      osc.stop(wt + dur + 0.05);
    });
  });

  // 17–22s: Natural Dolphin Echolocation Clicks & Soft Whistle
  [18.1, 19.7, 21.0].forEach((dSec) => {
    const dt = atSongSec(dSec);
    if (dt === null) return;
    // Rapid natural click train
    for (let c = 0; c < 5; c++) {
      const ct = dt + c * 0.042;
      const clickOsc = ctx.createOscillator();
      clickOsc.type = "triangle";
      clickOsc.frequency.setValueAtTime(1600 + c * 180, ct);
      const cg = ctx.createGain();
      cg.gain.setValueAtTime(0.0001, ct);
      cg.gain.linearRampToValueAtTime(0.045, ct + 0.002);
      cg.gain.exponentialRampToValueAtTime(0.0001, ct + 0.016);
      clickOsc.connect(cg);
      cg.connect(sfxBus);
      clickOsc.start(ct);
      clickOsc.stop(ct + 0.02);
    }
    // Gentle curved dolphin whistle
    const wOsc = ctx.createOscillator();
    wOsc.type = "sine";
    wOsc.frequency.setValueAtTime(1850, dt + 0.16);
    wOsc.frequency.exponentialRampToValueAtTime(2650, dt + 0.34);
    wOsc.frequency.exponentialRampToValueAtTime(2150, dt + 0.52);
    const wg = ctx.createGain();
    wg.gain.setValueAtTime(0.0001, dt + 0.16);
    wg.gain.linearRampToValueAtTime(0.032, dt + 0.22);
    wg.gain.exponentialRampToValueAtTime(0.0001, dt + 0.54);
    wOsc.connect(wg);
    wg.connect(sfxBus);
    wOsc.start(dt + 0.16);
    wOsc.stop(dt + 0.56);
  });

  // 22–27s: Echo Cavern Acoustic Echoes & Restrained Sonar
  [23.0, 25.2].forEach((cSec) => {
    const ct = atSongSec(cSec);
    if (ct === null) return;
    [0, 0.32, 0.64].forEach((echoDelay, eIdx) => {
      const et = ct + echoDelay;
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(659.25, et);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, et);
      g.gain.linearRampToValueAtTime(0.055 * Math.pow(0.45, eIdx), et + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, et + 0.9);
      osc.connect(g);
      g.connect(sfxBus);
      osc.start(et);
      osc.stop(et + 0.95);
    });
  });

  let closed = false;
  let currentMusicVol = musicVolume;
  let currentMusicEnabled = withMusic;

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
      ambienceBus.gain.setTargetAtTime(v * 0.42, ctx.currentTime, 0.06);
    },
    setMusicVolume: (vol) => {
      currentMusicVol = vol;
      if (closed) return;
      const v = currentMusicEnabled ? Math.max(0, Math.min(1, vol)) : 0;
      musicBus.gain.setTargetAtTime(v, ctx.currentTime, 0.06);
      ambienceBus.gain.setTargetAtTime(v * 0.42, ctx.currentTime, 0.06);
    },
    setSfxEnabled: (enabled) => {
      if (closed) return;
      sfxBus.gain.setTargetAtTime(
        enabled ? Math.max(0, Math.min(1, sfxVolume)) : 0,
        ctx.currentTime,
        0.05
      );
    },
    setSfxVolume: (vol) => {
      if (closed) return;
      sfxBus.gain.setTargetAtTime(
        Math.max(0, Math.min(1, vol)),
        ctx.currentTime,
        0.05
      );
    },
    stream: dest.stream,
  };
}
