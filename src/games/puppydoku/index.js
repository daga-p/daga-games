import './style.css';
import { h, fmtClock } from '../../kit/dom.js';
import { icons } from '../../kit/icons.js';
import { openSheet } from '../../kit/sheet.js';
import { segmented } from '../../kit/seg.js';
import { sfx } from '../../kit/sound.js';
import { haptic as buzz } from '../../kit/haptics.js';
import { glyphs } from '../glyphs.js';
import { LEVELS } from './levels.js';
import { PUPS, pupById, pupSVG } from './pups.js';

const EMPTY = 0;
const CROSS = 1; // marked by the player
const AUTO = 2; // marked for the player when a pup settles nearby
const PUP = 3;

/** Eight patch colours, bright enough to glow on the night sky and soft enough to sit under a cream pup. */
const PATCHES = [
  { name: 'blush', colour: '#ff9fc3' },
  { name: 'lavender', colour: '#b6a1ff' },
  { name: 'peach', colour: '#ffb088' },
  { name: 'butter', colour: '#ffda75' },
  { name: 'mint', colour: '#79e0ba' },
  { name: 'sky', colour: '#7fc8ff' },
  { name: 'orchid', colour: '#e09af2' },
  { name: 'pistachio', colour: '#c3e487' },
];

const CROSS_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.5 7.5l9 9M16.5 7.5l-9 9"/></svg>';
const MAX_SLIPS = 3;
const ACCENT = '#ffa36b';

const multiplier = (id) => (id <= 4 ? 1 : id <= 8 ? 1.2 : id <= 12 ? 1.4 : id <= 16 ? 1.6 : 1.8);
const maxScore = (level) => {
  const m = multiplier(level.levelId);
  return Math.round(level.gridSize * 100 * m + 500 * m + 250 + 200 + 500 + 200);
};
const RATINGS = [
  { at: 0.97, name: 'Pawfect', sparkles: 3 },
  { at: 0.85, name: 'Brilliant pup', sparkles: 3 },
  { at: 0.7, name: 'Great pup', sparkles: 2 },
  { at: 0, name: 'Good pup', sparkles: 1 },
];

const SAVE = { unlocked: 1, best: {}, pups: ['coco'], pup: 'coco', mode: 'pup' };
const loadSave = (store) => {
  const save = { ...SAVE, ...store.get('save', {}) };
  if (!save.pups.includes(save.pup)) save.pup = 'coco';
  return save;
};

