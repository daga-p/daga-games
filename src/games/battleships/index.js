import './style.css';
import { h, clamp } from '../../kit/dom.js';
import { icons } from '../../kit/icons.js';
import { glyphs } from '../glyphs.js';
import { N, COLS, SHIPS, key, cellName, canPlace, moveShip, randomFleet, makeSide, fire, allSunk, afloat, pickTarget } from './logic.js';
import { shipSVG, MARKS } from './ships.js';

const ACCENT = '#5cc8ff';
const PROFILE = { wins: 0, losses: 0, streak: 0, bestStreak: 0, fewest: 0 };
const loadProfile = (store) => ({ ...PROFILE, ...store.get('profile', {}) });

const RETICLE =
  '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M5 13V8a3 3 0 0 1 3-3h5M27 5h5a3 3 0 0 1 3 3v5M35 27v5a3 3 0 0 1-3 3h-5M13 35H8a3 3 0 0 1-3-3v-5"/><circle cx="20" cy="20" r="3.4"/></svg>';

/**
 * One sea: its ships, the marks left by shots, and an aiming reticle.
 * Everything is placed in tenths of the board, so the same board works large or as the small chart.
 */
function makeBoard(kind) {
  const ships = h('.bs__ships');
  const marks = h('.bs__marks');
  const halo = h('.bs__halo');
  const beamRow = h('i.bs__beam.bs__beam--row', { hidden: true });
  const beamCol = h('i.bs__beam.bs__beam--col', { hidden: true });
  const reticle = h('.bs__aim', { hidden: true, html: RETICLE });
  const sea = h('.bs__sea', halo, beamRow, beamCol, ships, marks, reticle);
  const el = h(
    `.bs__board.bs__board--${kind}`,
    h('.bs__cols', { 'aria-hidden': 'true' }, COLS.split('').map((l) => h('span', l))),
    h('.bs__rows', { 'aria-hidden': 'true' }, Array.from({ length: N }, (_, i) => h('span', String(i + 1)))),
    sea,
  );
  const shipEls = new Map();
  const markEls = new Map();

  const put = (node, r, c, rows = 1, cols = 1) => {
    node.style.top = `${r * 10}%`;
    node.style.left = `${c * 10}%`;
    node.style.height = `${rows * 10}%`;
    node.style.width = `${cols * 10}%`;
  };

  return {
    el,
    sea,
    kind,
    shipEl: (ship) => shipEls.get(ship.id),
    /** Draw or redraw a ship. cls: extra state classes such as 'is-sunk' or 'is-ghost'. */
    drawShip(ship, cls = '') {
      let node = shipEls.get(ship.id);
      if (!node) {
        node = h('.bs__ship', { dataset: { id: ship.id } });
        shipEls.set(ship.id, node);
        ships.append(node);
      }
      const facing = ship.h ? 'h' : 'v';
      if (node.dataset.facing !== facing) {
        node.dataset.facing = facing;
        node.innerHTML = shipSVG(ship.id, ship.size, !ship.h);
      }
      node.className = `bs__ship ${cls}`.trim();
      put(node, ship.r, ship.c, ship.h ? 1 : ship.size, ship.h ? ship.size : 1);
      return node;
    },
    moveShipEl(ship, r, c) {
      put(shipEls.get(ship.id), r, c, ship.h ? 1 : ship.size, ship.h ? ship.size : 1);
    },
    mark(r, c, type, { quiet = false } = {}) {
      const node = h(`.bs__mark.bs__mark--${type}${quiet ? '' : '.is-new'}`, { html: MARKS[type] });
      put(node, r, c);
      marks.append(node);
      markEls.set(key(r, c), node);
      return node;
    },
    /** Once a ship is sunk its flames die down to embers, so the wreck shows. */
    spend(cells) {
      cells.forEach((p) => markEls.get(key(p.r, p.c))?.classList.add('is-spent'));
    },
    ping(r, c, type) {
      const node = h(`i.bs__ping.bs__ping--${type}`);
      put(node, r, c);
      sea.append(node);
      setTimeout(() => node.remove(), 900);
    },
    aim(spot) {
      reticle.hidden = beamRow.hidden = beamCol.hidden = !spot;
      if (!spot) return;
      put(reticle, spot.r, spot.c);
      beamRow.style.top = `${spot.r * 10}%`;
      beamCol.style.left = `${spot.c * 10}%`;
    },
    /** Tint the squares a ship cannot sit on while one is being dragged. */
    showHalo(cells) {
      halo.replaceChildren(
        ...cells.map(({ r, c }) => {
          const node = h('i');
          put(node, r, c);
          return node;
        }),
      );
    },
    cellAt(x, y) {
      const box = sea.getBoundingClientRect();
      const c = Math.floor(((x - box.left) / box.width) * N);
      const r = Math.floor(((y - box.top) / box.height) * N);
      return r >= 0 && r < N && c >= 0 && c < N ? { r, c } : null;
    },
  };
}

