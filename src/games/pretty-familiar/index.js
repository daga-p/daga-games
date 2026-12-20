import './style.css';
import { h, html, fmtNum } from '../../kit/dom.js';
import { glyphs } from '../glyphs.js';
import { Engine, PHASE, TIMING, LEVELS, useStorage, loadProfile } from './engine.js';
import { ART, DEFS, VIEWBOX } from './art.js';

const PROFILE_KEY = 'profile-json';

/** The engine keeps its profile as one JSON string; park it in the app store. */
function bindStorage(store) {
  useStorage({
    getItem: () => store.get(PROFILE_KEY, null),
    setItem: (_key, value) => store.set(PROFILE_KEY, value),
  });
}

function ensureDefs() {
  if (!document.getElementById('pf-defs')) {
    const holder = html(DEFS);
    holder.id = 'pf-defs';
    document.body.append(holder);
  }
}

const artSVG = (id) => `<svg viewBox="${VIEWBOX}" aria-hidden="true">${ART[id] || ''}</svg>`;

/** Two columns up to eight objects, three after that. */
const layout = (n) => {
  const cols = n <= 8 ? 2 : 3;
  return { cols, rows: Math.ceil(n / cols) };
};

function mount(ctx) {
  const { stage, sfx, haptic, store } = ctx;
  bindStorage(store);
  ensureDefs();

  const engine = new Engine({ hearts: false });
  let finished = false;
  let gridEl = null;
  let tileEls = new Map();
  let lastScore = 0;

  const cue = h('.cue');
  const barFill = h('i');
  const bar = h('.pf__bar', barFill);
  const field = h('.pf__field');
  stage.append(h('.pf', cue, bar, field));

  ctx.setStats([
    { label: 'Score', value: 0 },
    { label: 'Streak', value: 0 },
    { label: 'In your bag', value: 0 },
  ]);

  function setBar(ms) {
    bar.classList.toggle('is-on', ms > 0);
    barFill.getAnimations().forEach((a) => a.cancel());
    if (ms > 0) barFill.animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }], { duration: ms, easing: 'linear', fill: 'forwards' });
  }

  function buildGrid(items, { tappable }) {
    const { cols, rows } = layout(items.length);
    const box = field.getBoundingClientRect();
    const gap = items.length > 9 ? 8 : 12;
    const size = Math.floor(Math.min((box.width - gap * (cols - 1)) / cols, (box.height - gap * (rows - 1)) / rows, 168));
    tileEls = new Map();
    gridEl = h('.pf__grid', { style: { '--cols': cols, '--size': `${size}px`, '--gap': `${gap}px` } });
    items.forEach((item, i) => {
      const tile = h(`${tappable ? 'button' : 'div'}.pf__tile${tappable ? '' : '.is-bagged'}`, {
        style: { '--i': i },
        'aria-label': item.displayName,
        html: artSVG(item.objectId),
        onpointerdown: tappable ? (e) => (e.preventDefault(), onTap(item.objectId)) : null,
      });
      tileEls.set(item.objectId, tile);
      gridEl.append(tile);
    });
    field.replaceChildren(gridEl);
  }

  function showCard(title, sub) {
    gridEl = null;
    field.replaceChildren(h('.pf__card', h('.pf__card-title.t-display', title), sub && h('.pf__card-sub', sub)));
  }

  function onTap(objectId) {
    if (ctx.paused) return;
    engine.tap(objectId);
  }

  function showFeedback(snap) {
    const fb = snap.feedback;
    setBar(0);
    gridEl?.classList.remove('is-armed');
    const newTile = tileEls.get(fb.newObjectId);
    tileEls.forEach((tile, id) => {
      if (id === fb.newObjectId) tile.classList.add('is-new');
      else if (id === fb.tappedObjectId) tile.classList.add('is-wrong');
      else tile.classList.add('is-dim');
    });
    cue.textContent = fb.isTimeout ? 'Time’s up' : fb.correct ? 'New find' : 'Already in your bag';
    if (fb.correct) {
      sfx.pop(Math.min(snap.streak, 8));
      haptic.medium();
      if (newTile) {
        ctx.burstFrom(newTile, { count: 9, spread: 60 });
        const r = newTile.getBoundingClientRect();
        if (fb.points) ctx.floatText(r.left + r.width / 2, r.top, `+${fb.points}`);
      }
      if (snap.milestone) {
        sfx.sparkle();
        ctx.toast(`${snap.streak} in a row`, 'good', 1000);
      }
    } else {
      sfx.bad();
      haptic.error();
    }
  }

  function showResults(snap) {
    if (finished) return;
    finished = true;
    const m = snap.results.metrics;
    const acc = m.overallAccuracy || 0;
    const level = LEVELS[Math.max(1, m.highestLevel) - 1];
    ctx.finish({
      sparkles: acc >= 0.9 ? 3 : acc >= 0.75 ? 2 : acc >= 0.5 ? 1 : 0,
      score: m.totalScore,
      best: snap.results.records.score && m.totalScore > 0,
      pills: [
        { label: 'Accuracy', value: `${Math.round(acc * 100)}%` },
        { label: 'Best streak', value: m.longestStreak },
        { label: 'In your bag', value: m.objectsCollected },
      ],
      note: `You reached ${level.name}, with ${level.gridSize} things to scan at once.`,
    });
  }

  /** Every engine change lands here: draw the phase and set its timer. */
  function onChange() {
    if (finished) return;
    const snap = engine.snapshot();
    ctx.life.clearTimers();

    if (snap.score !== lastScore) {
      ctx.stat(0, fmtNum(snap.score), { bump: true });
      lastScore = snap.score;
    }
    ctx.stat(1, snap.streak, { hot: snap.streak >= 5 });
    ctx.stat(2, snap.collectionSize);
    ctx.setSub(snap.levelName ? `${snap.levelName}, level ${snap.level}` : '');

    switch (snap.phase) {
      case PHASE.ROUND_TRANSITION: {
        const t = snap.transition || {};
        cue.textContent = '';
        setBar(0);
        const title = t.kind === 'levelUp' ? snap.levelName : t.title;
        const sub = t.kind === 'levelUp' ? `Level ${snap.level}. ${t.sub}` : t.sub;
        showCard(title, sub);
        if (t.kind === 'levelUp') {
          sfx.sparkle();
          haptic.success();
        } else sfx.start();
        ctx.life.after(TIMING.transitionMs, () => engine.endTransition());
        break;
      }
      case PHASE.COLLECTION_REVEAL:
        cue.textContent = 'These are already in your bag';
        buildGrid(snap.reveal, { tappable: false });
        setBar(TIMING.revealMs);
        sfx.chord([523, 659, 784], { dur: 0.3, gain: 0.03, stagger: 0.08 });
        ctx.life.after(TIMING.revealMs, () => engine.endReveal());
        break;
      case PHASE.OBJECT_ENTER:
        cue.textContent = 'Which one is new?';
        setBar(0);
        buildGrid(snap.round.tiles, { tappable: true });
        ctx.life.after(TIMING.enterMs + Math.min(260, snap.round.gridSize * 26), () => engine.arm());
        break;
      case PHASE.AWAITING_RESPONSE:
        gridEl?.classList.add('is-armed');
        setBar(snap.round.deadlineMs);
        ctx.life.after(snap.round.deadlineMs, () => engine.timeout());
        break;
      case PHASE.FEEDBACK:
        showFeedback(snap);
        ctx.life.after(snap.feedback.correct ? TIMING.feedbackCorrectMs : TIMING.feedbackWrongMs, () => engine.endFeedback());
        break;
      case PHASE.OBJECT_EXIT:
        gridEl?.classList.add('is-leaving');
        ctx.life.after(TIMING.exitMs, () => engine.endExit());
        break;
      case PHASE.RESULTS:
        showResults(snap);
        break;
      default:
        break;
    }
  }

  ctx.expose({ engine });
  const unsubscribe = engine.subscribe(onChange);
  engine.beginSession({ practice: false });

  return {
    inProgress: () => !finished && engine.snapshot().roundNo > 0,
    pause() {
      ctx.life.clearTimers();
      setBar(0);
      // hide the round so a pause cannot be used to study it
      if ([PHASE.OBJECT_ENTER, PHASE.AWAITING_RESPONSE].includes(engine.snapshot().phase)) field.replaceChildren();
      engine.pause();
    },
    resume() {
      engine.resume();
    },
    destroy() {
      unsubscribe();
    },
  };
}

