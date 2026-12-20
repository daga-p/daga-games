import './style.css';
import { h, html, fmtClock } from '../../kit/dom.js';
import { icons } from '../../kit/icons.js';
import { startGame } from '../../kit/shell.js';
import { glyphs } from '../glyphs.js';
import { createPinkExpress } from './engine.js';

const ACCENT = '#ff8fb8';
const PROFILE = { best: 0, bestLevel: 0, bestAcc: 0, bestStreak: 0, bestPlanning: 0, trains: 0, runs: 0, sessions: [], seenTutorial: false };
const loadProfile = (store) => ({ ...PROFILE, ...store.get('profile', {}) });

const LAYERS = ['world', 'station', 'track', 'switch', 'train', 'fx', 'hit'];

/** The diorama: a 100 by 170 portrait map. The renderer fills each layer. */
const STAGE = `<svg class="px__stage" viewBox="0 0 100 170" preserveAspectRatio="xMidYMid meet" role="img"
  aria-label="A miniature pink railway with little trains, track switches and themed stations">
  <defs>
    <linearGradient id="px-gMeadow" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--grass-1)"/><stop offset="1" stop-color="var(--grass-2)"/></linearGradient>
    <radialGradient id="px-gGlow" cx="50%" cy="18%" r="70%"><stop offset="0" stop-color="var(--sky-top)" stop-opacity=".85"/><stop offset="1" stop-color="var(--sky-top)" stop-opacity="0"/></radialGradient>
    <linearGradient id="px-gWater" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--water-lite)"/><stop offset="1" stop-color="var(--water)"/></linearGradient>
    <clipPath id="px-clipMeadow"><rect x="1" y="1" width="98" height="168" rx="10"/></clipPath>
  </defs>
  ${LAYERS.map((name) => `<g data-layer="${name}"></g>`).join('')}
</svg>`;

