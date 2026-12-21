// Home. Three tabs: the games, the sparkle jar (stats) and settings.

import { h, fmtNum } from '../kit/dom.js';
import { icons } from '../kit/icons.js';
import { show } from '../kit/nav.js';
import { openLobby } from '../kit/shell.js';
import { openSheet, toast } from '../kit/sheet.js';
import { sfx } from '../kit/sound.js';
import { haptic } from '../kit/haptics.js';
import { scoped, settings, meta, resetAll } from '../kit/store.js';
import { markSVG, unicornSVG } from '../brand/unicorn.js';
import { games, gameById } from '../games/index.js';

const VERSION = '1.0';

// Two wide tiles break the grid so it reads as a collection, not a spreadsheet.
const WIDE = new Set([0, 5]);

let activeTab = 'games';

function greeting() {
  const hr = new Date().getHours();
  if (hr < 5) return 'Up late? The unicorn is too.';
  if (hr < 12) return 'Good morning. Fresh sparkles are out.';
  if (hr < 18) return 'Good afternoon. Time for a cozy round?';
  return 'Good evening. One more game before bed?';
}

function summaryOf(game) {
  try {
    return game.summary?.(scoped(game.id)) || {};
  } catch {
    return {};
  }
}

function tile(game, index) {
  const sum = summaryOf(game);
  const plays = meta.get().plays[game.id] || 0;
  return h(
    `button.tile${WIDE.has(index) ? '.tile--wide' : ''}`,
    {
      style: { '--accent': game.accent },
      onclick: () => {
        sfx.select(index);
        haptic.light();
        openLobby(game);
      },
    },
    h('span.tile__art', { html: game.glyph }),
    h('span.tile__name.t-title', game.name),
    h('span.tile__tag', game.tagline),
    h(
      'span.tile__meta',
      sum.best ? h('span.chip.chip--accent', `Best ${sum.best}`) : plays ? h('span.chip', sum.detail || 'Played') : h('span.chip.chip--accent', 'New'),
    ),
  );
}

function gamesTab(go) {
  const m = meta.get();
  const last = m.last && gameById(m.last);
  const sparkles = meta.totalSparkles();

  return h(
    '.hub__pane',
    h(
      'header.hub__head',
      h('span.hub__mark', { html: markSVG({ size: 58, id: 'hubmark' }) }),
      h('div.hub__titles', h('h1.hub__title.t-display', 'Daga Games'), h('p.hub__hello', greeting())),
      h('button.chip.chip--mane.hub__jar', {
        'aria-label': `${sparkles} ${sparkles === 1 ? 'sparkle' : 'sparkles'} collected. Open the sparkle jar`,
        onclick: () => go('stats'),
        html: icons.sparkle + `<span>${fmtNum(sparkles)}</span>`,
      }),
    ),
    last
      ? h(
          'button.continue',
          {
            style: { '--accent': last.accent },
            onclick: () => {
              sfx.select(3);
              haptic.light();
              openLobby(last);
            },
          },
          h('span.continue__art', { html: last.glyph }),
          h('span.continue__text', h('span.continue__kicker', 'Pick up where you left off'), h('span.continue__name.t-title', last.name), h('span.continue__sub', summaryOf(last).detail || last.tagline)),
          h('span.continue__go', { html: icons.play }),
        )
      : h(
          '.welcome',
          h('p.welcome__text', 'A sparkly little hideout for cozy brain games. Grab a seat on a cloud, pet the unicorn, and press play.'),
        ),
    h('h2.hub__h.t-title', 'All games'),
    h(
      '.tiles',
      games.map((g, i) => tile(g, i)),
    ),
    h('p.hub__foot', 'Made with love and a little bit of unicorn magic'),
  );
}

