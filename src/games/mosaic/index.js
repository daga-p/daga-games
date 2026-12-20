import './style.css';
import { h, fmtNum, fmtClock } from '../../kit/dom.js';
import { icons } from '../../kit/icons.js';
import { glyphs } from '../glyphs.js';
import { Engine, PHASE, SHAPES, SESSION_MS, useStorage } from './engine.js';

const PROGRESS_KEY = 'progress-json';
const EMPTY = { personalBest: 0, highestLevel: 0, totalPuzzles: 0, played: 0 };

function bindStorage(store) {
  useStorage({
    get: () => store.get(PROGRESS_KEY, null),
    set: (_key, value) => store.set(PROGRESS_KEY, value),
  });
}

function readProgress(store) {
  try {
    const raw = store.get(PROGRESS_KEY, null);
    return raw ? { ...EMPTY, ...JSON.parse(raw) } : EMPTY;
  } catch {
    return EMPTY;
  }
}

// ── drawing a tile ──────────────────────────────────────────────────

function prim(p) {
  switch (p.t) {
    case 'circle':
      return `<circle cx="${p.cx}" cy="${p.cy}" r="${p.r}"/>`;
    case 'rect':
      return `<rect x="${p.x}" y="${p.y}" width="${p.w}" height="${p.h}"/>`;
    case 'poly':
      return `<polygon points="${p.pts.map((pt) => pt.join(',')).join(' ')}"/>`;
    case 'ring': {
      const circle = (r) => `M ${p.cx - r},${p.cy} a ${r},${r} 0 1,0 ${2 * r},0 a ${r},${r} 0 1,0 ${-2 * r},0 Z`;
      return `<path d="${circle(p.r1)} ${circle(p.r0)}" fill-rule="evenodd"/>`;
    }
    default:
      return '';
  }
}

function tileSVG(tile, palette) {
  const shape = SHAPES[tile.shape];
  if (!shape || shape.empty) return '';
  const fill = (role) => (role === 'p' ? palette.paper : palette.inks[role === 'b' ? tile.b : tile.a]);
  const layers = shape.layers.map((layer) => `<g fill="${fill(layer.role)}">${layer.prims.map(prim).join('')}</g>`).join('');
  return `<svg viewBox="0 0 1 1" preserveAspectRatio="none" aria-hidden="true">${layers}</svg>`;
}

// ── the game ────────────────────────────────────────────────────────