function mount(ctx) {
  const { stage, store } = ctx;
  const save = loadSave(store);
  const levelId = Math.max(1, Math.min(LEVELS.length, ctx.level || save.unlocked));
  const level = LEVELS[levelId - 1];
  const n = level.gridSize;
  const pup = pupById(save.pup);
  const pupMarkup = pupSVG(pup);

  const cells = new Uint8Array(n * n);
  const autoCause = new Map(); // cell → Set of 'p<cell>' or 'hint'
  let history = [];
  let mode = save.mode;
  let frozen = false;
  let finished = false;
  let relaxed = false;
  let ms = 0;
  let lastTick = performance.now();
  let hint = { tier: 0, target: null };
  let hintClear = 0;
  let drag = null;
  const run = { score: 0, slips: 0, wrong: 0, hints: 0, revealed: false, awarded: new Set(), moves: 0 };

  const rc = (i) => [Math.floor(i / n), i % n];
  const at = (r, c) => r * n + c;
  const patchOf = (i) => level.regions[Math.floor(i / n)][i % n];
  const isHome = (i) => level.solution[Math.floor(i / n)] === i % n;
  const clash = (a, b) => {
    const [r1, c1] = rc(a);
    const [r2, c2] = rc(b);
    return r1 === r2 || c1 === c2 || patchOf(a) === patchOf(b) || (Math.abs(r1 - r2) <= 1 && Math.abs(c1 - c2) <= 1);
  };

  // ── view ──────────────────────────────────────────────────────────

  const cue = h('.cue.cue--soft');
  const board = h('.pd__board', { style: { '--n': n }, role: 'grid', 'aria-label': `${n} by ${n} board` });
  const els = Array.from({ length: n * n }, (_, i) => {
    const [r, c] = rc(i);
    const p = patchOf(i);
    const edge = {
      t: r === 0 || level.regions[r - 1][c] !== p,
      b: r === n - 1 || level.regions[r + 1][c] !== p,
      l: c === 0 || level.regions[r][c - 1] !== p,
      r: c === n - 1 || level.regions[r][c + 1] !== p,
    };
    const cls = ['pd__cell', edge.t && 'et', edge.b && 'eb', edge.l && 'el', edge.r && 'er', edge.t && edge.l && 'ctl', edge.t && edge.r && 'ctr', edge.b && edge.l && 'cbl', edge.b && edge.r && 'cbr']
      .filter(Boolean)
      .join(' ');
    const el = h('button', { class: cls, type: 'button', style: { '--rc': PATCHES[p % 8].colour }, dataset: { i } });
    board.append(el);
    return el;
  });

  const modes = segmented({
    label: 'What a tap does',
    value: mode,
    options: [
      { id: 'pup', label: 'Place a pup', icon: icons.paw },
      { id: 'x', label: 'Mark empty', icon: icons.cross },
    ],
    onChange(id) {
      mode = id;
      store.update('save', {}, (s) => ({ ...SAVE, ...s, mode: id }));
    },
  });

  stage.append(h('.pd', cue, h('.pd__field', board), h('.pd__modes', modes.el)));

  ctx.setSub(`Level ${levelId}`);
  ctx.setStats([
    { label: 'Score', value: 0 },
    { label: 'Time', value: '0:00' },
    { label: 'Slips', value: `0/${MAX_SLIPS}` },
  ]);
  ctx.setTray([
    { id: 'undo', icon: icons.undo, label: 'Undo', onTap: undo, disabled: true },
    { id: 'hint', icon: icons.hint, label: 'Hint', onTap: useHint },
    { id: 'restart', icon: icons.restart, label: 'Restart', onTap: () => ctx.restart({ level: levelId }) },
  ]);

  function label(i) {
    const [r, c] = rc(i);
    const what = cells[i] === PUP ? 'pup' : cells[i] === EMPTY ? 'open' : 'marked empty';
    return `Row ${r + 1}, column ${c + 1}, ${PATCHES[patchOf(i) % 8].name} patch, ${what}`;
  }

  function draw(i, { pop = false } = {}) {
    const el = els[i];
    const st = cells[i];
    el.classList.toggle('is-pup', st === PUP);
    el.setAttribute('aria-label', label(i));
    if (st === PUP) el.innerHTML = `<span class="pd__pup${pop ? ' is-new' : ''}">${pupMarkup}</span>`;
    else if (st === CROSS) el.innerHTML = `<span class="pd__x">${CROSS_SVG}</span>`;
    else if (st === AUTO) el.innerHTML = `<span class="pd__x pd__x--auto">${CROSS_SVG}</span>`;
    else el.innerHTML = '';
  }

  function drawCue() {
    let placed = 0;
    for (let i = 0; i < n * n; i++) if (cells[i] === PUP) placed++;
    const left = n - placed;
    cue.textContent = left > 1 ? `${left} pups still need a home` : left === 1 ? 'One pup still needs a home' : 'Every pup is placed';
  }

  function drawSlips() {
    if (relaxed) ctx.stat(2, run.wrong, { label: 'Slips' });
    else ctx.stat(2, `${run.slips}/${MAX_SLIPS}`, { bump: true, alarm: run.slips >= MAX_SLIPS - 1 });
  }

  function afterMove() {
    ctx.tray('undo', { disabled: history.length === 0 });
    drawCue();
    drawConflicts();
  }

  /** In the no-pressure mode wrong pups stay on the board, so show which ones clash. */
  function drawConflicts() {
    const bad = new Set();
    if (relaxed) {
      const pups = [];
      for (let i = 0; i < n * n; i++) if (cells[i] === PUP) pups.push(i);
      for (let a = 0; a < pups.length; a++)
        for (let b = a + 1; b < pups.length; b++)
          if (clash(pups[a], pups[b])) {
            bad.add(pups[a]);
            bad.add(pups[b]);
          }
    }
    els.forEach((el, i) => el.classList.toggle('is-clash', bad.has(i)));
  }

  // ── moves ─────────────────────────────────────────────────────────

  function setCross(i, on) {
    const st = cells[i];
    if (on && st === EMPTY) {
      cells[i] = CROSS;
      history.push({ t: 'x', cell: i, prev: EMPTY });
    } else if (!on && st === CROSS) {
      cells[i] = EMPTY;
      history.push({ t: 'x', cell: i, prev: CROSS });
    } else if (!on && st === AUTO) {
      history.push({ t: 'x', cell: i, prev: AUTO, causes: [...(autoCause.get(i) || [])] });
      autoCause.delete(i);
      cells[i] = EMPTY;
    } else return false;
    run.moves++;
    draw(i);
    sfx.tick();
    buzz.light();
    afterMove();
    return true;
  }

  function whyNot(i) {
    const [r, c] = rc(i);
    const p = patchOf(i);
    for (let j = 0; j < n * n; j++) {
      if (cells[j] !== PUP) continue;
      const [jr, jc] = rc(j);
      if (jr === r) return 'This row already has a pup';
      if (jc === c) return 'This column already has a pup';
      if (patchOf(j) === p) return `The ${PATCHES[p % 8].name} patch already has a pup`;
      if (Math.abs(jr - r) <= 1 && Math.abs(jc - c) <= 1) return 'Pups need space. No touching, even at corners';
    }
    return 'Not there. Another pup would be left without a home';
  }

  function tryPlace(i) {
    const home = isHome(i);
    if (!relaxed && !home) {
      run.slips++;
      run.wrong++;
      drawSlips();
      const el = els[i];
      const ghost = h('span.pd__pup.pd__pup--ghost', { html: pupMarkup });
      el.append(ghost);
      el.classList.add('is-shake');
      ctx.life.after(520, () => {
        ghost.remove();
        el.classList.remove('is-shake');
      });
      sfx.nope();
      buzz.warning();
      ctx.toast(whyNot(i), 'bad', 2200);
      if (run.slips >= MAX_SLIPS) {
        frozen = true;
        ctx.life.after(650, offerNoPressure);
      }
      return;
    }
    place(i, home, false);
  }

  function place(i, home, fromHint) {
    const prev = cells[i];
    const prevCauses = prev === AUTO ? [...(autoCause.get(i) || [])] : null;
    if (prev === AUTO) autoCause.delete(i);
    cells[i] = PUP;
    const act = { t: 'place', cell: i, prev, prevCauses, newAuto: [], causeOnly: [] };

    const key = 'p' + i;
    const [r, c] = rc(i);
    const patch = patchOf(i);
    for (let j = 0; j < n * n; j++) {
      if (j === i) continue;
      const [jr, jc] = rc(j);
      const blocked = jr === r || jc === c || patchOf(j) === patch || (Math.abs(jr - r) <= 1 && Math.abs(jc - c) <= 1);
      if (!blocked) continue;
      if (cells[j] === EMPTY) {
        cells[j] = AUTO;
        autoCause.set(j, new Set([key]));
        act.newAuto.push(j);
        draw(j);
      } else if (cells[j] === AUTO) {
        if (!autoCause.has(j)) autoCause.set(j, new Set());
        if (!autoCause.get(j).has(key)) {
          autoCause.get(j).add(key);
          act.causeOnly.push(j);
        }
      }
    }
    history.push(act);
    run.moves++;

    if (!home) run.wrong++;
    if (home && !fromHint && !run.awarded.has(i)) {
      run.awarded.add(i);
      const points = Math.round(100 * multiplier(levelId));
      run.score += points;
      ctx.stat(0, run.score.toLocaleString('en-US'), { bump: true });
      const box = els[i].getBoundingClientRect();
      ctx.floatText(box.left + box.width / 2, box.top, `+${points}`);
    }
    if (fromHint) run.awarded.add(i); // a revealed pup never earns points, even if placed again

    draw(i, { pop: true });
    ctx.burstFrom(els[i], { count: 7, spread: 46 });
    sfx.pop();
    buzz.medium();
    clearHint();
    afterMove();
    checkSolved();
  }

  function lift(i) {
    const act = { t: 'remove', cell: i, autoRemoved: [], causeRemoved: [] };
    const key = 'p' + i;
    for (const [j, causes] of [...autoCause.entries()]) {
      if (!causes.has(key)) continue;
      causes.delete(key);
      if (causes.size === 0) {
        autoCause.delete(j);
        if (cells[j] === AUTO) {
          cells[j] = EMPTY;
          act.autoRemoved.push(j);
          draw(j);
        }
      } else act.causeRemoved.push(j);
    }
    cells[i] = EMPTY;
    history.push(act);
    run.moves++;
    draw(i);
    sfx.tick();
    buzz.light();
    afterMove();
  }

  function revert(act) {
    const addCause = (j, key) => {
      if (!autoCause.has(j)) autoCause.set(j, new Set());
      autoCause.get(j).add(key);
    };
    const dropCause = (j, key) => {
      const causes = autoCause.get(j);
      if (!causes) return;
      causes.delete(key);
      if (!causes.size) autoCause.delete(j);
    };
    const key = 'p' + act.cell;
    if (act.t === 'x') {
      cells[act.cell] = act.prev;
      if (act.prev === AUTO && act.causes) autoCause.set(act.cell, new Set(act.causes));
    } else if (act.t === 'place') {
      act.newAuto.forEach((j) => {
        dropCause(j, key);
        cells[j] = EMPTY;
        draw(j);
      });
      act.causeOnly.forEach((j) => dropCause(j, key));
      cells[act.cell] = act.prev;
      if (act.prev === AUTO && act.prevCauses) autoCause.set(act.cell, new Set(act.prevCauses));
    } else if (act.t === 'remove') {
      cells[act.cell] = PUP;
      act.autoRemoved.forEach((j) => {
        cells[j] = AUTO;
        addCause(j, key);
        draw(j);
      });
      act.causeRemoved.forEach((j) => addCause(j, key));
    } else if (act.t === 'hint') {
      act.cells.forEach((j) => {
        dropCause(j, 'hint');
        cells[j] = EMPTY;
        draw(j);
      });
      return;
    }
    draw(act.cell);
  }

  function undo() {
    if (frozen || finished) return;
    const act = history.pop();
    if (!act) return;
    revert(act);
    clearHint();
    sfx.tick();
    buzz.light();
    afterMove();
  }

  // ── input ─────────────────────────────────────────────────────────

  function tap(i) {
    if (frozen || finished || ctx.paused) return;
    if (cells[i] === PUP) return lift(i);
    if (mode === 'x') return setCross(i, cells[i] === EMPTY);
    tryPlace(i);
  }

  const cellAt = (x, y) => {
    const el = document.elementFromPoint(x, y)?.closest?.('.pd__cell');
    return el && board.contains(el) ? Number(el.dataset.i) : -1;
  };

  board.addEventListener('pointerdown', (e) => {
    const i = cellAt(e.clientX, e.clientY);
    if (i < 0) return;
    e.preventDefault();
    // In "Mark empty" a swipe keeps marking (or clearing) every square it crosses.
    drag = mode === 'x' && cells[i] !== PUP ? { marking: cells[i] === EMPTY, last: i } : null;
    tap(i);
  });
  board.addEventListener('pointermove', (e) => {
    if (!drag || frozen || finished) return;
    const i = cellAt(e.clientX, e.clientY);
    if (i < 0 || i === drag.last) return;
    drag.last = i;
    if (cells[i] !== PUP) setCross(i, drag.marking);
  });
  ctx.life.on(window, 'pointerup', () => (drag = null));
  ctx.life.on(window, 'pointercancel', () => (drag = null));
  // Keyboard and switch control land here: pointer taps are already handled above.
  board.addEventListener('click', (e) => {
    if (e.detail !== 0) return;
    const el = e.target.closest('.pd__cell');
    if (el) tap(Number(el.dataset.i));
  });

  // ── slips ─────────────────────────────────────────────────────────

  function offerNoPressure() {
    let choice = '';
    openSheet({
      title: 'Three slips',
      sub: 'Carry on without the slip counter, or take a fresh run at this board.',
      accent: ACCENT,
      dismissible: false,
      actions: [
        { label: 'Carry on, no pressure', kind: 'primary', onTap: () => (choice = 'relax') },
        { label: 'Start the board again', kind: 'glass', icon: icons.restart, onTap: () => (choice = 'restart') },
      ],
      onClose() {
        if (choice === 'restart') return ctx.restart({ level: levelId });
        relaxed = true;
        frozen = false;
        drawSlips();
        ctx.toast('Pups that clash will wiggle');
      },
    });
  }

  // ── hints ─────────────────────────────────────────────────────────

  function pickHint() {
    const open = new Array(n * n).fill(true);
    const settled = new Set();
    for (let i = 0; i < n * n; i++) if (cells[i] === PUP && isHome(i)) settled.add(i);
    settled.forEach((i) => {
      for (let k = 0; k < n * n; k++) if (k !== i && clash(i, k)) open[k] = false;
    });

    const units = [];
    const gather = (kind, id, members) => {
      if (members.some((i) => settled.has(i))) return;
      const free = members.filter((i) => open[i] && cells[i] !== PUP);
      if (free.length) units.push({ kind, id, members, cells: free });
    };
    const all = [...Array(n * n).keys()];
    for (let id = 0; id < n; id++) gather('patch', id, all.filter((i) => patchOf(i) === id));
    for (let r = 0; r < n; r++) gather('row', r, all.filter((i) => Math.floor(i / n) === r));
    for (let c = 0; c < n; c++) gather('column', c, all.filter((i) => i % n === c));
    if (!units.length) return null;

    units.sort((a, b) => a.cells.length - b.cells.length || (a.kind === 'patch' ? -1 : 1));
    const unit = units[0];
    let home = unit.cells.find(isHome);
    if (home == null) {
      home = all.find((i) => isHome(i) && !settled.has(i));
      if (home == null) return null;
      const id = patchOf(home);
      return { kind: 'patch', id, members: all.filter((i) => patchOf(i) === id), cells: [home], home };
    }
    return { ...unit, home };
  }

  function clearHint() {
    clearTimeout(hintClear);
    els.forEach((el) => el.classList.remove('is-dim', 'is-lit'));
    hint = { tier: 0, target: null };
    ctx.tray('hint', { badge: null });
  }

  function useHint() {
    if (frozen || finished) return;
    if (hint.tier === 0 || !hint.target) {
      const target = pickHint();
      if (!target) return ctx.toast('Every pup that is placed looks right. Check the ones that clash.');
      hint = { tier: 1, target };
      run.hints++;
      const lit = new Set(target.members);
      els.forEach((el, i) => el.classList.add(lit.has(i) ? 'is-lit' : 'is-dim'));
      clearTimeout(hintClear);
      hintClear = setTimeout(() => els.forEach((el) => el.classList.remove('is-dim', 'is-lit')), 2600);
      const few = target.cells.length === 1 ? 'only one spot works' : 'only a few spots are open';
      const where = target.kind === 'patch' ? `the ${PATCHES[target.id % 8].name} patch` : `${target.kind} ${target.id + 1}`;
      ctx.toast(`Look at ${where}: ${few}`, '', 2600);
      sfx.select(3);
    } else if (hint.tier === 1) {
      hint.tier = 2;
      run.hints++;
      const wrong = hint.target.cells.filter((i) => i !== hint.target.home && cells[i] === EMPTY);
      wrong.forEach((i) => {
        cells[i] = AUTO;
        if (!autoCause.has(i)) autoCause.set(i, new Set());
        autoCause.get(i).add('hint');
        draw(i);
      });
      if (wrong.length) history.push({ t: 'hint', cells: wrong });
      ctx.tray('undo', { disabled: history.length === 0 });
      sfx.sparkle();
      ctx.toast(wrong.length ? 'Those squares cannot hold the pup' : 'One square left. You have this.');
    } else {
      const home = hint.target.home;
      run.hints++;
      run.revealed = true;
      clearHint();
      if (cells[home] !== PUP) place(home, true, true);
      sfx.sparkle();
      ctx.toast('A little pup settles in');
      return;
    }
    ctx.tray('hint', { badge: hint.tier + 1 });
  }

  // ── finishing ─────────────────────────────────────────────────────

  function solved() {
    const pups = [];
    for (let i = 0; i < n * n; i++) if (cells[i] === PUP) pups.push(i);
    if (pups.length !== n) return false;
    for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) if (clash(pups[a], pups[b])) return false;
    return true;
  }

  function checkSolved() {
    if (finished || !solved()) return;
    finished = true;
    frozen = true;
    const seconds = ms / 1000;
    const m = multiplier(levelId);
    let completion = Math.round(500 * m);
    if (run.revealed) completion = Math.round(completion * 0.8);
    const clean = run.wrong === 0 ? 250 : 0;
    const unaided = run.hints === 0 ? 200 : 0;
    const perfect = clean && unaided ? 500 : 0;
    const target = level.targetTime;
    const speed = seconds <= target * 0.7 ? 200 : seconds <= target ? 100 : seconds <= target * 1.6 ? 50 : 0;
    const total = run.score + completion + clean + unaided + perfect + speed;
    const pct = total / maxScore(level);
    const rating = RATINGS.find((r) => pct >= r.at);

    const fresh = loadSave(store);
    const prev = fresh.best[levelId];
    const isBest = !prev || total > prev.score;
    fresh.best[levelId] = {
      score: Math.max(total, prev?.score || 0),
      time: Math.min(Math.round(seconds), prev?.time ?? Infinity),
      sparkles: Math.max(rating.sparkles, prev?.sparkles || 0),
    };
    fresh.unlocked = Math.max(fresh.unlocked, Math.min(LEVELS.length, levelId + 1));
    const arrivals = PUPS.filter((p) => p.unlock === levelId && !fresh.pups.includes(p.id));
    arrivals.forEach((p) => fresh.pups.push(p.id));
    store.set('save', fresh);

    // A little party on the board before the results slide in.
    els.forEach((el, i) => {
      const [r, c] = rc(i);
      el.style.setProperty('--d', `${(r + c) * 45}ms`);
      el.classList.add('is-done');
    });
    ctx.stat(0, total.toLocaleString('en-US'), { bump: true });
    cue.textContent = 'Every pup has a home';

    const hasNext = levelId < LEVELS.length;
    const friend = arrivals[0];
    ctx.life.after(1100, () =>
      ctx.finish({
        sparkles: rating.sparkles,
        title: rating.name,
        score: total,
        best: isBest && !!prev,
        pills: [
          { label: 'Time', value: fmtClock(Math.round(seconds)) },
          { label: 'Slips', value: run.wrong },
          { label: 'Hints', value: run.hints },
        ],
        note: friend
          ? `${friend.name} the ${friend.breed} has moved in. Choose your pup on the level screen.`
          : perfect
            ? 'No slips and no hints. A perfect board.'
            : hasNext
              ? `Level ${levelId + 1} is ready.`
              : 'That was the last board. Every pup in town has a home.',
        next: hasNext ? { label: `Level ${levelId + 1}`, onTap: () => ctx.restart({ level: levelId + 1 }) } : null,
        again: { label: 'Play this board again', onTap: () => ctx.restart({ level: levelId }) },
      }),
    );
  }

  // ── clock ─────────────────────────────────────────────────────────

  ctx.life.every(250, () => {
    const now = performance.now();
    const step = Math.min(1000, now - lastTick);
    lastTick = now;
    if (finished || frozen || ctx.paused) return;
    ms += step;
    ctx.stat(1, fmtClock(Math.floor(ms / 1000)));
  });

  for (let i = 0; i < n * n; i++) draw(i);
  drawCue();

  ctx.expose({
    level,
    cells,
    tap,
    setMode: (id) => (modes.set(id, true), (mode = id)),
    homes: () => level.solution.map((c, r) => at(r, c)),
    hint: useHint,
    moves: () => run.moves,
  });

  return {
    inProgress: () => !finished && run.moves > 0,
    pause() {},
    resume() {
      lastTick = performance.now();
    },
    destroy() {
      clearTimeout(hintClear);
    },
  };
}