function mount(ctx) {
  const { stage, store, sfx, haptic } = ctx;

  const svg = html(STAGE);
  const measure = html('<svg class="px__measure" width="0" height="0" aria-hidden="true"></svg>');
  const banner = h('.px__banner', { 'aria-live': 'polite' });
  const streakChip = h('.px__streak');
  const coach = h('.px__coach', { role: 'status' });
  const skipBtn = h('button.px__skip', { type: 'button', onclick: () => px.Tutorial.finish() }, 'Skip the lesson');
  stage.append(h('.px', h('.px__wrap', svg, banner, streakChip, coach, skipBtn), measure));

  const layer = (name) => svg.querySelector(`[data-layer="${name}"]`);
  const dom = {
    stage: svg,
    measure,
    clipRect: svg.querySelector('clipPath rect'),
    worldLayer: layer('world'),
    stationLayer: layer('station'),
    trackLayer: layer('track'),
    switchLayer: layer('switch'),
    trainLayer: layer('train'),
    fxLayer: layer('fx'),
    hitLayer: layer('hit'),
  };

  const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let last = { score: -1, level: -1, second: -1 };
  let done = false;

  const showBanner = (main, sub, mini) => {
    banner.className = `px__banner${mini ? ' px__banner--mini' : ''}`;
    banner.innerHTML = `${main}<span>${sub}</span>`;
    void banner.offsetWidth;
    banner.classList.add('is-on');
  };

  /** The original game's sounds, played through the shared synth so the app's sound switch rules them. */
  const Sfx = {
    pop: () => sfx.tone({ freq: 760, to: 430, dur: 0.13, type: 'sine', gain: 0.055 }),
    click() {
      sfx.tone({ freq: 1180, to: 880, dur: 0.05, type: 'square', gain: 0.028 });
      sfx.tone({ freq: 520, to: 420, dur: 0.07, type: 'triangle', gain: 0.03, delay: 0.01 });
      haptic.light();
    },
    locked() {
      sfx.tone({ freq: 240, to: 200, dur: 0.1, type: 'triangle', gain: 0.03 });
      haptic.select();
    },
    chime() {
      [1046.5, 1318.5, 1568].forEach((f, i) => sfx.tone({ freq: f, dur: 0.28, type: 'sine', gain: 0.042, delay: i * 0.055 }));
      haptic.medium();
    },
    rich() {
      [784, 1046.5, 1318.5, 1568, 2093].forEach((f, i) => sfx.tone({ freq: f, dur: 0.4, type: 'sine', gain: 0.04, delay: i * 0.06 }));
      haptic.success();
    },
    oops() {
      sfx.tone({ freq: 330, to: 180, dur: 0.22, type: 'sine', gain: 0.045 });
      haptic.warning();
    },
  };

  const Store = {
    get: () => loadProfile(store),
    save: (p) => store.set('profile', p),
  };

  const UI = {
    syncHud(bump) {
      const E = px.Engine;
      if (E.score !== last.score) {
        ctx.stat(0, E.score.toLocaleString('en-US'), { bump: !!bump });
        last.score = E.score;
      }
      if (E.level !== last.level) {
        ctx.stat(2, E.level, { bump: last.level > 0 });
        last.level = E.level;
      }
      ctx.setSub(E.mode === 'tutorial' ? 'A quick lesson' : E.net?.label || '');
    },
    tick() {
      const E = px.Engine;
      const left = E.mode === 'tutorial' ? px.SESSION_LENGTH : Math.max(0, Math.ceil(px.SESSION_LENGTH - E.sessionT));
      if (left === last.second) return;
      last.second = left;
      ctx.stat(1, fmtClock(left), { alarm: left <= 10 });
      if (left <= 5 && left > 0 && E.state === 'PLAYING') sfx.tick();
    },
    streak(n) {
      if (n >= 3) {
        streakChip.textContent = `Perfect × ${n}`;
        streakChip.classList.add('is-on');
      } else streakChip.classList.remove('is-on');
    },
    banner: (level, label) => showBanner(`Level ${level}`, label, false),
    milestone: (n) => showBanner(`${n} perfect`, n >= 20 ? 'Queen of the line' : n >= 10 ? 'Flawless' : 'Keep going', true),
    coach(text) {
      if (text) {
        coach.innerHTML = text;
        coach.classList.add('is-on');
      } else coach.classList.remove('is-on');
    },
    skip: (on) => skipBtn.classList.toggle('is-on', !!on),
    readyGo() {
      const E = px.Engine;
      E.state = 'READY';
      showBanner('All aboard', 'Pink Dreamland Line', true);
      sfx.start();
      ctx.life.after(900, () => {
        if (E.state === 'READY') {
          E.state = 'PLAYING';
          E.spawnIn = 0.4;
        }
      });
    },
    // The app's own pause sheet covers these two.
    showPause() {},
    hideOverlay() {},
    showResults() {
      if (done) return;
      done = true;
      const E = px.Engine;
      const m = E.rec.metrics();
      const p = Store.get();
      const isBest = p.runs > 0 && E.score > p.best;
      p.best = Math.max(p.best, E.score);
      p.bestLevel = Math.max(p.bestLevel, E.level);
      p.bestAcc = Math.max(p.bestAcc, m.accuracy);
      p.bestStreak = Math.max(p.bestStreak, E.bestStreak);
      p.bestPlanning = Math.max(p.bestPlanning, m.planning);
      p.trains += m.delivered;
      p.runs += 1;
      p.sessions = p.sessions
        .concat([{ score: E.score, level: E.level, delivered: m.delivered, accuracy: Math.round(m.accuracy * 100) / 100, streak: E.bestStreak, at: Date.now() }])
        .slice(-12);
      Store.save(p);

      const s = E.score;
      ctx.finish({
        sparkles: s >= 6000 ? 3 : s >= 3000 ? 2 : s > 0 ? 1 : 0,
        title: s >= 9000 ? 'Stationmaster' : s >= 6000 ? 'Glorious run' : s >= 3500 ? 'Sweetly done' : s >= 1500 ? 'Nice line work' : 'All aboard again?',
        score: s,
        best: isBest,
        pills: [
          { label: 'Trains home', value: m.delivered },
          { label: 'Accuracy', value: `${Math.round(m.accuracy * 100)}%` },
          { label: 'Perfect streak', value: E.bestStreak },
          { label: 'Planning', value: `${Math.round(m.planning * 100)}%` },
          { label: 'Top level', value: E.level },
          { label: 'Switch care', value: `${Math.round(m.switchEfficiency * 100)}%` },
        ],
        note:
          m.maxConcurrent >= 3
            ? `Your busiest moment had ${m.maxConcurrent} trains running at once. Setting a junction early earns a planning bonus.`
            : 'Setting a junction early, before the train gets close, earns a planning bonus.',
        again: { label: 'Run the line again', onTap: () => ctx.restart({ tutorial: false }) },
      });
    },
  };

  const px = createPinkExpress({ dom, UI, Sfx, Store, reduced });
  const E = px.Engine;

  ctx.setStats([
    { label: 'Score', value: 0 },
    { label: 'Time', value: fmtClock(px.SESSION_LENGTH) },
    { label: 'Level', value: 1 },
  ]);

  const lesson = ctx.opts.tutorial ?? !Store.get().seenTutorial;
  E.start(lesson ? 'tutorial' : 'game');

  ctx.expose({ px, E });

  return {
    inProgress: () => !done && E.mode === 'game' && E.sessionT > 2,
    pause: () => E.pause(),
    resume: () => E.resume(),
    destroy() {
      E.stop();
      if (E._raf) cancelAnimationFrame(E._raf);
      E._raf = null;
    },
  };
}

const game = {
  id: 'pink-express',
  name: 'Pink Express',
  tagline: 'Send every little train home',
  accent: ACCENT,
  glyph: glyphs['pink-express'],
  leaveNote: 'This run will end here.',
  howTo: [
    { title: 'Match the emblem', text: 'Every train wears an emblem. Its home is the station flying the same one.' },
    { title: 'Tap a junction', text: 'Tapping a junction changes where the rails lead. The golden rail shows the way a train will go.' },
    { title: 'Switch early', text: 'Set the points before a train reaches them. Early switching scores more, and the line gets busier for three minutes.' },
  ],
  lobby(store) {
    const p = loadProfile(store);
    return {
      cta: p.seenTutorial ? 'All aboard' : 'Start with a quick lesson',
      stats: p.runs
        ? [
            { label: 'Best', value: p.best.toLocaleString('en-US') },
            { label: 'Top level', value: p.bestLevel },
            { label: 'Trains home', value: p.trains.toLocaleString('en-US') },
          ]
        : [],
      extra:
        p.seenTutorial &&
        h(
          '.px-lobby',
          h('button.btn.btn--text', { type: 'button', html: icons.info + '<span>Take the 25 second lesson again</span>', onclick: () => startGame(game, { tutorial: true }) }),
        ),
    };
  },
  summary(store) {
    const p = loadProfile(store);
    return { best: p.best ? p.best.toLocaleString('en-US') : null, detail: p.runs ? `Reached level ${p.bestLevel}` : null };
  },
  mount,
};

export default game;
