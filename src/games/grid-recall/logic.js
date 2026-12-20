// Grid Recall rules: the pattern generator, the difficulty staircase and the
// scoring. No DOM in here.

import { hashSeed, mulberry32 } from '../../kit/rng.js';

/** [rows, cols, tiles to remember] for each level. Past the end, only the load grows. */
export const LEVELS = [
  [3, 3, 3],
  [3, 3, 4],
  [4, 4, 4],
  [4, 4, 5],
  [5, 5, 5],
  [5, 5, 6],
  [5, 5, 7],
  [6, 6, 7],
  [6, 6, 8],
  [6, 6, 9],
  [7, 7, 9],
  [7, 7, 10],
  [7, 7, 11],
  [7, 7, 12],
];

const MAX_LOAD = 18;
export const MAX_LEVEL = LEVELS.length + (MAX_LOAD - LEVELS[LEVELS.length - 1][2]);

export function levelConfig(level) {
  const lvl = Math.max(1, Math.round(level));
  let [rows, cols, load] = LEVELS[Math.min(lvl, LEVELS.length) - 1];
  if (lvl > LEVELS.length) load = Math.min(MAX_LOAD, load + (lvl - LEVELS.length));
  // Longer patterns get more time; higher levels get a little less per tile.
  const pace = Math.max(0.7, 1 - 0.022 * (lvl - 1));
  const raw = (640 + 270 * load) * pace;
  const durationMs = Math.min(3200, Math.max(900, Math.round(raw / 10) * 10));
  return { level: lvl, rows, cols, load, durationMs, spreadBias: Math.min(1, (lvl - 1) / 12) };
}

/**
 * Moves the level up after clean recalls and down after a run of misses,
 * so the game settles at the edge of what the player can hold.
 */
export class Staircase {
  constructor(startLevel = 1) {
    this.level = Math.max(1, startLevel);
    this.credit = 0;
  }

  get config() {
    return levelConfig(this.level);
  }

  /** @returns {{ level: number, changed: -1|0|1 }} */
  record({ perfect, correctCount, load }) {
    if (perfect) this.credit = Math.max(this.credit, 0) + 1;
    else if (load - correctCount === 1 && load >= 5) this.credit += 0.15;
    else this.credit = Math.min(this.credit, 0) - 0.9;

    const promoteAt = this.level <= 2 ? 1 : 2;
    let changed = 0;
    if (perfect && this.credit >= promoteAt && this.level < MAX_LEVEL) {
      this.level += 1;
      this.credit = 0;
      changed = 1;
    } else if (this.credit <= -1.6 && this.level > 1) {
      this.level -= 1;
      this.credit = 0;
      changed = -1;
    } else if (this.credit >= promoteAt + 1 || this.credit <= -1.6) {
      this.credit = 0;
    }
    return { level: this.level, changed };
  }
}

export function scoreRound({ level, load, correctCount, perfect, streakAfter }) {
  const base = load * 12 * (1 + 0.12 * (level - 1));
  if (perfect) {
    const streakBonus = Math.min(Math.max(streakAfter - 1, 0), 8) * 15;
    return Math.max(0, Math.round(base * 1.25 + streakBonus));
  }
  const ratio = load ? correctCount / load : 0;
  return Math.max(0, Math.round(base * ratio * ratio * 0.5));
}

// ── pattern generation ──────────────────────────────────────────────

function sample(total, count, random) {
  const pool = Array.from({ length: total }, (_, i) => i);
  const n = Math.min(count, total);
  for (let i = 0; i < n; i++) {
    const j = i + Math.floor(random() * (total - i));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, n);
}

/** Mean distance between tiles, 0 (clumped) to 1 (corner to corner). */
function spreadOf(cells, rows, cols) {
  if (cells.length < 2) return 0.5;
  let sum = 0;
  let pairs = 0;
  for (let i = 0; i < cells.length; i++) {
    for (let j = i + 1; j < cells.length; j++) {
      sum += Math.hypot((cells[i] % cols) - (cells[j] % cols), ((cells[i] / cols) | 0) - ((cells[j] / cols) | 0));
      pairs++;
    }
  }
  return sum / pairs / (Math.hypot(cols - 1, rows - 1) || 1);
}

/** How mirror-symmetric the pattern is; symmetric patterns are too easy. */
function symmetryOf(cells, rows, cols) {
  const set = new Set(cells);
  let across = 0;
  let down = 0;
  for (const c of cells) {
    const x = c % cols;
    const y = (c / cols) | 0;
    if (set.has(y * cols + (cols - 1 - x))) across++;
    if (set.has((rows - 1 - y) * cols + x)) down++;
  }
  return Math.max(across, down) / cells.length;
}

/** 1 when every tile sits on one straight line (row, column or diagonal). */
function isLine(cells, cols) {
  if (cells.length < 3) return 0;
  const xs = cells.map((c) => c % cols);
  const ys = cells.map((c) => (c / cols) | 0);
  if (ys.every((y) => y === ys[0]) || xs.every((x) => x === xs[0])) return 1;
  const sorted = cells.slice().sort((a, b) => a - b);
  let diagDown = true;
  let diagUp = true;
  for (let i = 1; i < sorted.length; i++) {
    const dx = (sorted[i] % cols) - (sorted[i - 1] % cols);
    const dy = ((sorted[i] / cols) | 0) - ((sorted[i - 1] / cols) | 0);
    if (!(dx === 1 && dy === 1)) diagDown = false;
    if (!(dx === -1 && dy === 1)) diagUp = false;
  }
  return diagDown || diagUp ? 1 : 0;
}

function overlapWithRecent(cells, key, recent) {
  const set = new Set(cells);
  let worst = 0;
  for (const past of recent) {
    if (past.key !== key) continue;
    let shared = 0;
    for (const c of past.cells) if (set.has(c)) shared++;
    const union = set.size + past.cells.length - shared;
    worst = Math.max(worst, union ? shared / union : 0);
  }
  return worst;
}

/** Picks the most interesting of 18 random patterns: not a line, not a mirror, not a repeat. */
export class PatternGenerator {
  constructor() {
    this.recent = [];
  }

  generate({ rows, cols, load, seed, spreadBias = 0 }) {
    const random = mulberry32(typeof seed === 'number' ? seed : hashSeed(seed));
    const key = `${rows}x${cols}:${load}`;
    const lo = 0.28 + spreadBias * 0.1;
    const hi = 0.82 + spreadBias * 0.06;
    const target = Math.min(0.95, lo + random() * (hi - lo));

    let best = null;
    for (let i = 0; i < 18; i++) {
      const cells = sample(rows * cols, load, random);
      const score =
        -Math.abs(spreadOf(cells, rows, cols) - target) * 2.4 -
        symmetryOf(cells, rows, cols) * 0.9 -
        isLine(cells, cols) * 1.4 -
        overlapWithRecent(cells, key, this.recent) * 2 +
        random() * 0.06;
      if (!best || score > best.score) best = { cells, score };
    }

    const cells = best.cells.slice().sort((a, b) => a - b);
    this.recent.push({ key, cells });
    if (this.recent.length > 14) this.recent.shift();
    return cells;
  }
}

export const SESSION = { targetRounds: 20, minRounds: 14, softLimitMs: 215000 };

export const TIMING = { readyFirst: 900, ready: 460, feedbackPerfect: 700, feedbackMiss: 1400, transition: 220, resume: 800 };
