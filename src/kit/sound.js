// One small synth for the whole app, so every game sounds like the same place:
// soft, round, a little bit music-box. No audio files to load.

import { settings } from './store.js';

let ctx = null;
let master = null;

function audio() {
  if (!settings.get().sound) return null;
  try {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.9;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

/** Unlock audio on the first touch (iOS needs a gesture). */
export function primeAudio() {
  const unlock = () => {
    audio();
    window.removeEventListener('pointerdown', unlock, true);
    window.removeEventListener('keydown', unlock, true);
  };
  window.addEventListener('pointerdown', unlock, true);
  window.addEventListener('keydown', unlock, true);
}

/**
 * One note. freq/to in Hz (to = glide target), dur in seconds.
 */
export function tone({ freq = 660, to = 0, dur = 0.12, type = 'sine', gain = 0.06, delay = 0, attack = 0.012 } = {}) {
  const ac = audio();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (to) osc.frequency.exponentialRampToValueAtTime(to, t0 + dur);
  amp.gain.setValueAtTime(0.0001, t0);
  amp.gain.exponentialRampToValueAtTime(gain, t0 + attack);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.03);
}

const semis = (base, n) => base * Math.pow(2, n / 12);

/** Notes of a major scale above a root, by step. */
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
const scaleNote = (root, step) => semis(root, SCALE[Math.max(0, Math.min(SCALE.length - 1, step))]);

export const sfx = {
  /** Any button. */
  tap: () => tone({ freq: 720, to: 560, dur: 0.06, type: 'sine', gain: 0.035 }),
  /** Selecting a piece, a cell, a tube. step raises the pitch. */
  select: (step = 0) => tone({ freq: scaleNote(520, step), dur: 0.09, type: 'triangle', gain: 0.05 }),
  /** Putting something down. */
  place: () => tone({ freq: 380, to: 300, dur: 0.09, type: 'sine', gain: 0.06 }),
  /** A bubble pop; step raises the pitch as a streak builds. */
  pop: (step = 0) => tone({ freq: scaleNote(520, step), to: 940, dur: 0.11, type: 'triangle', gain: 0.07 }),
  /** A correct answer or a completed piece. */
  good() {
    tone({ freq: 660, dur: 0.12, type: 'triangle', gain: 0.055 });
    tone({ freq: 880, dur: 0.16, type: 'triangle', gain: 0.055, delay: 0.07 });
  },
  /** A wrong answer. Soft, never harsh. */
  bad: () => tone({ freq: 220, to: 150, dur: 0.16, type: 'sine', gain: 0.06 }),
  /** Not allowed (duplicate, blocked move). */
  nope: () => tone({ freq: 320, dur: 0.07, type: 'sine', gain: 0.04 }),
  tick: () => tone({ freq: 1180, dur: 0.045, type: 'sine', gain: 0.028 }),
  whoosh: () => tone({ freq: 300, to: 900, dur: 0.18, type: 'sine', gain: 0.03 }),
  /** A run of quick rising notes: level up, streak, unlock. */
  sparkle() {
    [0, 4, 7, 12].forEach((n, i) => tone({ freq: semis(880, n), dur: 0.14, type: 'sine', gain: 0.04, delay: i * 0.055 }));
  },
  start: () => tone({ freq: 440, to: 880, dur: 0.2, type: 'triangle', gain: 0.05 }),
  /** The big finish. */
  win() {
    [523, 659, 784, 1047].forEach((f, i) => tone({ freq: f, dur: 0.24, type: 'triangle', gain: 0.055, delay: i * 0.09 }));
    tone({ freq: 1568, dur: 0.5, type: 'sine', gain: 0.03, delay: 0.4 });
  },
  /** A gentle ending when it did not go well. */
  lose() {
    tone({ freq: 440, to: 330, dur: 0.3, type: 'sine', gain: 0.05 });
    tone({ freq: 330, to: 220, dur: 0.4, type: 'sine', gain: 0.04, delay: 0.16 });
  },
  /** Low thump: an explosion, a hit. */
  thud() {
    tone({ freq: 140, to: 50, dur: 0.24, type: 'sine', gain: 0.16 });
    tone({ freq: 90, to: 40, dur: 0.3, type: 'triangle', gain: 0.08, delay: 0.02 });
  },
  /** A water plip: a miss, a pour. */
  plip: () => tone({ freq: 900, to: 320, dur: 0.12, type: 'sine', gain: 0.05 }),
  chord(freqs, { dur = 0.3, gain = 0.04, type = 'triangle', stagger = 0 } = {}) {
    freqs.forEach((f, i) => tone({ freq: f, dur, type, gain, delay: i * stagger }));
  },
  tone,
};