// ── lobby ───────────────────────────────────────────────────────────

/** The row of pups on the level screen. Tap one you have met to play as it. */
function pupPicker(store) {
  const save = loadSave(store);
  const caption = h('p.pd-pups__caption');
  const describe = (p) => (caption.textContent = `${p.name}, ${p.breed}`);
  const row = h(
    '.pd-pups__row',
    PUPS.map((p) => {
      const owned = save.pups.includes(p.id);
      return h(
        'button.pd-pups__pup',
        {
          type: 'button',
          disabled: !owned,
          'aria-pressed': String(p.id === save.pup),
          'aria-label': owned ? `${p.name}, ${p.breed}` : `Locked. Solve level ${p.unlock} to meet this pup`,
          onclick() {
            store.update('save', {}, (s) => ({ ...SAVE, ...s, pup: p.id }));
            row.querySelectorAll('.pd-pups__pup').forEach((b) => b.setAttribute('aria-pressed', String(b === this)));
            describe(p);
            sfx.pop();
            buzz.select();
          },
        },
        h('span.pd-pups__face', { html: pupSVG(p, { locked: !owned }) }),
        h('span.pd-pups__name', owned ? p.name : `Level ${p.unlock}`),
      );
    }),
  );
  describe(pupById(save.pup));
  return h('section.pd-pups', h('h2.lobby__h.t-title', 'Your pup'), row, caption);
}