function statsTab() {
  const m = meta.get();
  const totalPlays = meta.totalPlays();
  const sparkles = meta.totalSparkles();

  return h(
    '.hub__pane',
    h('header.hub__head.hub__head--plain', h('h1.hub__title.t-display', 'Sparkle jar')),
    h(
      '.jar.card',
      h('span.jar__uni', { html: unicornSVG({ size: 92, id: 'jaruni', sparkles: false }) }),
      h(
        'div',
        h('div.jar__num.t-display', fmtNum(sparkles)),
        h('div.jar__label', sparkles === 1 ? 'sparkle collected' : 'sparkles collected'),
        h('div.jar__sub', totalPlays ? `across ${fmtNum(totalPlays)} ${totalPlays === 1 ? 'game' : 'games'} played` : 'Finish a game to earn up to three each time.'),
      ),
    ),
    h('h2.hub__h.t-title', 'Your bests'),
    h(
      '.card.bests',
      games.map((g) => {
        const sum = summaryOf(g);
        const plays = m.plays[g.id] || 0;
        return h(
          'button.row',
          { style: { '--accent': g.accent }, onclick: () => openLobby(g) },
          h('span.bests__art', { html: g.glyph }),
          h('span.row__text', h('span.row__title', g.name), h('span.row__sub', plays ? `${plays} played${sum.detail ? ', ' + sum.detail.toLowerCase() : ''}` : 'Not played yet')),
          h('span.bests__best.t-num', sum.best || ''),
        );
      }),
    ),
  );
}

function settingsTab(rerender) {
  const toggleRow = (icon, title, sub, key) => {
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
      h('span.row__text', h('span.row__title', title), h('span.row__sub', sub)),
      toggle,
    );
  };

  const confirmReset = () => {
    let sure = false;
    openSheet({
      title: 'Start fresh?',
      sub: 'This clears every best score, unlocked level and sparkle on this device. It cannot be undone.',
      actions: [
        { label: 'Keep my progress', kind: 'primary' },
        {
          label: 'Clear everything',
          kind: 'glass',
          onTap: () => {
            sure = true;
          },
        },
      ],
      onClose: async () => {
        if (!sure) return;
        await resetAll();
        toast('Progress cleared');
        rerender();
      },
    });
  };

  return h(
    '.hub__pane',
    h('header.hub__head.hub__head--plain', h('h1.hub__title.t-display', 'Settings')),
    h(
      '.card.settings',
      toggleRow(icons.sound, 'Sound', 'Soft pops and chimes while you play', 'sound'),
      toggleRow(icons.haptic, 'Haptics', 'Little taps you can feel', 'haptics'),
    ),
    h(
      '.card.settings',
      h(
        'button.row',
        { onclick: confirmReset },
        h('span.row__icon.row__icon--bad', { html: icons.trash }),
        h('span.row__text', h('span.row__title', 'Clear progress'), h('span.row__sub', 'Scores, levels and sparkles')),
        h('span.row__chev', { html: icons.forward }),
      ),
    ),
    h(
      '.about',
      h('span', { html: unicornSVG({ size: 120, id: 'aboutuni' }) }),
      h('p.about__name.t-title', 'Daga Games'),
      h('p.about__line', `Version ${VERSION}`),
      h('p.about__line', 'Eight cozy brain games and one very proud unicorn.'),
    ),
  );
}

export function openHub({ back = false, tab } = {}) {
  if (tab) activeTab = tab;

  const body = h('.hub__body.scroll');
  const tabs = [
    { id: 'games', label: 'Games', icon: icons.games },
    { id: 'stats', label: 'Sparkles', icon: icons.sparkle },
    { id: 'settings', label: 'Settings', icon: icons.settings },
  ];

  const render = () => {
    body.replaceChildren(activeTab === 'stats' ? statsTab() : activeTab === 'settings' ? settingsTab(render) : gamesTab(go));
    body.scrollTop = 0;
    bar.querySelectorAll('.tabbar__btn').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.tab === activeTab)));
  };

  // One way to change tab, shared by the tab bar and the sparkle count in the header.
  const go = (id) => {
    if (activeTab === id) return;
    activeTab = id;
    sfx.tap();
    haptic.select();
    render();
  };

  const bar = h(
    'nav.tabbar',
    { 'aria-label': 'Sections' },
    tabs.map((t) =>
      h(
        'button.tabbar__btn',
        {
          dataset: { tab: t.id },
          onclick: () => go(t.id),
        },
        h('span.tabbar__icon', { html: t.icon }),
        h('span.tabbar__label', t.label),
      ),
    ),
  );

  const el = h('.screen.hub', h('.col', body, bar));
  render();
  show({ el, accent: '#ff4fa0' }, { back });
}
