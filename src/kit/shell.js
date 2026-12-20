// The frame every game plays inside: lobby, top bar, stat pills, tray,
// pause, how-to-play and results. A game only draws its playfield.

import { h, countUp, scope } from './dom.js';
import { icons, sparkleRow } from './icons.js';
import { show } from './nav.js';
import { openSheet, toast, clearToast, sheetOpen, dropAllSheets } from './sheet.js';
import { sfx } from './sound.js';
import { haptic } from './haptics.js';
import { scoped, settings, meta } from './store.js';
import { burst, burstFrom, shower, floatText } from './fx.js';

let openHub = () => {};

/** main.js hands us the way home, so games never import the hub. */
export function setHubOpener(fn) {
  openHub = fn;
}

const PRAISE = ['Good try', 'Lovely work', 'Sparkling', 'Pure magic'];

function press(fn) {
  return () => {
    sfx.tap();
    haptic.light();
    fn();
  };
}

// ── lobby ───────────────────────────────────────────────────────────

export function openLobby(game, { back = false } = {}) {
  const store = scoped(game.id);
  const info = game.lobby ? game.lobby(store) : {};
  const levels = info.levels || null;
  let level = levels ? levels.current : undefined;

  const playBtn = h('button.btn.btn--primary.btn--block', { onclick: press(() => startGame(game, { level })) });
  const setPlayLabel = () => {
    const label = levels ? levels.cta?.(level) || `Play level ${level}` : info.cta || 'Play';
    playBtn.innerHTML = icons.play + `<span>${label}</span>`;
  };
  setPlayLabel();

  let picker = null;
  if (levels && levels.style === 'list') {
    picker = h(
      '.lv-list',
      levels.items.map((item) => {
        const locked = item.id > levels.unlocked;
        return h(
          'button.lv-row',
          {
            'aria-pressed': String(item.id === level),
            disabled: locked,
            onclick: () => {
              level = item.id;
              sfx.select(item.id);
              haptic.select();
              picker.querySelectorAll('.lv-row').forEach((b, i) => b.setAttribute('aria-pressed', String(levels.items[i].id === level)));
              setPlayLabel();
            },
          },
          h('span.lv-row__n.t-num', String(item.id)),
          h('span.lv-row__text', h('span.lv-row__title', item.label), h('span.lv-row__sub', locked ? item.lockedHint || 'Finish the level before to unlock' : item.blurb)),
          h('span.lv-row__end', { html: locked ? icons.lock : item.best ? `<span class="t-num">${item.best}</span>` : '' }),
        );
      }),
    );
  } else if (levels) {
    picker = h(
      '.lv-grid',
      Array.from({ length: levels.count }, (_, i) => {
        const n = i + 1;
        const locked = n > levels.unlocked;
        const got = levels.sparkles?.[n] || 0;
        return h(
          'button.lv',
          {
            'aria-pressed': String(n === level),
            'aria-label': `Level ${n}${locked ? ', locked' : ''}`,
            disabled: locked,
            class: got ? 'is-done' : '',
            onclick: () => {
              level = n;
              sfx.select(n % 8);
              haptic.select();
              picker.querySelectorAll('.lv').forEach((b, j) => b.setAttribute('aria-pressed', String(j + 1 === level)));
              setPlayLabel();
            },
          },
          locked ? h('span.lv__lock', { html: icons.lock }) : h('span.lv__n.t-num', String(n)),
          !locked && h('span.lv__dots', { html: [0, 1, 2].map((k) => `<i class="${k < got ? 'on' : ''}"></i>`).join('') }),
        );
      }),
    );
  }

  const stats = (info.stats || []).filter((st) => st && st.value != null);

  const el = h(
    '.screen.lobby',
    { style: { '--accent': game.accent } },
    h(
      '.col',
      h(
        'header.topbar',
        h('button.icon-btn', { 'aria-label': 'Back to all games', html: icons.back, onclick: press(() => openHub({ back: true })) }),
        h('.topbar__mid'),
        h('button.icon-btn', { 'aria-label': 'How to play', html: icons.info, onclick: press(() => openHowTo(game)) }),
      ),
      h(
        '.lobby__body.scroll',
        h('.lobby__art', { html: game.glyph }),
        h('h1.lobby__name.t-display', game.name),
        h('p.lobby__tag', game.tagline),
        stats.length > 0 &&
          h(
            '.lobby__stats',
            stats.map((st) => h('.pill', h('span.pill__label', st.label), h('span.pill__value', String(st.value)))),
          ),
        picker && h('.lobby__levels', levels.title && h('h2.lobby__h.t-title', levels.title), picker),
        info.extra || null,
      ),
      h('.lobby__foot', playBtn),
    ),
  );

  show({ el, accent: game.accent }, { back });

  // bring the chosen level into view
  if (picker) requestAnimationFrame(() => picker.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: 'nearest' }));
}