function profileOf(store) {
  bindStorage(store);
  return loadProfile();
}

export default {
  id: 'pretty-familiar',
  name: 'Pretty Familiar',
  tagline: 'Spot what is new',
  accent: '#ffc062',
  glyph: glyphs['pretty-familiar'],
  howTo: [
    { title: 'Meet your bag', text: 'You start with a few pretty things. Everything you see goes in your bag.' },
    { title: 'Find the new one', text: 'Each round shows a handful of things. Tap the only one you have not seen before.' },
    { title: 'Mind the twins', text: 'The bag fills up and lookalikes sneak in. Be quick, the bar is your timer.' },
  ],
  lobby(store) {
    const p = profileOf(store);
    return {
      stats: p.gamesPlayed
        ? [
            { label: 'Best score', value: fmtNum(p.bestScore) },
            { label: 'Best streak', value: p.longestStreak },
            { label: 'Top level', value: LEVELS[Math.max(1, p.highestLevel) - 1].name },
          ]
        : [],
    };
  },
  summary(store) {
    const p = profileOf(store);
    return {
      best: p.bestScore ? fmtNum(p.bestScore) : null,
      detail: p.gamesPlayed ? `Reached ${LEVELS[Math.max(1, p.highestLevel) - 1].name}` : null,
    };
  },
  mount,
};