export default {
  id: 'puppydoku',
  name: 'PuppyDoku',
  tagline: 'A puppy in every row, column and patch',
  accent: ACCENT,
  glyph: glyphs.puppydoku,
  leaveNote: 'This board will start over next time.',
  howTo: [
    { title: 'One pup each', text: 'Every row, every column and every coloured patch gets exactly one pup.' },
    { title: 'Give them space', text: 'Two pups can never touch, not even corner to corner.' },
    { title: 'Mark what is ruled out', text: 'Switch to Mark empty and tap or swipe the squares that cannot hold a pup. Three slips and the counter retires.' },
  ],
  lobby(store) {
    const save = loadSave(store);
    const solved = Object.keys(save.best).length;
    const sparkles = Object.values(save.best).reduce((sum, b) => sum + (b.sparkles || 0), 0);
    return {
      stats: solved
        ? [
            { label: 'Solved', value: `${solved}/${LEVELS.length}` },
            { label: 'Sparkles', value: `${sparkles}/${LEVELS.length * 3}` },
            { label: 'Pups', value: `${save.pups.length}/${PUPS.length}` },
          ]
        : [],
      levels: {
        count: LEVELS.length,
        unlocked: save.unlocked,
        current: save.unlocked,
        sparkles: Object.fromEntries(Object.entries(save.best).map(([id, b]) => [id, b.sparkles || 1])),
      },
      extra: pupPicker(store),
    };
  },
  summary(store) {
    const save = loadSave(store);
    const solved = Object.keys(save.best).length;
    return { best: solved ? `${solved}/${LEVELS.length}` : null, detail: solved ? `Level ${save.unlocked} is next` : null };
  },
  mount,
};