function mount(ctx) {
  const { stage, sfx, haptic, store } = ctx;
  bindStorage(store);

  const engine = new Engine({});
  let finished = false;
  let solvedCount = 0;
  let boardKey = '';
  let boardEl = null;
  let slotEls = [];
  let tileEls = new Map(); // piece id -> element
  let lastPhase = null;
  let lastScore = 0;
  let drag = null; // { pieceId, slot, x, y, ghost, moved }

  const cue = h('.cue');
  const barFill = h('i');
  const bar = h('.mo__bar', barFill);
  const field = h('.mo__field');
  stage.append(h('.mo', cue, bar, field));

  ctx.setStats([
    { label: 'Score', value: 0 },
    { label: 'Time', value: fmtClock(SESSION_MS / 1000) },
    { label: 'Solved', value: 0 },
  ]);
  ctx.setTray([
    { id: 'peek', icon: icons.eye, label: 'Peek', onTap: () => engine.usePreview() && (sfx.whoosh(), haptic.light()) },
    { id: 'hint', icon: icons.hint, label: 'Hint', onTap: () => engine.useHint() && (sfx.select(4), haptic.light()) },
  ]);

  function setBar(ms) {
    bar.classList.toggle('is-on', ms > 0);
    barFill.getAnimations().forEach((a) => a.cancel());
    if (ms > 0) barFill.animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }], { duration: ms, easing: 'linear', fill: 'forwards' });
  }

  function sizeFor(puzzle) {
    const box = field.getBoundingClientRect();
    const pad = 20 + 3 * (puzzle.cols - 1);
    const padY = 20 + 3 * (puzzle.rows - 1);
    return Math.floor(Math.min((box.width - pad) / puzzle.cols, (box.height - padY) / puzzle.rows, 132));
  }

  function buildBoard(puzzle, mode) {
    boardKey = `${puzzle.id}:${mode}`;
    slotEls = [];
    tileEls = new Map();
    boardEl = h(`.mo__board${mode === 'target' ? '.is-target' : ''}`, {
      style: { '--cols': puzzle.cols, '--size': `${sizeFor(puzzle)}px`, '--paper': puzzle.palette.paper },
    });
    for (let slot = 0; slot < puzzle.cells; slot++) {
      const slotEl = h('.mo__slot', { dataset: { slot } });
      if (mode === 'target') {
        const t = puzzle.target[slot];
        slotEl.append(h('.mo__tile', { style: { transform: `rotate(${t.rot * 90}deg)` }, html: tileSVG(t, puzzle.palette) }));
      }
      slotEls.push(slotEl);
      boardEl.append(slotEl);
    }
    if (mode === 'play') {
      puzzle.pieces.forEach((piece) => {
        tileEls.set(piece.id, h('.mo__tile', { html: tileSVG(piece, puzzle.palette) }));
      });
      boardEl.addEventListener('pointerdown', onDown);
    }
    field.replaceChildren(boardEl);
  }

  function syncPieces(snap) {
    const puzzle = snap.puzzle;
    puzzle.slots.forEach((pieceId, slot) => {
      const piece = puzzle.pieces[pieceId];
      const tile = tileEls.get(pieceId);
      const slotEl = slotEls[slot];
      if (tile.parentNode !== slotEl) {
        const moved = !!tile.parentNode;
        slotEl.append(tile);
        if (moved) {
          tile.classList.remove('is-dropped');
          void tile.offsetWidth;
          tile.classList.add('is-dropped');
        }
      }
      tile.style.transform = `rotate(${piece.visualRot}deg)`;
      tile.classList.toggle('is-lifted', snap.dragging === pieceId);
      slotEl.classList.toggle('is-locked', !!piece.locked);
      slotEl.classList.toggle('is-hint', snap.hintSlot === slot);
    });
  }

  // tap turns a tile, dragging it onto another swaps them
  function onDown(e) {
    if (ctx.paused || drag) return;
    const slotEl = e.target.closest('.mo__slot');
    if (!slotEl) return;
    const slot = Number(slotEl.dataset.slot);
    const pieceId = engine.getSnapshot().puzzle.slots[slot];
    drag = { pieceId, slot, x: e.clientX, y: e.clientY, ghost: null, id: e.pointerId, over: null };
    boardEl.setPointerCapture(e.pointerId);
    boardEl.addEventListener('pointermove', onMove);
    boardEl.addEventListener('pointerup', onUp);
    boardEl.addEventListener('pointercancel', onCancel);
  }

  function slotAt(x, y) {
    for (let i = 0; i < slotEls.length; i++) {
      const r = slotEls[i].getBoundingClientRect();
      if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) return i;
    }
    return null;
  }

  function onMove(e) {
    if (!drag || e.pointerId !== drag.id) return;
    if (!drag.ghost) {
      if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 10) return;
      const puzzle = engine.getSnapshot().puzzle;
      if (!puzzle.allowSwaps || !engine.beginDrag(drag.pieceId)) return;
      const tile = tileEls.get(drag.pieceId);
      const r = tile.getBoundingClientRect();
      drag.ghost = h('.mo__ghost', {
        style: { width: `${r.width}px`, height: `${r.height}px`, background: puzzle.palette.paper },
        html: tile.innerHTML,
      });
      drag.ghost.firstElementChild.style.transform = tile.style.transform;
      drag.half = r.width / 2;
      document.body.append(drag.ghost);
      haptic.light();
      sfx.select(1);
    }
    drag.ghost.style.left = `${e.clientX - drag.half}px`;
    drag.ghost.style.top = `${e.clientY - drag.half}px`;
    const over = slotAt(e.clientX, e.clientY);
    if (over !== drag.over) {
      slotEls[drag.over]?.classList.remove('is-over');
      drag.over = over;
      if (over != null && over !== drag.slot) slotEls[over].classList.add('is-over');
    }
  }

  function endDragListeners() {
    boardEl?.removeEventListener('pointermove', onMove);
    boardEl?.removeEventListener('pointerup', onUp);
    boardEl?.removeEventListener('pointercancel', onCancel);
    slotEls.forEach((s) => s.classList.remove('is-over'));
    drag?.ghost?.remove();
    drag = null;
  }

  function onUp(e) {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag;
    const wasDragging = !!d.ghost;
    const over = slotAt(e.clientX, e.clientY);
    endDragListeners();
    if (wasDragging) {
      if (engine.endDrag(over)) {
        sfx.place();
        haptic.medium();
      }
    } else {
      const turned = engine.rotatePiece(d.pieceId);
      if (turned === true) {
        sfx.select(engine.getSnapshot().puzzle.pieces[d.pieceId].rot);
        haptic.light();
      } else if (turned === 'noop') sfx.nope();
    }
  }

  function onCancel() {
    endDragListeners();
    engine.cancelDrag();
  }

  function refreshTray(snap) {
    const p = snap.puzzle;
    const active = snap.phase === PHASE.PUZZLE_ACTIVE;
    const left = p ? Math.max(0, (p.maxPreviews ?? 0) - snap.previewsUsed) : 0;
    ctx.tray('peek', { disabled: !active || !engine.previewAllowed(), badge: p && p.maxPreviews < 50 ? left : null });
    const hintReady = active && engine.hintAvailable();
    ctx.tray('hint', { disabled: !hintReady, pulse: hintReady && snap.hintSlot == null });
  }

  function onChange() {
    if (finished) return;
    const snap = engine.getSnapshot();
    const puzzle = snap.puzzle;

    if (snap.score !== lastScore) {
      ctx.stat(0, fmtNum(snap.score), { bump: true });
      lastScore = snap.score;
    }
    ctx.setSub(snap.roundKind === 'warmup' ? 'Warm-up, no clock yet' : `Level ${snap.level}`);

    if (snap.phase === PHASE.RESULTS) {
      finished = true;
      const m = snap.metrics;
      const progress = snap.progress || EMPTY;
      ctx.finish({
        sparkles: m.puzzlesCompleted >= 5 && m.averageEfficiency >= 75 ? 3 : m.puzzlesCompleted >= 3 ? 2 : m.puzzlesCompleted >= 1 ? 1 : 0,
        score: m.totalScore,
        best: snap.newPersonalBest,
        pills: [
          { label: 'Solved', value: m.puzzlesCompleted },
          { label: 'Efficiency', value: `${m.averageEfficiency}%` },
          { label: 'Top level', value: Math.max(1, m.hardestCompleted) },
        ],
        note: m.unaidedPuzzles ? `${m.unaidedPuzzles} solved from memory alone, with no peeks or hints.` : `Best so far: ${fmtNum(progress.personalBest)}.`,
      });
      return;
    }
    if (!puzzle) return;

    const phaseChanged = snap.phase !== lastPhase;

    if (snap.phase === PHASE.TARGET_PREVIEW) {
      if (boardKey !== `${puzzle.id}:target`) buildBoard(puzzle, 'target');
      if (phaseChanged) {
        cue.textContent = snap.previewsUsed > 0 ? 'One more look' : 'Study the picture';
        setBar(Math.max(0, snap.previewEndsAt - performance.now()));
      }
    } else if (snap.phase === PHASE.PUZZLE_ACTIVE || snap.phase === PHASE.PIECE_MOVING || snap.phase === PHASE.PUZZLE_COMPLETE) {
      if (boardKey !== `${puzzle.id}:play`) buildBoard(puzzle, 'play');
      syncPieces(snap);
      if (phaseChanged && snap.phase === PHASE.PUZZLE_ACTIVE) {
        setBar(0);
        cue.textContent = puzzle.allowSwaps ? 'Tap to turn, drag to swap' : 'Tap tiles to turn them';
      }
      if (phaseChanged && snap.phase === PHASE.PUZZLE_COMPLETE) {
        const res = snap.lastResult || {};
        boardEl.classList.add('is-solved');
        cue.textContent = res.moves <= res.optimalMoves ? 'Solved, not a move wasted' : 'Solved';
        sfx.good();
        haptic.success();
        ctx.burstFrom(boardEl, { count: 12, spread: 120 });
        if (res.kind === 'session') {
          solvedCount++;
          ctx.stat(2, solvedCount, { bump: true });
          const r = boardEl.getBoundingClientRect();
          if (res.score) ctx.floatText(r.left + r.width / 2, r.top, `+${res.score}`);
        }
      }
    } else if (snap.phase === PHASE.ROUND_TRANSITION && phaseChanged) {
      cue.textContent = snap.roundKind === 'warmup' ? 'Now it counts' : 'Next one';
    }

    lastPhase = snap.phase;
    refreshTray(snap);
  }

  const unsubscribe = engine.subscribe(onChange);
  ctx.expose({ engine });

  // the clock, and tray buttons that unlock with time
  ctx.life.every(250, () => {
    if (finished || ctx.paused) return;
    const snap = engine.getSnapshot();
    const left = engine.msLeft();
    ctx.stat(1, fmtClock(left / 1000), { alarm: snap.sessionEndsAt != null && left < 15000 });
    refreshTray(snap);
  });

  engine.init().then(() => {
    if (!ctx.life.dead) engine.begin({ skipTutorial: true });
  });

  return {
    inProgress: () => !finished && engine.getSnapshot().sessionEndsAt != null,
    pause() {
      if (drag) onCancel();
      engine.pause();
      // hide the artwork so a pause cannot be used to study it
      if (boardEl) boardEl.style.visibility = 'hidden';
      setBar(0);
    },
    resume() {
      if (boardEl) boardEl.style.visibility = '';
      engine.resume();
      const snap = engine.getSnapshot();
      if (snap.phase === PHASE.TARGET_PREVIEW) setBar(Math.max(0, snap.previewEndsAt - performance.now()));
    },
    destroy() {
      endDragListeners();
      unsubscribe();
      engine.clearAll();
    },
  };
}

export default {
  id: 'mosaic',
  name: 'Mosaic',
  tagline: 'Rebuild the picture from memory',
  accent: '#d9a8f0',
  glyph: glyphs.mosaic,
  howTo: [
    { title: 'Study', text: 'A little artwork appears for a few seconds. Remember how its tiles sit.' },
    { title: 'Rebuild', text: 'The tiles get jumbled. Tap one to turn it, drag it onto another to swap them.' },
    { title: 'Beat the clock', text: 'After a warm-up you get three minutes. Fewer moves and no peeks score more.' },
  ],
  lobby(store) {
    const p = readProgress(store);
    return {
      stats: p.played
        ? [
            { label: 'Best score', value: fmtNum(p.personalBest) },
            { label: 'Puzzles solved', value: fmtNum(p.totalPuzzles) },
            { label: 'Top level', value: Math.max(1, p.highestLevel) },
          ]
        : [],
    };
  },
  summary(store) {
    const p = readProgress(store);
    return { best: p.personalBest ? fmtNum(p.personalBest) : null, detail: p.played ? `${fmtNum(p.totalPuzzles)} puzzles solved` : null };
  },
  mount,
};