// ── how to play ─────────────────────────────────────────────────────

export function openHowTo(game, { onClose, cta = 'Got it' } = {}) {
  return openSheet({
    title: 'How to play',
    sub: game.name,
    accent: game.accent,
    body: h(
      '.steps',
      game.howTo.map((step, i) =>
        h('.step', h('.step__n', String(i + 1)), h('div', h('.step__title', step.title), h('.step__text', step.text))),
      ),
    ),
    actions: [{ label: cta, kind: 'primary' }],
    onClose,
  });
}

// ── the game screen ─────────────────────────────────────────────────

export function startGame(game, opts = {}) {
  const store = scoped(game.id);
  meta.touch(game.id);

  let controller = null;
  let life = scope();
  let paused = false;
  let finished = false;
  let gone = false;
  let sheet = null;
  let pills = [];
  let trayItems = new Map();
  let currentOpts = opts;

  const nameEl = h('.topbar__name.t-title', game.name);
  const subEl = h('.topbar__sub');
  const statsEl = h('.stats');
  const stageEl = h('main.stage');
  const trayEl = h('footer.tray', { hidden: true });
  const resultsEl = h('.results', { hidden: true });
  const pauseBtn = h('button.icon-btn', { 'aria-label': 'Pause', html: icons.pause, onclick: press(() => pause()) });

  const el = h(
    '.screen.game',
    { style: { '--accent': game.accent }, dataset: { game: game.id } },
    h(
      '.col',
      h(
        'header.topbar',
        h('button.icon-btn', { 'aria-label': 'Leave game', html: icons.back, onclick: press(() => leave()) }),
        h('.topbar__mid', nameEl, subEl),
        pauseBtn,
      ),
      statsEl,
      stageEl,
      trayEl,
    ),
    resultsEl,
  );

  // what a game is handed
  const ctx = {
    game,
    store,
    stage: stageEl,
    sfx,
    haptic,
    get opts() {
      return currentOpts;
    },
    get level() {
      return currentOpts.level;
    },
    get life() {
      return life;
    },
    get paused() {
      return paused;
    },

    /** Small line under the game name: "Level 4", "Round 2 of 3". */
    setSub(text) {
      subEl.textContent = text || '';
    },

    /** Define the stat pills (up to three): [{ label, value }] */
    setStats(list) {
      statsEl.replaceChildren();
      pills = list.map((st) => {
        const value = h('span.pill__value', String(st.value ?? ''));
        const label = h('span.pill__label', st.label);
        const pill = h('.pill', label, value);
        statsEl.append(pill);
        return { pill, value, label };
      });
    },

    /** Update one pill. flags: { bump, hot, alarm, label } */
    stat(index, value, flags = {}) {
      const p = pills[index];
      if (!p) return;
      const text = String(value);
      if (p.value.textContent !== text) {
        p.value.textContent = text;
        if (flags.bump) {
          p.pill.classList.remove('is-bumped');
          void p.pill.offsetWidth;
          p.pill.classList.add('is-bumped');
        }
      }
      if (flags.label) p.label.textContent = flags.label;
      if ('hot' in flags) p.pill.classList.toggle('is-hot', !!flags.hot);
      if ('alarm' in flags) p.pill.classList.toggle('is-alarm', !!flags.alarm);
    },

    /** Define the bottom tray: [{ id, icon, label, onTap, disabled, badge }] */
    setTray(items) {
      trayEl.replaceChildren();
      trayItems = new Map();
      trayEl.hidden = !items || items.length === 0;
      (items || []).forEach((item) => {
        const badge = h('span.tray__badge', { hidden: item.badge == null }, item.badge != null ? String(item.badge) : '');
        const label = h('span.tray__label', item.label);
        const btn = h(
          'button.tray__btn',
          {
            disabled: !!item.disabled,
            class: item.active ? 'is-active' : '',
            onclick: () => {
              if (paused || finished) return;
              item.onTap?.();
            },
          },
          h('span.tray__icon', { html: item.icon }, badge),
          label,
        );
        trayEl.append(btn);
        trayItems.set(item.id, { btn, badge, label, icon: btn.querySelector('.tray__icon') });
      });
    },

    /** Patch one tray button: { disabled, badge, label, active, pulse } */
    tray(id, patch = {}) {
      const t = trayItems.get(id);
      if (!t) return;
      if ('disabled' in patch) t.btn.disabled = !!patch.disabled;
      if ('label' in patch) t.label.textContent = patch.label;
      if ('active' in patch) t.btn.classList.toggle('is-active', !!patch.active);
      if ('pulse' in patch) t.btn.classList.toggle('is-pulsing', !!patch.pulse);
      if ('badge' in patch) {
        t.badge.hidden = patch.badge == null;
        t.badge.textContent = patch.badge == null ? '' : String(patch.badge);
      }
    },

    /** Test hook: automated play-throughs read game state from here. */
    expose(api) {
      if (window.__DG_TEST__) window.__game = api;
    },

    toast,
    burst,
    burstFrom,
    floatText: (x, y, text, color = game.accent) => floatText(x, y, text, color),
    shower,

    /** Show or hide the pause button (hide it where pausing makes no sense). */
    allowPause(yes) {
      pauseBtn.style.visibility = yes ? '' : 'hidden';
    },

    /** End of a run. See showResults for the fields. */
    finish(result) {
      showResults(result);
    },

    /** Start over, optionally on another level. */
    restart(nextOpts) {
      mount({ ...currentOpts, ...(nextOpts || {}) });
    },

    exit() {
      teardown();
      openLobby(game, { back: true });
    },
  };

  function mount(nextOpts) {
    if (gone) return;
    controller?.destroy?.();
    life.destroy();
    life = scope();
    clearToast();
    currentOpts = nextOpts;
    paused = false;
    finished = false;
    resultsEl.hidden = true;
    resultsEl.replaceChildren();
    stageEl.replaceChildren();
    stageEl.className = 'stage';
    ctx.setSub('');
    ctx.setStats([]);
    ctx.setTray([]);
    ctx.allowPause(true);
    controller = game.mount(ctx) || {};
  }

  function teardown() {
    gone = true;
    controller?.destroy?.();
    controller = null;
    life.destroy();
    sheet = null;
    dropAllSheets();
    clearToast();
    document.removeEventListener('visibilitychange', onVisibility);
    window.removeEventListener('app:background', onVisibility);
  }

  function pause() {
    if (gone || paused || finished || sheet || sheetOpen()) return;
    paused = true;
    controller?.pause?.();
    openPauseSheet();
  }

  function resume() {
    if (!paused) return;
    paused = false;
    controller?.resume?.();
  }

  function leave() {
    if (gone) return;
    if (finished || !controller?.inProgress?.()) {
      ctx.exit();
      return;
    }
    if (sheet || sheetOpen()) return;
    const wasPaused = paused;
    if (!wasPaused) {
      paused = true;
      controller?.pause?.();
    }
    let leaving = false;
    sheet = openSheet({
      title: 'Leave this run?',
      sub: game.leaveNote || 'Your score so far will not be saved.',
      accent: game.accent,
      actions: [
        { label: 'Keep playing', kind: 'primary' },
        {
          label: 'Leave',
          kind: 'glass',
          onTap: () => {
            leaving = true;
          },
        },
      ],
      onClose: () => {
        sheet = null;
        if (leaving) ctx.exit();
        else if (!wasPaused) resume();
      },
    });
  }

  function toggleRow(icon, title, key) {
    const toggle = h('span.toggle', { role: 'switch', 'aria-checked': String(settings.get()[key]) });
    return h(
      'button.row',
      {
        onclick: () => {
          const next = !settings.get()[key];
          settings.set({ [key]: next });
          toggle.setAttribute('aria-checked', String(next));
          if (next) {
            sfx.select(2);
            haptic.medium();
          }
        },
      },
      h('span.row__icon', { html: icon }),
      h('span.row__text', h('span.row__title', title)),
      toggle,
    );
  }

  function openPauseSheet() {
    let after = 'resume';
    sheet = openSheet({
      title: 'Paused',
      sub: 'Take your time. The sparkles will wait.',
      accent: game.accent,
      body: h(
        'div',
        h('.card.pause__toggles', toggleRow(icons.sound, 'Sound', 'sound'), toggleRow(icons.haptic, 'Haptics', 'haptics')),
        h(
          '.pause__pair',
          h('button.btn.btn--glass.btn--sm', {
            html: icons.info + '<span>How to play</span>',
            onclick: press(() => {
              after = 'howto';
              sheet.close();
            }),
          }),
          h('button.btn.btn--glass.btn--sm', {
            html: icons.restart + '<span>Restart</span>',
            onclick: press(() => {
              after = 'restart';
              sheet.close();
            }),
          }),
        ),
      ),
      actions: [
        { label: 'Resume', kind: 'primary', icon: icons.play },
        {
          label: 'Exit game',
          kind: 'text',
          onTap: () => {
            after = 'exit';
          },
        },
      ],
      onClose: () => {
        sheet = null;
        if (after === 'exit') {
          teardown();
          openHub({ back: true });
        } else if (after === 'restart') {
          mount(currentOpts);
        } else if (after === 'howto') {
          sheet = openHowTo(game, {
            cta: 'Back to the game',
            onClose: () => {
              sheet = null;
              resume();
            },
          });
        } else resume();
      },
    });
  }

  /**
   * @param {{
   *   sparkles?: number, title?: string, score?: number, scoreLabel?: string, big?: string,
   *   pills?: { label: string, value: string|number }[], best?: boolean, note?: string, won?: boolean,
   *   next?: { label: string, onTap: () => void }, again?: { label?: string, onTap?: () => void }
   * }} r
   */
  function showResults(r) {
    if (finished) return;
    finished = true;
    sheet?.close();
    clearToast();
    const sparkles = Math.max(0, Math.min(3, r.sparkles ?? 0));
    const won = r.won ?? sparkles > 0;
    meta.recordRun(game.id, sparkles);

    const scoreEl = h('.results__score.t-display', r.big != null ? r.big : '0');
    const again = () => (r.again?.onTap ? r.again.onTap() : mount(currentOpts));

    resultsEl.replaceChildren(
      h(
        '.results__inner',
        h('.results__sparkles', { html: sparkleRow(sparkles) }),
        h('h2.results__title.t-display', r.title || PRAISE[sparkles]),
        h('.results__scorewrap', scoreEl, h('.results__scorelabel', r.scoreLabel || (r.big != null ? '' : 'points'))),
        r.best && h('.chip.chip--mane.results__best', { html: icons.sparkle + '<span>New best</span>' }),
        r.pills?.length > 0 &&
          h(
            '.results__pills',
            r.pills.map((p) => h('.pill', h('span.pill__label', p.label), h('span.pill__value', String(p.value)))),
          ),
        r.note && h('p.results__note', r.note),
        h(
          '.results__actions',
          r.next &&
            h('button.btn.btn--primary.btn--block', { html: `<span>${r.next.label}</span>` + icons.forward, onclick: press(() => r.next.onTap()) }),
          h(`button.btn.btn--${r.next ? 'glass' : 'primary'}.btn--block`, {
            html: icons.restart + `<span>${r.again?.label || 'Play again'}</span>`,
            onclick: press(again),
          }),
          h('button.btn.btn--text.btn--block', { onclick: press(() => { teardown(); openHub({ back: true }); }) }, 'All games'),
        ),
      ),
    );
    resultsEl.hidden = false;

    if (r.big == null) countUp(scoreEl, r.score || 0, 900);
    if (won) {
      sfx.win();
      haptic.success();
      if (sparkles >= 2) shower({ count: sparkles === 3 ? 54 : 30 });
    } else {
      sfx.lose();
      haptic.warning();
    }
  }

  // Pause when the app leaves the screen. The page event covers the browser, the
  // 'app:background' event (sent from kit/native.js) covers the iOS app going to the home screen.
  function onVisibility(event) {
    const away = event?.type === 'app:background' || document.visibilityState === 'hidden';
    if (away && !paused && !finished && controller?.inProgress?.()) pause();
  }
  document.addEventListener('visibilitychange', onVisibility);
  window.addEventListener('app:background', onVisibility);

  show({
    el,
    accent: game.accent,
    onLeave() {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('app:background', onVisibility);
    },
  });

  // First visit: explain the game before the clock can start.
  if (!store.get('seenHowTo', false)) {
    store.set('seenHowTo', true);
    sheet = openHowTo(game, {
      cta: 'Let’s play',
      onClose: () => {
        sheet = null;
        mount(opts);
      },
    });
  } else {
    mount(opts);
  }
}
