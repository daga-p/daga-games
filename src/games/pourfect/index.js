import './style.css';
import { h, fmtNum, fmtClock, wait } from '../../kit/dom.js';
import { icons } from '../../kit/icons.js';
import { openSheet } from '../../kit/sheet.js';
import { glyphs } from '../glyphs.js';
import { LEVELS } from './levels.js';
import { clone, topRun, isComplete, isSolved, pourUnits, pour, usefulMoves, solve, scoreRun, maxScore, ratingFor, colourPoints, STREAKS } from './logic.js';

/** Twelve liquids. Each has a lit side and a shaded side so a tube reads as round. */
const COLOURS = [
  { name: 'Coral', base: '#ff6f5e', light: '#ff9f8c', dark: '#b8382f' },
  { name: 'Sapphire', base: '#4c82ff', light: '#86adff', dark: '#2145ae' },
  { name: 'Lemon', base: '#f0d658', light: '#fcee9e', dark: '#b39820' },
  { name: 'Mint', base: '#3fd3a2', light: '#82f0cb', dark: '#158f68' },
  { name: 'Violet', base: '#a66bff', light: '#cca3ff', dark: '#6631b8' },
  { name: 'Peach', base: '#ff9f52', light: '#ffc58f', dark: '#c2661a' },
  { name: 'Turquoise', base: '#2fc3de', light: '#7be4f3', dark: '#12839c' },
  { name: 'Raspberry', base: '#ec4a82', light: '#ff8cb2', dark: '#a81a4e' },
  { name: 'Lavender', base: '#b9aeff', light: '#dad4ff', dark: '#7c6fce' },
  { name: 'Plum', base: '#8a4fa8', light: '#b57fce', dark: '#552a6e' },
  { name: 'Aqua', base: '#62e0ce', light: '#a3f4e8', dark: '#2aa593' },
  { name: 'Rose', base: '#ff9cbb', light: '#ffc6d8', dark: '#cc6083' },
];

const SAVE = { unlocked: 1, best: {}, streak: 0 };
const loadSave = (store) => ({ ...SAVE, ...store.get('save', {}) });

