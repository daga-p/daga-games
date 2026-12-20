import './style.css';
import { h, fmtNum } from '../../kit/dom.js';
import { glyphs } from '../glyphs.js';
import { hashSeed } from '../../kit/rng.js';
import { PatternGenerator, Staircase, scoreRound, SESSION, TIMING } from './logic.js';

const PROFILE = { bestScore: 0, bestPeak: 0, bestStreak: 0, topLevel: 0, sessions: 0 };

function mount(ctx) {
  const { stage, sfx, haptic, store } = ctx;
  const seed = (Math.random() * 4294967296) >>> 0;
  const generator = new PatternGenerator();
  const stair = new Staircase(1);

  const run = { score: 0, round: 0, streak: 0, bestStreak: 0, perfect: 0, peak: 0, topLevel: 1, activeMs: 0 };
  let phase = 'idle'; // ready | show | input | feedback | paused | done
  let cfg = stair.config;
  let pattern = [];
  let picks = new Set();
  let tiles = [];
  let gridKey = '';
  let phaseStartedAt = 0;

  const cue = h('.cue');
  const timerFill = h('i');
  const timer = h('.gr__timer', timerFill);
  const grid = h('.gr__grid');
  const dots = h('.gr__dots');
  stage.append(h('.gr', cue, timer, grid, dots));

  ctx.setStats([
    { label: 'Score', value: 0 },
    { label: 'Level', value: 1 },
    { label: 'Round', value: `1/${SESSION.targetRounds}` },
  ]);

  function buildGrid() {
    const key = `${cfg.rows}x${cfg.cols}`;
    if (key !== gridKey) {
      gridKey = key;
      grid.style.setProperty('--n', cfg.cols);
      grid.replaceChildren();
      tiles = Array.from({ length: cfg.rows * cfg.cols }, (_, i) => {
        const tile = h('button.gr__tile', { 'aria-label': `Tile ${i + 1}`, onpointerdown: (e) => (e.preventDefault(), onTile(i)) });
        grid.append(tile);
        return tile;
      });
      grid.classList.remove('is-swapping');
      void grid.offsetWidth;
      grid.classList.add('is-swapping');
    } else {
      tiles.forEach((t) => (t.className = 'gr__tile'));
    }
  }

  function drawDots() {
    dots.replaceChildren(...Array.from({ length: cfg.load }, (_, i) => h(`i${i < picks.size ? '.on' : ''}`)));
  }

  function setTimer(ms) {
    timer.classList.toggle('is-on', ms > 0);
    timerFill.getAnimations().forEach((a) => a.cancel());
    if (ms > 0) timerFill.animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }], { duration: ms, easing: 'linear', fill: 'forwards' });
  }

  function beginRound(delay = run.round === 0 ? TIMING.readyFirst : TIMING.ready) {
    cfg = stair.config;
    run.topLevel = Math.max(run.topLevel, cfg.level);
    pattern = generator.generate({ ...cfg, seed: hashSeed(`${seed}:${run.round}`) });
    picks = new Set();
    buildGrid();
    drawDots();
    grid.classList.remove('is-input');
    phase = 'ready';
    cue.textContent = 'Watch the pattern';
    ctx.stat(1, cfg.level);
    ctx.stat(2, `${run.round + 1}/${SESSION.targetRounds}`);
    setTimer(0);
    ctx.life.after(delay, showPattern);
  }

  function showPattern() {
    phase = 'show';
    phaseStartedAt = performance.now();
    pattern.forEach((i) => tiles[i].classList.add('is-lit'));
    sfx.chord([523, 784], { dur: 0.22, gain: 0.035 });
    haptic.light();
    setTimer(cfg.durationMs);
    ctx.life.after(cfg.durationMs, startInput);
  }

  function startInput() {
    run.activeMs += performance.now() - phaseStartedAt;
    phase = 'input';
    phaseStartedAt = performance.now();
    tiles.forEach((t) => t.classList.remove('is-lit'));
    grid.classList.add('is-input');
    setTimer(0);
    cue.textContent = `Tap the ${cfg.load} tiles you remember`;
  }

  function onTile(i) {
    if (phase !== 'input' || ctx.paused) return;
    if (picks.has(i)) {
      picks.delete(i);
      tiles[i].classList.remove('is-picked');
      sfx.tap();
    } else {
      picks.add(i);
      tiles[i].classList.add('is-picked');
      sfx.select(picks.size - 1);
    }
    haptic.light();
    drawDots();
    if (picks.size === cfg.load) evaluate();
  }

  function evaluate() {
    run.activeMs += performance.now() - phaseStartedAt;
    phase = 'feedback';
    grid.classList.remove('is-input');
    const target = new Set(pattern);
    let correct = 0;
    for (const i of picks) {
      tiles[i].classList.remove('is-picked');
      if (target.has(i)) {
        correct++;
        tiles[i].classList.add('is-right');
      } else tiles[i].classList.add('is-wrong');
    }
    for (const i of pattern) if (!picks.has(i)) tiles[i].classList.add('is-missed');

    const perfect = correct === cfg.load;
    run.streak = perfect ? run.streak + 1 : 0;
    run.bestStreak = Math.max(run.bestStreak, run.streak);
    if (perfect) {
      run.perfect++;
      run.peak = Math.max(run.peak, cfg.load);
    }
    const points = scoreRound({ level: cfg.level, load: cfg.load, correctCount: correct, perfect, streakAfter: run.streak });
    run.score += points;
    ctx.stat(0, fmtNum(run.score), { bump: points > 0 });

    const r = grid.getBoundingClientRect();
    if (points > 0) ctx.floatText(r.left + r.width / 2, r.top - 6, `+${points}`);

    if (perfect) {
      cue.textContent = run.streak >= 3 ? `Perfect, ${run.streak} in a row` : 'Perfect';
      sfx.good();
      haptic.success();
      ctx.burst(r.left + r.width / 2, r.top + r.height / 2, { count: 8, spread: r.width * 0.45 });
    } else {
      cue.textContent = cfg.load - correct === 1 ? 'So close, one away' : `${correct} of ${cfg.load}`;
      sfx.bad();
      haptic.error();
    }

    const { changed } = stair.record({ perfect, correctCount: correct, load: cfg.load });
    run.round++;

    ctx.life.after(perfect ? TIMING.feedbackPerfect : TIMING.feedbackMiss, () => {
      const done = run.round >= SESSION.targetRounds || (run.round >= SESSION.minRounds && run.activeMs >= SESSION.softLimitMs);
      if (done) return finish();
      if (changed > 0) {
        ctx.toast(`Level ${stair.level}`, 'good', 1100);
        sfx.sparkle();
      } else if (changed < 0) ctx.toast('Easing off a little', '', 1100);
      beginRound(TIMING.transition + (changed ? 500 : 0));
    });
  }

  function finish() {
    phase = 'done';
    const profile = { ...PROFILE, ...store.get('profile', {}) };
    const best = run.score > profile.bestScore;
    store.set('profile', {
      bestScore: Math.max(profile.bestScore, run.score),
      bestPeak: Math.max(profile.bestPeak, run.peak),
      bestStreak: Math.max(profile.bestStreak, run.bestStreak),
      topLevel: Math.max(profile.topLevel, run.topLevel),
      sessions: profile.sessions + 1,
    });
    const rate = run.perfect / Math.max(1, run.round);
    ctx.finish({
      sparkles: rate >= 0.75 ? 3 : rate >= 0.5 ? 2 : run.perfect > 0 ? 1 : 0,
      score: run.score,
      best: best && run.score > 0,
      pills: [
        { label: 'Memory peak', value: run.peak ? `${run.peak} tiles` : '0' },
        { label: 'Best streak', value: run.bestStreak },
        { label: 'Top level', value: run.topLevel },
      ],
      note: `${run.perfect} of ${run.round} patterns recalled perfectly.`,
    });
  }

  beginRound();
  ctx.expose({ pattern: () => [...pattern], phase: () => phase, tap: onTile, run });

  return {
    inProgress: () => phase !== 'done' && run.round > 0,
    pause() {
      if (phase === 'done') return;
      ctx.life.clearTimers();
      if (phase === 'show' || phase === 'input') {
        // hide the pattern so a pause cannot be used to study it
        tiles.forEach((t) => (t.className = 'gr__tile'));
        setTimer(0);
        picks = new Set();
        drawDots();
      }
      phase = phase === 'feedback' ? 'feedback-paused' : 'paused';
    },
    resume() {
      if (phase === 'feedback-paused') {
        if (run.round >= SESSION.targetRounds) return finish();
        return beginRound(TIMING.resume);
      }
      if (phase !== 'paused') return;
      // same round, same pattern, shown again from the start
      phase = 'ready';
      grid.classList.remove('is-input');
      cue.textContent = 'Watch the pattern';
      ctx.life.after(TIMING.resume, showPattern);
    },
    destroy() {},
  };
}

export default {
  id: 'grid-recall',
  name: 'Grid Recall',
  tagline: 'A sparkly memory challenge',
  accent: '#9b7bff',
  glyph: glyphs['grid-recall'],
  howTo: [
    { title: 'Watch', text: 'A few tiles light up for a moment. Take a picture of them in your head.' },
    { title: 'Rebuild', text: 'When they go dark, tap the same tiles. The order does not matter.' },
    { title: 'Grow', text: 'Get it right and the grid grows. Miss a few and it eases off.' },
  ],
  lobby(store) {
    const p = { ...PROFILE, ...store.get('profile', {}) };
    return {
      stats: p.sessions
        ? [
            { label: 'Best score', value: fmtNum(p.bestScore) },
            { label: 'Memory peak', value: `${p.bestPeak} tiles` },
            { label: 'Top level', value: p.topLevel },
          ]
        : [],
    };
  },
  summary(store) {
    const p = { ...PROFILE, ...store.get('profile', {}) };
    return { best: p.bestScore ? fmtNum(p.bestScore) : null, detail: p.sessions ? `Memory peak ${p.bestPeak} tiles` : null };
  },
  mount,
};