function mount(ctx) {
  const { stage, sfx, haptic, store } = ctx;

  let phase = 'place'; // place → battle → over
  let turn = 'you';
  let busy = false;
  let aim = null;
  let big = 'own'; // which sea is on the large board
  let fleet = randomFleet();
  let own = null;
  let foe = null;
  const run = { shots: 0, hits: 0 };

  const ownBoard = makeBoard('own');
  const foeBoard = makeBoard('foe');

  const cue = h('.cue.cue--soft');
  const mainSlot = h('.bs__main');
  const miniSlot = h('.bs__mini-sea');
  const miniCaption = h('span.bs__mini-label');
  const mini = h('button.bs__mini', { type: 'button', onclick: () => swap() }, miniSlot, miniCaption);
  const roster = h('.bs__roster');
  const rosterCount = h('span.bs__intel-count');
  const intel = h('.bs__intel', h('.bs__intel-head', h('span.bs__intel-title', 'Enemy fleet'), rosterCount), roster);
  const fireBtn = h('button.btn.btn--primary.btn--block.bs__fire', { type: 'button', onclick: () => onFire() });
  const shuffleBtn = h('button.btn.btn--glass', { type: 'button', html: icons.shuffle + '<span>Shuffle</span>', onclick: () => shuffle() });
  const startBtn = h('button.btn.btn--primary', { type: 'button', html: icons.ship + '<span>Start the battle</span>', onclick: () => startBattle() });
  const placeDock = h('.bs__dock.bs__dock--place', shuffleBtn, startBtn);
  const battleDock = h('.bs__dock.bs__dock--battle', { hidden: true }, h('.bs__row', mini, intel), fireBtn);

  stage.append(h('.bs', cue, mainSlot, placeDock, battleDock));
  mainSlot.append(ownBoard.el);

  ctx.setSub('Place your fleet');
  ctx.setStats([
    { label: 'Shots', value: 0 },
    { label: 'Accuracy', value: '0%' },
    { label: 'Sunk', value: '0/5' },
  ]);

  /** Wait, but never run on after the game has been left, and hold while paused. */
  const delay = (ms) =>
    new Promise((resolve) => {
      const check = () => (ctx.paused ? ctx.life.after(200, check) : resolve());
      ctx.life.after(ms, check);
    });

  // ── placing the fleet ─────────────────────────────────────────────

  function drawFleet(pop = false) {
    fleet.forEach((ship, i) => {
      const node = ownBoard.drawShip(ship, pop ? 'is-dropping' : '');
      if (pop) node.style.setProperty('--d', `${i * 55}ms`);
    });
  }

  function noGoCells(skip) {
    const out = [];
    for (let r = 0; r < N; r++)
      for (let c = 0; c < N; c++) {
        const near = fleet.some((s) => s !== skip && s.cells.some((p) => Math.abs(p.r - r) <= 1 && Math.abs(p.c - c) <= 1));
        if (near) out.push({ r, c });
      }
    return out;
  }

  function wobble(node) {
    node.classList.remove('is-wobble');
    void node.offsetWidth;
    node.classList.add('is-wobble');
  }

  function turnShip(ship, grab) {
    const h2 = !ship.h;
    const pr = ship.h ? ship.r : ship.r + grab;
    const pc = ship.h ? ship.c + grab : ship.c;
    // Pivot on the square under the finger first, then try sliding along the new line.
    const order = [...Array(ship.size).keys()].sort((a, b) => Math.abs(a - grab) - Math.abs(b - grab));
    for (const k of order) {
      const r = h2 ? pr : pr - k;
      const c = h2 ? pc - k : pc;
      if (canPlace(fleet, ship.size, r, c, h2, ship)) {
        moveShip(ship, r, c, h2);
        ownBoard.drawShip(ship, 'is-turning');
        sfx.select(2);
        haptic.light();
        return;
      }
    }
    wobble(ownBoard.shipEl(ship));
    sfx.nope();
    ctx.toast('No room to turn here');
  }

  function onShipDown(e) {
    if (phase !== 'place' || ctx.paused) return;
    const node = e.target.closest('.bs__ship');
    if (!node) return;
    const ship = fleet.find((s) => s.id === node.dataset.id);
    e.preventDefault();
    node.setPointerCapture?.(e.pointerId);

    const box = ownBoard.sea.getBoundingClientRect();
    const cell = box.width / N;
    const along = ship.h ? (e.clientX - box.left) / cell - ship.c : (e.clientY - box.top) / cell - ship.r;
    const grab = clamp(Math.floor(along), 0, ship.size - 1);
    const startX = e.clientX;
    const startY = e.clientY;
    let moved = false;
    let spot = { r: ship.r, c: ship.c };
    let fits = true;

    const move = (ev) => {
      if (!moved) {
        if (Math.hypot(ev.clientX - startX, ev.clientY - startY) < 8) return;
        moved = true;
        node.classList.add('is-held');
        ownBoard.showHalo(noGoCells(ship));
      }
      const r = clamp(Math.floor((ev.clientY - box.top) / cell) - (ship.h ? 0 : grab), 0, N - (ship.h ? 1 : ship.size));
      const c = clamp(Math.floor((ev.clientX - box.left) / cell) - (ship.h ? grab : 0), 0, N - (ship.h ? ship.size : 1));
      if (r === spot.r && c === spot.c) return;
      spot = { r, c };
      fits = canPlace(fleet, ship.size, r, c, ship.h, ship);
      ownBoard.moveShipEl(ship, r, c);
      node.classList.toggle('is-bad', !fits);
      sfx.tick();
    };
    const up = () => {
      node.removeEventListener('pointermove', move);
      node.removeEventListener('pointerup', up);
      node.removeEventListener('pointercancel', up);
      node.classList.remove('is-held', 'is-bad');
      ownBoard.showHalo([]);
      if (!moved) return turnShip(ship, grab);
      if (fits) {
        moveShip(ship, spot.r, spot.c, ship.h);
        ownBoard.drawShip(ship);
        sfx.place();
        haptic.light();
      } else {
        ownBoard.drawShip(ship);
        wobble(node);
        sfx.nope();
        haptic.warning();
        ctx.toast('Ships need open water between them');
      }
    };
    node.addEventListener('pointermove', move);
    node.addEventListener('pointerup', up);
    node.addEventListener('pointercancel', up);
  }
  ownBoard.sea.addEventListener('pointerdown', onShipDown);

  function shuffle() {
    if (phase !== 'place') return;
    const next = randomFleet();
    fleet.forEach((ship, i) => moveShip(ship, next[i].r, next[i].c, next[i].h));
    drawFleet(true);
    sfx.whoosh();
    haptic.light();
  }

  // ── battle ────────────────────────────────────────────────────────

  function drawRoster() {
    roster.replaceChildren(
      ...foe.fleet.map((ship) =>
        h(`.bs__roster-ship.is-foe${ship.sunk ? '.is-sunk' : ''}`, {
          style: { '--size': ship.size },
          title: ship.name,
          html: shipSVG(ship.id, ship.size),
        }),
      ),
    );
    const left = afloat(foe);
    rosterCount.textContent = left === 0 ? 'All sunk' : `${left} afloat`;
  }

  function drawStats(bump) {
    ctx.stat(0, run.shots, { bump: bump === 0 });
    ctx.stat(1, `${run.shots ? Math.round((run.hits / run.shots) * 100) : 0}%`);
    ctx.stat(2, `${foe ? 5 - afloat(foe) : 0}/5`, { bump: bump === 2 });
  }

  function drawFire() {
    const onFoe = big === 'foe';
    if (!onFoe) {
      fireBtn.disabled = false;
      fireBtn.innerHTML = icons.target + '<span>Back to enemy waters</span>';
    } else if (turn !== 'you' || busy) {
      fireBtn.disabled = true;
      fireBtn.innerHTML = `<span>${turn === 'you' ? 'Shell away' : 'Enemy turn'}</span>`;
    } else if (aim) {
      fireBtn.disabled = false;
      fireBtn.innerHTML = icons.target + `<span>Fire at ${cellName(aim.r, aim.c)}</span>`;
    } else {
      fireBtn.disabled = true;
      fireBtn.innerHTML = '<span>Tap a square to aim</span>';
    }
  }

  function setBig(which) {
    big = which;
    const [large, small] = which === 'foe' ? [foeBoard, ownBoard] : [ownBoard, foeBoard];
    mainSlot.replaceChildren(large.el);
    miniSlot.replaceChildren(small.el);
    miniCaption.textContent = which === 'foe' ? 'Your fleet' : 'Enemy waters';
    mini.setAttribute('aria-label', which === 'foe' ? 'Show your fleet on the big board' : 'Show enemy waters on the big board');
    ctx.setSub(which === 'foe' ? 'Enemy waters' : 'Your fleet');
    if (which !== 'foe') {
      aim = null;
      foeBoard.aim(null);
    }
    drawFire();
  }

  function swap() {
    if (phase !== 'battle') return;
    setBig(big === 'foe' ? 'own' : 'foe');
    sfx.tap();
    haptic.select();
  }

  function startBattle() {
    if (phase !== 'place') return;
    phase = 'battle';
    own = makeSide(fleet);
    foe = makeSide(randomFleet());
    placeDock.hidden = true;
    battleDock.hidden = false;
    drawRoster();
    setBig('foe');
    cue.textContent = 'Your shot. Tap a square in enemy waters';
    sfx.start();
    haptic.medium();
  }

  function onSeaDown(e) {
    if (phase !== 'battle' || big !== 'foe' || turn !== 'you' || busy || ctx.paused) return;
    const spot = foeBoard.cellAt(e.clientX, e.clientY);
    if (!spot) return;
    e.preventDefault();
    if (foe.shots[key(spot.r, spot.c)]) return sfx.nope();
    if (aim && aim.r === spot.r && aim.c === spot.c) return shoot(spot.r, spot.c);
    aim = spot;
    foeBoard.aim(spot);
    sfx.select(1);
    haptic.select();
    drawFire();
  }
  foeBoard.sea.addEventListener('pointerdown', onSeaDown);

  function onFire() {
    if (phase !== 'battle') return;
    if (big !== 'foe') return swap();
    if (aim && turn === 'you' && !busy) shoot(aim.r, aim.c);
  }

  /** Put the result of a shot on a board, with its sound and sparkle. */
  function land(board, res, mine) {
    const node = board.mark(res.r, res.c, res.result === 'miss' ? 'miss' : 'hit');
    board.ping(res.r, res.c, res.result === 'miss' ? 'miss' : 'hit');
    if (res.result === 'miss') {
      sfx.plip();
      haptic.light();
      return;
    }
    sfx.thud();
    if (res.result === 'sunk') {
      board.drawShip(res.ship, `is-sunk${mine ? '' : ' is-foe is-revealed'}`);
      ctx.life.after(520, () => board.spend(res.ship.cells));
      res.cleared.forEach((p, i) => {
        const dot = board.mark(p.r, p.c, 'clear');
        dot.style.setProperty('--d', `${i * 18}ms`);
      });
      haptic.heavy();
      ctx.life.after(160, () => sfx.chord([196, 147, 98], { dur: 0.5, gain: 0.05, type: 'sine', stagger: 0.07 }));
    } else haptic.medium();
    if (board.el.parentElement === mainSlot) ctx.burstFrom(node, { count: res.result === 'sunk' ? 16 : 8, spread: res.result === 'sunk' ? 80 : 46, color: mine ? '#ff6b6b' : undefined });
  }

  async function shoot(r, c) {
    busy = true;
    aim = null;
    foeBoard.aim(null);
    drawFire();
    sfx.whoosh();
    await delay(170);

    const res = fire(foe, r, c);
    run.shots++;
    if (res.result !== 'miss') run.hits++;
    land(foeBoard, res, false);
    const at = cellName(r, c);
    cue.textContent = res.result === 'miss' ? `Splash. Nothing at ${at}` : res.result === 'hit' ? `Hit at ${at}. Keep going` : `You sank the ${res.ship.name.toLowerCase()}`;
    drawStats(res.result === 'sunk' ? 2 : 0);
    if (res.result === 'sunk') drawRoster();

    if (allSunk(foe)) return finish(true);
    await delay(res.result === 'sunk' ? 1100 : 700);
    enemyTurn();
  }

  async function enemyTurn() {
    turn = 'them';
    drawFire();
    cue.textContent = 'The enemy is taking aim';
    mini.classList.add('is-watching');
    await delay(480 + Math.random() * 380);

    const [r, c] = pickTarget(own);
    const res = fire(own, r, c);
    land(ownBoard, res, true);
    const at = cellName(r, c);
    const name = res.ship?.name.toLowerCase();
    cue.textContent = res.result === 'miss' ? `The enemy missed at ${at}` : res.result === 'hit' ? `Your ${name} was hit at ${at}` : `Your ${name} went down`;
    mini.classList.remove('is-watching');
    mini.classList.remove('is-hit', 'is-miss');
    void mini.offsetWidth;
    mini.classList.add(res.result === 'miss' ? 'is-miss' : 'is-hit');

    if (allSunk(own)) return finish(false);
    await delay(res.result === 'miss' ? 620 : 950);
    turn = 'you';
    busy = false;
    drawFire();
  }

  function finish(won) {
    phase = 'over';
    drawFire();
    fireBtn.disabled = true;
    const profile = loadProfile(store);
    const prevFewest = profile.fewest;
    if (won) {
      profile.wins++;
      profile.streak++;
      profile.bestStreak = Math.max(profile.bestStreak, profile.streak);
      if (!profile.fewest || run.shots < profile.fewest) profile.fewest = run.shots;
    } else {
      profile.losses++;
      profile.streak = 0;
    }
    store.set('profile', profile);

    const accuracy = Math.round((run.hits / Math.max(1, run.shots)) * 100);
    const shipsLeft = afloat(own);
    const foeLeft = afloat(foe);
    if (won) {
      cue.textContent = 'The whole enemy fleet is on the sea bed';
      ctx.shower?.({ count: 18 });
    } else {
      // Show where the ships you never found were hiding.
      cue.textContent = 'Your last ship went down';
      if (big !== 'foe') setBig('foe');
      foe.fleet.filter((s) => !s.sunk).forEach((s) => foeBoard.drawShip(s, 'is-foe is-ghost'));
      fireBtn.innerHTML = '<span>Battle over</span>';
    }

    const record = won && prevFewest > 0 && run.shots < prevFewest;
    ctx.life.after(won ? 1300 : 2400, () =>
      ctx.finish({
        won,
        sparkles: won ? (shipsLeft >= 4 ? 3 : shipsLeft >= 2 ? 2 : 1) : 0,
        title: won ? (shipsLeft === 5 ? 'A flawless victory' : 'Enemy fleet sunk') : 'Your fleet went down',
        big: won ? `${accuracy}%` : `${5 - foeLeft}/5`,
        scoreLabel: won ? 'accuracy' : 'enemy ships sunk',
        best: record,
        pills: won
          ? [
              { label: 'Shots', value: run.shots },
              { label: 'Ships afloat', value: `${shipsLeft}/5` },
              { label: 'Win streak', value: profile.streak },
            ]
          : [
              { label: 'Shots', value: run.shots },
              { label: 'Accuracy', value: `${accuracy}%` },
              { label: 'Enemy ships left', value: foeLeft },
            ],
        note: won
          ? record
            ? `Your quickest win yet: ${run.shots} shots.`
            : shipsLeft === 5
              ? 'Not one of your ships was lost.'
              : `You brought ${shipsLeft} of your 5 ships home.`
          : foeLeft === 1
            ? 'So close. The rival had one ship left.'
            : `The rival still had ${foeLeft} ships afloat.`,
        again: { label: 'New battle', onTap: () => ctx.restart({}) },
      }),
    );
  }

  drawFleet(true);
  cue.textContent = 'Drag a ship to move it, tap it to turn it';
  drawFire();

  ctx.expose({
    state: () => ({ phase, turn, busy, big, shots: run.shots }),
    fleet,
    foe: () => foe,
    own: () => own,
    start: startBattle,
    shoot,
    swap,
  });

  return {
    inProgress: () => phase === 'battle' && run.shots > 0,
    pause() {},
    resume() {},
    destroy() {},
  };
}