function mount(ctx) {
  const { stage, sfx, haptic, store } = ctx;
  const save = loadSave(store);
  const levelId = Math.max(1, Math.min(LEVELS.length, ctx.level || save.unlocked));
  const level = LEVELS[levelId - 1];
  const cap = level.capacity;

  let state = clone(level.tubes);
  let history = [];
  let picked = null;
  let busy = false;
  let finished = false;
  let seconds = 0;
  let hintTimer = 0;
  let stuckOffered = false;
  const run = { moves: 0, awarded: new Set(), usedUndo: false, usedHint: false, assisted: false, restarted: !!ctx.opts.restarted };

  const cue = h('.cue.cue--soft', 'Tap a tube, then tap where to pour');
  const rack = h('.po__rack', { style: { '--cap': cap } });
  const field = h('.po__field', rack);
  stage.append(h('.po', cue, field));

  ctx.setSub(`Level ${levelId}`);
  ctx.setStats([
    { label: 'Pours', value: 0 },
    { label: 'Best possible', value: level.optimal },
    { label: 'Time', value: '0:00' },
  ]);
  ctx.setTray([
    { id: 'undo', icon: icons.undo, label: 'Undo', onTap: undo, disabled: true },
    { id: 'hint', icon: icons.hint, label: 'Hint', onTap: hint },
    { id: 'restart', icon: icons.restart, label: 'Restart', onTap: () => ctx.restart({ level: levelId, restarted: true }) },
  ]);

  ctx.life.every(1000, () => {
    if (finished || ctx.paused || run.moves === 0) return;
    seconds++;
    ctx.stat(2, fmtClock(seconds));
  });

  // ── drawing ───────────────────────────────────────────────────────

  let tubeEls = [];

  function layout() {
    const n = state.length;
    const perRow = n <= 5 ? n : Math.ceil(n / 2);
    const box = field.getBoundingClientRect();
    const rows = n <= 5 ? 1 : 2;
    const gap = perRow >= 7 ? 7 : 10;
    const byWidth = (box.width - gap * (perRow - 1)) / perRow;
    // each row is cap units tall plus room to lift a tube
    const byHeight = (box.height / rows - 16) / (cap + 2.1) / 0.8;
    const w = Math.floor(Math.max(30, Math.min(58, byWidth, byHeight)));
    rack.style.setProperty('--w', `${w}px`);
    rack.style.setProperty('--u', `${Math.round(w * 0.8)}px`);
    rack.style.setProperty('--gap', `${gap}px`);
    return perRow;
  }

  function drawTube(i, fresh = 0) {
    const tube = state[i];
    const el = tubeEls[i];
    const glass = el.firstElementChild;
    glass.replaceChildren(
      ...tube.map((c, k) => {
        const col = COLOURS[c];
        const unit = h('.po__unit', { style: { '--base': col.base, '--light': col.light, '--dark': col.dark } });
        if (k === tube.length - 1) unit.classList.add('is-top');
        if (k >= tube.length - fresh) unit.classList.add('is-new');
        return unit;
      }),
      h('.po__shine'),
    );
    el.classList.toggle('is-done', isComplete(tube, cap));
    el.setAttribute('aria-label', tube.length ? `Tube ${i + 1}: ${tube.map((c) => COLOURS[c].name).join(', ')} from the bottom` : `Tube ${i + 1}, empty`);
  }

  function build() {
    rack.replaceChildren();
    const perRow = layout();
    tubeEls = state.map((_, i) => {
      const el = h('button.po__tube', { onpointerdown: (e) => (e.preventDefault(), tapTube(i)) }, h('.po__glass'));
      if (i >= level.tubes.length) el.classList.add('is-spare');
      if (i > 0 && i % perRow === 0) rack.append(h('.po__break'));
      rack.append(el);
      return el;
    });
    state.forEach((_, i) => drawTube(i));
  }

  function setPicked(i) {
    if (picked != null) tubeEls[picked]?.classList.remove('is-picked');
    picked = i;
    if (i != null) tubeEls[i].classList.add('is-picked');
  }

  function clearHint() {
    clearTimeout(hintTimer);
    tubeEls.forEach((el) => el.classList.remove('is-hint-from', 'is-hint-to'));
  }

  function nope(i) {
    const el = tubeEls[i];
    el.classList.remove('is-nope');
    void el.offsetWidth;
    el.classList.add('is-nope');
    sfx.nope();
    haptic.warning();
  }

  // ── playing ───────────────────────────────────────────────────────

  function tapTube(i) {
    if (busy || finished || ctx.paused) return;
    clearHint();
    if (picked == null) {
      if (!state[i].length) return nope(i);
      if (isComplete(state[i], cap)) return nope(i);
      setPicked(i);
      sfx.select(state[i][state[i].length - 1] % 8);
      haptic.light();
      return;
    }
    if (picked === i) {
      setPicked(null);
      sfx.tap();
      return;
    }
    const from = picked;
    const result = pour(state, from, i, cap);
    if (!result) {
      // not pourable there: if the tapped tube has liquid, pick it up instead
      if (state[i].length && !isComplete(state[i], cap)) {
        setPicked(i);
        sfx.select(state[i][state[i].length - 1] % 8);
        haptic.light();
      } else nope(i);
      return;
    }
    doPour(from, i, result);
  }

  async function doPour(from, to, result) {
    busy = true;
    history.push(clone(state));
    state = result.state;
    run.moves++;
    setPicked(null);
    ctx.stat(0, run.moves, { bump: true, alarm: run.moves > level.optimal });
    ctx.tray('undo', { disabled: false });

    await animatePour(from, to, result);
    if (ctx.life.dead) return;

    // a tube that just filled with one colour scores
    if (isComplete(state[to], cap) && !run.awarded.has(result.color)) {
      run.awarded.add(result.color);
      sfx.good();
      haptic.success();
      ctx.burstFrom(tubeEls[to], { count: 9, spread: 56, color: COLOURS[result.color].light });
      const r = tubeEls[to].getBoundingClientRect();
      ctx.floatText(r.left + r.width / 2, r.top, `+${colourPoints(levelId)}`);
    }
    busy = false;

    if (isSolved(state, cap)) return win();
    if (!usefulMoves(state, cap).length && !stuckOffered) offerHelp();
  }

  async function animatePour(from, to, result) {
    const src = tubeEls[from];
    const dst = tubeEls[to];
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const lifted = getComputedStyle(src).transform;
    const liftY = lifted && lifted !== 'none' ? new DOMMatrix(lifted).m42 : 0;
    const a = src.getBoundingClientRect();
    const b = dst.getBoundingClientRect();
    const u = a.width * 0.8;

    // Tip the tube so its mouth ends up just above the middle of the target.
    const dir = a.left <= b.left ? 1 : -1;
    const angle = 58;
    const rad = (angle * Math.PI) / 180;
    const half = a.height / 2;
    const cx = b.left + b.width / 2 - dir * half * Math.sin(rad);
    const cy = b.top - 8 + half * Math.cos(rad);
    const dx = cx - (a.left + a.width / 2);
    const dy = cy - (a.top - liftY + a.height / 2);
    const tilt = `translate(${dx}px, ${dy}px) rotate(${dir * angle}deg)`;

    src.classList.add('is-pouring');
    if (!reduced) await src.animate([{ transform: lifted }, { transform: tilt }], { duration: 200, easing: 'cubic-bezier(.3,.7,.3,1)', fill: 'forwards' }).finished;

    // liquid leaves one tube and rises in the other
    drawTube(from);
    drawTube(to, result.units);
    sfx.plip();
    sfx.tone({ freq: 300 + state[to].length * 90, to: 520 + state[to].length * 90, dur: 0.2, type: 'sine', gain: 0.035 });
    haptic.medium();

    if (!reduced) {
      const col = COLOURS[result.color];
      const surface = b.bottom - state[to].length * u;
      const stream = h('.po__stream', {
        style: {
          left: `${b.left + b.width / 2 - 3}px`,
          top: `${b.top - 8}px`,
          height: `${Math.max(10, surface - b.top + 14)}px`,
          background: `linear-gradient(${col.light}, ${col.base})`,
        },
      });
      document.body.append(stream);
      setTimeout(() => stream.remove(), 240);
      await wait(210);
      await src.animate([{ transform: tilt }, { transform: 'none' }], { duration: 200, easing: 'cubic-bezier(.3,.7,.3,1)', fill: 'forwards' }).finished;
      src.getAnimations().forEach((an) => an.cancel());
    }
    src.classList.remove('is-pouring');
  }

  function undo() {
    if (busy || finished || !history.length) return;
    clearHint();
    state = history.pop();
    run.usedUndo = true;
    run.moves = Math.max(0, run.moves - 1);
    // an undone pour can unfinish a tube
    for (const colour of [...run.awarded]) {
      if (!state.some((tube) => isComplete(tube, cap) && tube[0] === colour)) run.awarded.delete(colour);
    }
    setPicked(null);
    state.forEach((_, i) => drawTube(i));
    ctx.stat(0, run.moves, { alarm: run.moves > level.optimal });
    ctx.tray('undo', { disabled: history.length === 0 });
    sfx.whoosh();
    haptic.light();
  }

  function hint() {
    if (busy || finished) return;
    clearHint();
    setPicked(null);
    const path = solve(state, cap, 400);
    if (!path || !path.length) {
      ctx.toast('No way through from here. Try an undo.', 'bad', 2200);
      sfx.nope();
      return;
    }
    run.usedHint = true;
    const step = path[0];
    tubeEls[step.from].classList.add('is-hint-from');
    tubeEls[step.to].classList.add('is-hint-to');
    sfx.select(5);
    haptic.light();
    hintTimer = setTimeout(clearHint, 4200);
  }

  function addSpareTube() {
    run.assisted = true;
    state.push([]);
    history = history.map((past) => [...past, []]);
    build();
    cue.textContent = 'Spare tube added. This solve will not count for your best.';
    sfx.sparkle();
  }

  function offerHelp() {
    stuckOffered = true;
    let choice = null;
    openSheet({
      title: 'All tangled up',
      sub: 'There are no useful pours left from here.',
      accent: '#4fe0b0',
      actions: [
        { label: 'Undo the last pour', kind: 'primary', icon: icons.undo, onTap: () => (choice = 'undo') },
        { label: 'Add a spare tube', kind: 'glass', icon: icons.plus, onTap: () => (choice = 'spare') },
        { label: 'Restart the level', kind: 'text', onTap: () => (choice = 'restart') },
      ],
      onClose: () => {
        if (choice === 'undo') {
          stuckOffered = false;
          undo();
        } else if (choice === 'spare') addSpareTube();
        else if (choice === 'restart') ctx.restart({ level: levelId, restarted: true });
        else stuckOffered = false;
      },
    });
  }

  function win() {
    finished = true;
    const result = scoreRun({ levelId, colours: level.colors.length, moves: run.moves, optimal: level.optimal, seconds, par: level.par, ...run });
    const fresh = loadSave(store);
    const streak = run.restarted || run.assisted ? 1 : fresh.streak + 1;
    const streakBonus = STREAKS[streak] || 0;
    const total = result.total + streakBonus;
    const rating = ratingFor(result.total / maxScore(level));
    const sparkles = run.assisted ? 1 : rating.sparkles;
    const prev = fresh.best[levelId];
    const isBest = !run.assisted && (!prev || total > prev.score);

    if (isBest) fresh.best[levelId] = { score: total, moves: run.moves, sparkles: Math.max(sparkles, prev?.sparkles || 0) };
    else if (prev) prev.sparkles = Math.max(prev.sparkles || 0, sparkles);
    fresh.streak = streak;
    fresh.unlocked = Math.max(fresh.unlocked, Math.min(LEVELS.length, levelId + 1));
    store.set('save', fresh);

    const hasNext = levelId < LEVELS.length;
    ctx.life.after(500, () =>
      ctx.finish({
        sparkles,
        title: run.assisted ? 'Sorted, with a little help' : rating.name,
        score: total,
        best: isBest && !!prev,
        pills: [
          { label: 'Pours', value: `${run.moves} of ${level.optimal}` },
          { label: 'Time', value: fmtClock(seconds) },
          { label: 'Efficiency', value: `${Math.round(result.efficiency * 100)}%` },
        ],
        note: streakBonus
          ? `${streak} levels in a row without a restart: +${streakBonus}.`
          : result.perfect
            ? 'A perfect solve, in the fewest pours possible.'
            : hasNext
              ? `Level ${levelId + 1} is ready.`
              : 'That was the last level. Every tube is sorted.',
        next: hasNext ? { label: `Level ${levelId + 1}`, onTap: () => ctx.restart({ level: levelId + 1, restarted: false }) } : null,
        again: { label: 'Play this level again', onTap: () => ctx.restart({ level: levelId, restarted: false }) },
      }),
    );
  }

  build();
  ctx.life.on(window, 'resize', () => build());
  ctx.expose({ getState: () => state, solve: () => solve(state, cap, 400), tap: tapTube, level, stuck: offerHelp, moves: () => run.moves });

  return {
    inProgress: () => !finished && run.moves > 0,
    pause() {},
    resume() {},
    destroy() {
      clearTimeout(hintTimer);
    },
  };
}

