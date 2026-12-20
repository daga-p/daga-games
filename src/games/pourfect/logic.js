// Pourfect rules, hint solver and scoring. No DOM in here.
// A state is an array of tubes; each tube lists colour ids bottom to top.

export const clone = (state) => state.map((tube) => tube.slice());

/** The run of one colour sitting on top of a tube. */
export function topRun(tube) {
  if (!tube.length) return null;
  const color = tube[tube.length - 1];
  let count = 1;
  while (count < tube.length && tube[tube.length - 1 - count] === color) count++;
  return { color, count };
}

export const isComplete = (tube, capacity) => tube.length === capacity && tube.every((c) => c === tube[0]);

export function isSolved(state, capacity) {
  return state.every((tube) => tube.length === 0 || isComplete(tube, capacity));
}

/** How many units a pour would move; 0 when it is not allowed. */
export function pourUnits(state, from, to, capacity) {
  if (from === to) return 0;
  const src = state[from];
  const dst = state[to];
  if (!src.length || dst.length >= capacity) return 0;
  const run = topRun(src);
  if (dst.length > 0 && dst[dst.length - 1] !== run.color) return 0;
  return Math.min(run.count, capacity - dst.length);
}

export function pour(state, from, to, capacity) {
  const units = pourUnits(state, from, to, capacity);
  if (!units) return null;
  const next = clone(state);
  const color = next[from][next[from].length - 1];
  for (let i = 0; i < units; i++) next[to].push(next[from].pop());
  return { state: next, color, units };
}

const keyOf = (state) =>
  state
    .map((tube) => tube.join(','))
    .sort()
    .join('|');

/** Extra colour runs beyond one per colour: 0 once everything is sorted. */
function disorder(state) {
  const runs = new Map();
  for (const tube of state) {
    for (let i = 0; i < tube.length; i++) {
      if (i === 0 || tube[i] !== tube[i - 1]) runs.set(tube[i], (runs.get(tube[i]) || 0) + 1);
    }
  }
  let total = 0;
  for (const n of runs.values()) total += n - 1;
  return total;
}

/** Pours worth considering: skips finished tubes and pointless shuffles into empties. */
export function usefulMoves(state, capacity) {
  const moves = [];
  const firstEmpty = state.findIndex((tube) => tube.length === 0);
  for (let from = 0; from < state.length; from++) {
    const src = state[from];
    if (!src.length || isComplete(src, capacity)) continue;
    const run = topRun(src);
    const wholeTube = run.count === src.length;
    for (let to = 0; to < state.length; to++) {
      if (from === to) continue;
      const dst = state[to];
      if (dst.length >= capacity) continue;
      if (dst.length === 0) {
        if (wholeTube || to !== firstEmpty) continue;
      } else if (dst[dst.length - 1] !== run.color) continue;
      moves.push({ from, to, units: Math.min(run.count, capacity - dst.length), color: run.color });
    }
  }
  return moves;
}

/** Beam search for a way to finish from here. Returns a list of pours, or null. */
export function solve(state, capacity, beam = 400, maxDepth = 220, random = Math.random) {
  if (isSolved(state, capacity)) return [];
  const seen = new Set([keyOf(state)]);
  let frontier = [{ s: state, path: [] }];
  for (let depth = 0; depth < maxDepth; depth++) {
    const next = [];
    for (const node of frontier) {
      for (const move of usefulMoves(node.s, capacity)) {
        const res = pour(node.s, move.from, move.to, capacity);
        const key = keyOf(res.state);
        if (seen.has(key)) continue;
        seen.add(key);
        const path = node.path.concat([{ from: move.from, to: move.to, units: res.units, color: res.color }]);
        if (isSolved(res.state, capacity)) return path;
        const dst = node.s[move.to];
        next.push({
          s: res.state,
          path,
          h: disorder(res.state),
          // prefer pours that finish a tube, then onto a colour, then into an empty
          t: dst.length === 0 ? 2 : dst.length + move.units === capacity ? 0 : 1,
          r: random(),
        });
      }
    }
    if (!next.length) return null;
    next.sort((a, b) => a.h - b.h || a.t - b.t || a.r - b.r);
    frontier = next.slice(0, beam);
  }
  return null;
}

// ── scoring ─────────────────────────────────────────────────────────

export const multiplier = (level) => (level <= 4 ? 1 : level <= 8 ? 1.2 : level <= 12 ? 1.4 : level <= 16 ? 1.7 : 2);

export const colourPoints = (level) => Math.round(100 * multiplier(level));

/**
 * @param {{ levelId, colours, moves, optimal, seconds, par, usedUndo, usedHint, restarted, assisted }} run
 */
export function scoreRun(run) {
  const m = multiplier(run.levelId);
  const eff = run.moves > 0 ? Math.min(1, run.optimal / run.moves) : 1;
  const effBase = eff >= 0.95 ? 500 : eff >= 0.85 ? 350 : eff >= 0.7 ? 200 : 100;
  const perfect = run.moves <= run.optimal && !run.assisted;
  const lines = [
    { label: 'Colours sorted', points: run.colours * colourPoints(run.levelId) },
    { label: 'Puzzle solved', points: Math.round(500 * m) },
    { label: `Efficiency ${Math.round(eff * 100)}%`, points: Math.round(effBase * m) },
  ];
  if (perfect) lines.push({ label: 'Perfect solve', points: 300 });
  if (!run.usedUndo) lines.push({ label: 'No undo', points: 100 });
  if (!run.restarted) lines.push({ label: 'First try', points: 100 });
  if (!run.usedHint) lines.push({ label: 'No hints', points: 100 });
  if (run.seconds <= run.par) lines.push({ label: 'Quick thinking', points: 150 });
  else if (run.seconds <= run.par * 2.2) lines.push({ label: 'Steady pace', points: 75 });
  if (run.levelId === 20) lines.push({ label: 'Level 20 cleared', points: 1000 });
  const total = lines.reduce((sum, line) => sum + line.points, 0);
  return { lines, total, perfect, efficiency: eff };
}

export function maxScore(level) {
  const m = multiplier(level.id);
  return level.colors.length * Math.round(100 * m) + Math.round(500 * m) * 2 + 300 + 100 + 100 + 100 + 150 + (level.id === 20 ? 1000 : 0);
}

export const RATINGS = [
  { at: 0.95, name: 'Immaculate', sparkles: 3 },
  { at: 0.85, name: 'Brilliant', sparkles: 3 },
  { at: 0.72, name: 'Excellent', sparkles: 2 },
  { at: 0.58, name: 'Great pouring', sparkles: 2 },
  { at: 0, name: 'Nicely sorted', sparkles: 1 },
];

export const ratingFor = (pct) => RATINGS.find((r) => pct >= r.at);

/** Solving levels back to back without a restart pays a little extra. */
export const STREAKS = { 3: 100, 5: 200, 10: 500 };