export default {
  id: 'battleships',
  name: 'Battleships',
  tagline: 'Find the fleet before it finds yours',
  accent: ACCENT,
  glyph: glyphs.battleships,
  leaveNote: 'This battle will be lost at sea.',
  howTo: [
    { title: 'Place your fleet', text: 'Drag a ship to move it and tap it to turn it. Ships can never touch, so leave open water between them.' },
    { title: 'Call your shot', text: 'Tap a square in enemy waters to aim, then tap Fire. You and the rival take turns, one shot each.' },
    { title: 'Sink all five', text: 'A flame is a hit and a ripple is a miss. Sink a ship and the water around it clears itself.' },
  ],
  lobby(store) {
    const p = loadProfile(store);
    const played = p.wins + p.losses;
    return {
      cta: 'Set sail',
      stats: played
        ? [
            { label: 'Wins', value: p.wins },
            { label: 'Losses', value: p.losses },
            { label: 'Fewest shots', value: p.fewest || null },
          ]
        : [],
    };
  },
  summary(store) {
    const p = loadProfile(store);
    return { best: p.wins ? `${p.wins} ${p.wins === 1 ? 'win' : 'wins'}` : null, detail: p.fewest ? `Quickest win: ${p.fewest} shots` : null };
  },
  mount,
};