function totalSparkles(save) {
  return Object.values(save.best).reduce((sum, b) => sum + (b.sparkles || 0), 0);
}

export default {
  id: 'pourfect',
  name: 'Pourfect',
  tagline: 'Pour until every colour finds its tube',
  accent: '#4fe0b0',
  glyph: glyphs.pourfect,
  leaveNote: 'This level will start over next time.',
  howTo: [
    { title: 'Pick a tube', text: 'Tap a tube to lift it, then tap another tube to pour into it.' },
    { title: 'Match the colour', text: 'Liquid only pours onto the same colour or into an empty tube, as far as there is room.' },
    { title: 'Sort them all', text: 'Fill each tube with one colour. Fewer pours, no undo and no hints score the most.' },
  ],
  lobby(store) {
    const save = loadSave(store);
    const solved = Object.keys(save.best).length;
    return {
      stats: solved
        ? [
            { label: 'Solved', value: `${solved}/${LEVELS.length}` },
            { label: 'Sparkles', value: `${totalSparkles(save)}/${LEVELS.length * 3}` },
          ]
        : [],
      levels: {
        count: LEVELS.length,
        unlocked: save.unlocked,
        current: save.unlocked,
        sparkles: Object.fromEntries(Object.entries(save.best).map(([id, b]) => [id, b.sparkles || 1])),
      },
    };
  },
  summary(store) {
    const save = loadSave(store);
    const solved = Object.keys(save.best).length;
    return { best: solved ? `${solved}/${LEVELS.length}` : null, detail: solved ? `Level ${save.unlocked} is next` : null };
  },
  mount,
};
