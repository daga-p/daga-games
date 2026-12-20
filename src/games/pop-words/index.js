import './style.css';
import { h, fmtNum } from '../../kit/dom.js';
import { icons } from '../../kit/icons.js';
import { glyphs } from '../glyphs.js';
import { Dictionary, Progress, Engine, PHASE, LEVELS, REASON, RULES, DIFFICULTY, useStorage } from './engine.js';

const PROGRESS_KEY = 'progress-json';
const ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
const MAX_LEN = 24;

function bindStorage(store) {
  useStorage({
    name: 'app',
    get: () => Promise.resolve(store.get(PROGRESS_KEY, null)),
    set: (json) => Promise.resolve(store.set(PROGRESS_KEY, json)),
  });
}

function readProgress(store) {
  try {
    const raw = store.get(PROGRESS_KEY, null);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

// The word list takes a moment to unpack, so do it once and keep it.
let dictionaryReady = null;
function loadDictionary() {
  if (!dictionaryReady) dictionaryReady = new Dictionary().load();
  return dictionaryReady;
}

function rejection(result) {
  if (result.status === 'duplicate') return { kind: 'warn', text: 'Already popped that one' };
  switch (result.reason) {
    case REASON.TOO_SHORT:
      return { kind: 'bad', text: `${result.minLength} letters or more` };
    case REASON.TOO_LONG:
      return { kind: 'bad', text: 'Too long' };
    case REASON.BAD_PREFIX:
      return { kind: 'bad', text: `Must start with ${result.sequence}` };
    case REASON.PLURAL:
      return { kind: 'warn', text: 'Plurals do not count' };
    default:
      return { kind: 'bad', text: 'Not a word I know' };
  }
}

function mount(ctx) {
  const { stage, sfx, haptic, store } = ctx;
  bindStorage(store);

  let engine = null;
  let finished = false;
  let typed = '';
  let lastPhase = null;
  let lastRoundId = null;
  let lastScore = 0;
  let lastTick = null;
  let noteTimer = 0;
  let lastHintKey = '';

  const timerFill = h('i');
  const timer = h('.pw__timer', timerFill);
  const letters = h('.pw__letters.t-display', '');
  const ruleLen = h('span.chip', '');
  const ruleDiff = h('span.chip.chip--accent', '');
  const board = h('.pw__board');
  const note = h('.pw__note', { role: 'status' });
  const entry = h('.pw__entry');
  const keys = h('.pw__keys');
  const card = h('.pw__card', { hidden: true });

  stage.append(h('.pw', timer, h('.pw__head', letters, h('.pw__rules', ruleLen, ruleDiff)), board, note, entry, keys), card);

  ctx.setStats([
    { label: 'Score', value: 0 },
    { label: 'Time', value: '0' },
    { label: 'Round', value: '1/3' },
  ]);

  // ── keyboard ──────────────────────────────────────────────────────

  function keyButton(label, value, extra = '') {
    return h(`button.pw__key${extra}`, { dataset: { key: value }, 'aria-label': value === 'back' ? 'Delete' : value === 'go' ? 'Pop this word' : value, html: label });
  }

  ROWS.forEach((row, i) => {
    const el = h('.pw__row');
    if (i === 2) el.append(keyButton('Pop', 'go', '.pw__key--wide.pw__key--go'));
    for (const ch of row) el.append(keyButton(ch.toUpperCase(), ch));
    if (i === 2) el.append(keyButton(icons.backspace, 'back', '.pw__key--wide'));
    keys.append(el);
  });

  // pointerdown, not click: typing has to feel instant
  ctx.life.on(keys, 'pointerdown', (e) => {
    const btn = e.target.closest('.pw__key');
    if (!btn) return;
    e.preventDefault();
    btn.classList.add('is-down');
    setTimeout(() => btn.classList.remove('is-down'), 110);
    press(btn.dataset.key);
  });

  ctx.life.on(window, 'keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 'Enter') press('go');
    else if (e.key === 'Backspace') press('back');
    else if (/^[a-zA-Z]$/.test(e.key)) press(e.key.toLowerCase());
    else return;
    e.preventDefault();
  });

  const playing = () => engine && engine.getSnapshot().phase === PHASE.ROUND_ACTIVE && !ctx.paused;

  function press(key) {
    if (!playing()) return;
    const seq = engine.getSnapshot().round.entry.seq;
    if (key === 'go') return submit();
    if (key === 'back') {
      if (!typed) return;
      typed = typed.slice(0, -1);
      sfx.tap();
    } else {
      if (seq.length + typed.length >= MAX_LEN) return;
      typed += key;
      sfx.tone({ freq: 620 + (key.charCodeAt(0) % 7) * 28, dur: 0.035, gain: 0.02 });
    }
    haptic.light();
    drawEntry();
  }

  function drawEntry() {
    const round = engine?.getSnapshot().round;
    const seq = round ? round.entry.display : '';
    entry.replaceChildren(h('b', seq), typed.toUpperCase(), h('span.pw__caret'));
    entry.classList.toggle('is-live', typed.length > 0);
  }

  function setNote(kind, text, ms = 1300) {
    clearTimeout(noteTimer);
    note.replaceChildren(h(`span.is-${kind}`, text));
    if (ms) noteTimer = setTimeout(() => drawHint(), ms);
  }

  /** The quiet state of the note line: a clue, an offer of one, or nothing. */
  function drawHint() {
    clearTimeout(noteTimer);
    if (!engine) return;
    const snap = engine.getSnapshot();
    if (snap.phase !== PHASE.ROUND_ACTIVE) return note.replaceChildren();
    if (snap.hint) {
      note.replaceChildren(
        h('span.is-hint', snap.hint.text),
        h('button.pw__nudge', { style: { marginLeft: '10px' }, onpointerdown: (e) => (e.preventDefault(), nudge()) }, 'More'),
      );
    } else if (snap.hintAvailable) {
      note.replaceChildren(h('button.pw__nudge', { html: icons.hint + '<span>Need a nudge?</span>', onpointerdown: (e) => (e.preventDefault(), nudge()) }));
    } else note.replaceChildren();
  }

  function nudge() {
    if (!playing()) return;
    engine.requestHint();
    sfx.select(3);
    haptic.light();
    drawHint();
  }

  function submit() {
    const snap = engine.getSnapshot();
    const seq = snap.round.entry.seq;
    if (!typed) return;
    const result = engine.submit(seq + typed);
    if (!result || result.status === 'ignored') return;
    if (result.status === 'valid') {
      typed = '';
      drawEntry();
      sfx.pop(Math.min(result.streak, 8));
      haptic.medium();
      const bubble = board.children[result.index];
      if (bubble) {
        ctx.burstFrom(bubble, { count: 7, spread: 46 });
        const r = bubble.getBoundingClientRect();
        ctx.floatText(r.left + r.width / 2, r.top, `+${result.points}`);
      }
      if (result.breakdown?.streakBonus) {
        sfx.sparkle();
        setNote('warn', `${result.streak} in a row, +50`, 1100);
      } else drawHint();
      return;
    }
    const msg = rejection(result);
    setNote(msg.kind, msg.text);
    entry.classList.remove('is-shaking');
    void entry.offsetWidth;
    entry.classList.add('is-shaking');
    if (result.status === 'duplicate') sfx.nope();
    else sfx.bad();
    haptic.error();
    typed = '';
    setTimeout(drawEntry, 260);
  }

  // ── bubbles ───────────────────────────────────────────────────────

  function drawBoard(round, spent = false) {
    const words = round.order;
    const target = round.entry.target;
    const count = Math.max(target, words.length);
    board.classList.toggle('is-compact', count > 9 || words.join('').length > 46);
    while (board.children.length > count) board.lastChild.remove();
    for (let i = 0; i < count; i++) {
      let b = board.children[i];
      if (!b) {
        b = h('.pw__bubble', { style: { '--i': i } });
        board.append(b);
      }
      const word = words[i];
      if (word && !b.classList.contains('is-full')) {
        b.textContent = word.toUpperCase();
        b.classList.add('is-full');
        if (i >= target) b.classList.add('is-bonus');
      } else if (!word && b.classList.contains('is-full')) {
        b.textContent = '';
        b.className = 'pw__bubble';
      }
      b.classList.toggle('is-spent', spent && !word);
    }
  }

  // ── cards ─────────────────────────────────────────────────────────

  function showCard(...children) {
    card.replaceChildren(...children);
    card.hidden = false;
    keys.classList.add('is-off');
  }

  function hideCard() {
    card.hidden = true;
    card.replaceChildren();
    keys.classList.remove('is-off');
  }

  function readyCard(snap) {
    const pending = engine.pendingEntry;
    const minLength = Math.max(RULES.minLength, pending.minLength);
    showCard(
      h('.chip.chip--accent', `Round ${snap.roundIndex + 1} of ${snap.roundsPerSession}`),
      h('.pw__card-letters.t-display', snap.readyLabel),
      h('p.pw__card-sub', `Words that start with ${snap.readyLabel}, ${minLength} letters or more. Find ${pending.target} to clear the board.`),
    );
  }

  function completeCard(snap) {
    const sum = snap.roundSummary;
    const last = snap.roundIndex + 1 >= snap.roundsPerSession;
    showCard(
      h('.chip.chip--accent', `${sum.display}, round ${snap.roundIndex + 1}`),
      h('.pw__card-score.t-display', fmtNum(sum.score)),
      h('h2.pw__card-title.t-title', sum.cleared ? 'Board cleared' : `${sum.validWords} ${sum.validWords === 1 ? 'word' : 'words'} popped`),
      h(
        'p.pw__card-sub',
        sum.cleared ? `${sum.validWords} words, with a ${fmtNum(sum.boardClearBonus)} point bonus for clearing it.` : `The board wanted ${sum.target}.`,
        sum.bestStreak >= 3 ? ` Best run: ${sum.bestStreak} in a row.` : '',
      ),
      sum.missed?.length > 0 && h('p.t-micro', { style: { marginTop: '10px' } }, 'Also hiding in there'),
      sum.missed?.length > 0 &&
        h(
          '.pw__missed',
          sum.missed.map((w) => h('span.chip', w)),
        ),
      h(
        'button.btn.btn--primary',
        {
          onclick: () => {
            sfx.tap();
            haptic.light();
            engine.advance();
          },
        },
        last ? 'See results' : 'Next round',
      ),
    );
  }

  function showResults(snap) {
    if (finished) return;
    finished = true;
    const sum = snap.sessionSummary;
    const rec = snap.records || {};
    const cleared = sum.roundRows.filter((r) => r.validWords >= r.target).length;
    const nextLevel = rec.unlockedLevel || 0;
    ctx.finish({
      sparkles: cleared >= 3 ? 3 : cleared === 2 ? 2 : cleared === 1 || sum.validWords >= 8 ? 1 : 0,
      won: sum.validWords > 0,
      score: sum.totalScore,
      best: !!rec.score && sum.totalScore > 0,
      pills: [
        { label: 'Words', value: sum.validWords },
        { label: 'Per minute', value: sum.wordsPerMinute },
        { label: 'Longest', value: sum.longestWord ? sum.longestWord.toUpperCase() : '0' },
      ],
      note: nextLevel ? `Level ${nextLevel} unlocked: ${LEVELS[nextLevel].blurb} to start from.` : `${cleared} of ${sum.rounds} boards cleared.`,
      next: nextLevel ? { label: `Play level ${nextLevel}`, onTap: () => ctx.restart({ level: nextLevel }) } : null,
    });
  }

  // ── engine changes ────────────────────────────────────────────────

  function onChange(snap) {
    if (finished) return;
    const round = snap.round;

    if (snap.sessionScore !== lastScore) {
      ctx.stat(0, fmtNum(snap.sessionScore), { bump: true });
      lastScore = snap.sessionScore;
    }
    ctx.stat(2, `${Math.min(snap.roundIndex + 1, snap.roundsPerSession)}/${snap.roundsPerSession}`);

    // the clock ticks many times a second; keep that path light
    const secs = Math.ceil(snap.remainingMs / 1000);
    ctx.stat(1, String(secs), { alarm: snap.phase === PHASE.ROUND_ACTIVE && secs <= 5 });
    timerFill.style.transform = `scaleX(${snap.totalMs ? Math.max(0, snap.remainingMs / snap.totalMs) : 0})`;
    timer.classList.toggle('is-low', snap.phase === PHASE.ROUND_ACTIVE && secs <= 5);
    if (snap.phase === PHASE.ROUND_ACTIVE && secs <= 5 && secs > 0 && secs !== lastTick) {
      lastTick = secs;
      sfx.tick();
    }

    const phaseChanged = snap.phase !== lastPhase;
    lastPhase = snap.phase;

    if (round && round.roundId !== lastRoundId) {
      lastRoundId = round.roundId;
      lastTick = null;
      typed = '';
      board.replaceChildren();
      letters.textContent = round.entry.display;
      ruleLen.textContent = `${Math.max(RULES.minLength, round.entry.minLength)}+ letters`;
      ruleDiff.textContent = DIFFICULTY[round.entry.difficulty].label;
      drawEntry();
    }
    if (round) drawBoard(round, snap.phase === PHASE.ROUND_COMPLETE);

    if (phaseChanged) {
      switch (snap.phase) {
        case PHASE.ROUND_READY:
          readyCard(snap);
          sfx.start();
          ctx.life.after(RULES.readyMs + 400, () => engine.startQueuedRound());
          break;
        case PHASE.ROUND_ACTIVE:
          hideCard();
          drawEntry();
          break;
        case PHASE.ROUND_COMPLETE:
          clearTimeout(noteTimer);
          note.replaceChildren();
          sfx.good();
          haptic.success();
          completeCard(snap);
          break;
        case PHASE.RESULTS:
          hideCard();
          showResults(snap);
          break;
        default:
          break;
      }
    }

    // the note line only needs redrawing when the clue or the offer changes
    const hintKey = snap.phase === PHASE.ROUND_ACTIVE ? `${snap.hint ? snap.hint.text : ''}|${snap.hintAvailable}` : '';
    if (hintKey !== lastHintKey) {
      lastHintKey = hintKey;
      if (!note.querySelector('.is-bad, .is-warn')) drawHint();
    }
  }

  let unsubscribe = () => {};
  showCard(h('p.pw__card-sub', 'Blowing bubbles…'));

  (async () => {
    const dictionary = await loadDictionary();
    const progress = new Progress();
    await progress.load();
    if (ctx.life.dead) return;
    engine = new Engine({ dictionary, progress, recentSequenceIds: progress.data.recentSequenceIds || [] });
    ctx.expose({ engine, dictionary });
    unsubscribe = engine.subscribe(onChange);
    const level = Math.min(ctx.level || progress.data.levelsUnlocked || 1, progress.data.levelsUnlocked || 1);
    ctx.setSub(`${LEVELS[level].label}, ${LEVELS[level].blurb}`);
    engine.beginSession(level);
  })();

  return {
    inProgress: () => !finished && !!engine && engine.getSnapshot().sessionScore > 0,
    pause() {
      ctx.life.clearTimers();
      engine?.pause();
      // cover the bubbles so a pause is not free thinking time
      board.style.visibility = 'hidden';
    },
    resume() {
      board.style.visibility = '';
      if (!engine) return;
      const phase = engine.getSnapshot().phase;
      if (phase === PHASE.PAUSED) engine.resume();
      else if (phase === PHASE.ROUND_READY) ctx.life.after(RULES.readyMs, () => engine.startQueuedRound());
    },
    destroy() {
      clearTimeout(noteTimer);
      unsubscribe();
      engine?.destroy();
    },
  };
}

export default {
  id: 'pop-words',
  name: 'Pop Words',
  tagline: 'Type every word you can spot',
  accent: '#ff4fa0',
  glyph: glyphs['pop-words'],
  leaveNote: 'This session will not count.',
  howTo: [
    { title: 'Read the letters', text: 'Each round gives you opening letters, like BR. They are already typed for you.' },
    { title: 'Finish the word', text: 'Type the rest of any word that starts that way and press Pop. BRAVE, BREAD, BRIDGE.' },
    { title: 'Clear the board', text: 'Every word pops a bubble. Pop them all before the clock runs out for a bonus.' },
  ],
  lobby(store) {
    const p = readProgress(store);
    const unlocked = Math.max(1, Math.min(3, p?.levelsUnlocked || 1));
    return {
      stats: p?.sessionsPlayed
        ? [
            { label: 'Words popped', value: fmtNum(p.lifetimeValidWords) },
            { label: 'Longest', value: (p.longestWord || '').toUpperCase() || '0' },
          ]
        : [],
      levels: {
        style: 'list',
        title: 'Choose a level',
        unlocked,
        current: unlocked,
        cta: (n) => `Play level ${n}`,
        items: [1, 2, 3].map((n) => ({
          id: n,
          label: `${LEVELS[n].blurb} to start from`,
          blurb: n === 1 ? 'Short openings, roomy clocks' : n === 2 ? 'Longer openings, tighter clocks' : 'The trickiest openings of all',
          lockedHint: `Finish a level ${n - 1} session to unlock`,
          best: p?.bestByLevel?.[n]?.score ? fmtNum(p.bestByLevel[n].score) : '',
        })),
      },
    };
  },
  summary(store) {
    const p = readProgress(store);
    const best = p ? Math.max(0, ...[1, 2, 3].map((n) => p.bestByLevel?.[n]?.score || 0)) : 0;
    return { best: best ? fmtNum(best) : null, detail: p?.sessionsPlayed ? `${fmtNum(p.lifetimeValidWords)} words popped` : null };
  },
  mount,
};
