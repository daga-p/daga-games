// Sparkles. A burst for a small win, a shower for a big one.

import { SPARKLE_PATH } from './icons.js';

const COLORS = ['#ff4fa0', '#ff8fb8', '#ffa36b', '#ffc062', '#4fe0b0', '#5cc8ff', '#9b7bff', '#d9a8f0', '#fff1c9'];

const host = () => document.getElementById('overlays');
const reduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

function particle(x, y, { dx, dy, size, color, ms, delay = 0, spin = 180, round = false }) {
  const el = document.createElement('div');
  el.className = 'fx-p';
  el.style.cssText = `left:${x}px;top:${y}px;width:${size}px;height:${size}px;color:${color};--dx:${dx}px;--dy:${dy}px;--spin:${spin}deg;animation-duration:${ms}ms;animation-delay:${delay}ms`;
  el.innerHTML = round
    ? '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="12" r="6"/></svg>'
    : `<svg viewBox="0 0 24 24" fill="currentColor"><path d="${SPARKLE_PATH}"/></svg>`;
  host().append(el);
  setTimeout(() => el.remove(), ms + delay + 60);
}

/** A ring of sparkles flying out from a point (page coordinates). */
export function burst(x, y, { count = 10, color, spread = 70 } = {}) {
  if (reduced()) return;
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + Math.random() * 0.6;
    const dist = spread * (0.55 + Math.random() * 0.6);
    particle(x, y, {
      dx: Math.cos(angle) * dist,
      dy: Math.sin(angle) * dist,
      size: 8 + Math.random() * 12,
      color: color || COLORS[(Math.random() * COLORS.length) | 0],
      ms: 520 + Math.random() * 320,
      spin: 90 + Math.random() * 220,
      round: i % 4 === 3,
    });
  }
}

/** Burst from the middle of an element. */
export function burstFrom(el, opts) {
  const r = el.getBoundingClientRect();
  burst(r.left + r.width / 2, r.top + r.height / 2, opts);
}

/** Sparkles raining down the whole screen: the results moment. */
export function shower({ count = 44 } = {}) {
  if (reduced()) return;
  const w = window.innerWidth;
  const hgt = window.innerHeight;
  for (let i = 0; i < count; i++) {
    const el = document.createElement('div');
    const size = 8 + Math.random() * 14;
    el.className = 'fx-fall';
    el.style.cssText = `left:${Math.random() * w}px;top:-30px;width:${size}px;height:${size}px;color:${COLORS[i % COLORS.length]};--dx:${(Math.random() - 0.5) * 120}px;--dy:${hgt + 60}px;--spin:${(Math.random() - 0.5) * 720}deg;animation-duration:${1500 + Math.random() * 1500}ms;animation-delay:${Math.random() * 700}ms`;
    el.innerHTML =
      i % 5 === 4
        ? '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="12" r="6"/></svg>'
        : `<svg viewBox="0 0 24 24" fill="currentColor"><path d="${SPARKLE_PATH}"/></svg>`;
    host().append(el);
    setTimeout(() => el.remove(), 3900);
  }
}

/** "+120" floating up from a point. */
export function floatText(x, y, text, color = 'var(--accent)') {
  const el = document.createElement('div');
  el.className = 'fx-float';
  el.textContent = text;
  el.style.cssText = `left:${x}px;top:${y}px;color:${color}`;
  host().append(el);
  setTimeout(() => el.remove(), 950);
}
