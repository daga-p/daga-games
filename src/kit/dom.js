// Tiny DOM helpers. No framework: every screen is plain elements.

/**
 * h('button.btn.btn--primary', { onclick, 'aria-label': 'Play' }, 'Play')
 * Tag string takes .classes and one #id. Children may be nodes, strings,
 * arrays, or null/false (skipped).
 */
export function h(spec, props, ...children) {
  const [tagAndId, ...classes] = spec.split('.');
  const [tag, id] = tagAndId.split('#');
  const el = document.createElement(tag || 'div');
  if (id) el.id = id;
  if (classes.length) el.className = classes.join(' ');

  if (props && (props instanceof Node || typeof props !== 'object' || Array.isArray(props))) {
    children.unshift(props);
    props = null;
  }

  if (props) {
    for (const [key, value] of Object.entries(props)) {
      if (value == null || value === false) continue;
      if (key === 'class') el.className += (el.className ? ' ' : '') + value;
      else if (key === 'style' && typeof value === 'object') setStyle(el, value);
      else if (key === 'html') el.innerHTML = value;
      else if (key === 'dataset') Object.assign(el.dataset, value);
      else if (key.startsWith('on') && typeof value === 'function') el.addEventListener(key.slice(2), value);
      else if (key in el && !key.startsWith('aria') && key !== 'role') el[key] = value;
      else el.setAttribute(key, value === true ? '' : value);
    }
  }
  append(el, children);
  return el;
}

/** Like Object.assign(el.style, ...) but also sets --custom-properties. */
export function setStyle(el, styles) {
  for (const [prop, value] of Object.entries(styles)) {
    if (value == null) continue;
    if (prop.startsWith('--')) el.style.setProperty(prop, value);
    else el.style[prop] = value;
  }
}

export function append(el, children) {
  for (const child of children.flat(Infinity)) {
    if (child == null || child === false) continue;
    el.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
  return el;
}

/** Turn an SVG/HTML string into a single element. */
export function html(markup) {
  const t = document.createElement('template');
  t.innerHTML = markup.trim();
  return t.content.firstElementChild;
}

const SVG_NS = 'http://www.w3.org/2000/svg';

/** Create an SVG element: s('circle', { cx: 4, cy: 4, r: 2 }) */
export function s(tag, attrs, ...children) {
  const el = document.createElementNS(SVG_NS, tag);
  if (attrs) {
    for (const [key, value] of Object.entries(attrs)) {
      if (value == null || value === false) continue;
      if (key.startsWith('on') && typeof value === 'function') el.addEventListener(key.slice(2), value);
      else if (key === 'html') el.innerHTML = value;
      else el.setAttribute(key, value);
    }
  }
  for (const child of children.flat(Infinity)) {
    if (child == null || child === false) continue;
    el.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
  return el;
}

export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));
export const nextFrame = () => new Promise((r) => requestAnimationFrame(() => r()));

export function fmtNum(n) {
  return Math.round(n || 0).toLocaleString('en-GB');
}

/** 83 -> "1:23" */
export function fmtClock(totalSeconds) {
  const sec = Math.max(0, Math.round(totalSeconds));
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
}

/** Count a number up inside an element. */
export function countUp(el, to, ms = 900, from = 0) {
  const start = performance.now();
  const tick = (now) => {
    const t = clamp((now - start) / ms, 0, 1);
    const eased = 1 - Math.pow(1 - t, 3);
    el.textContent = fmtNum(lerp(from, to, eased));
    if (t < 1 && el.isConnected) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

/** A bag of timers and listeners that can all be cancelled at once. */
export function scope() {
  const timers = new Set();
  const frames = new Set();
  const offs = new Set();
  let dead = false;
  return {
    get dead() {
      return dead;
    },
    after(ms, fn) {
      const id = setTimeout(() => {
        timers.delete(id);
        if (!dead) fn();
      }, ms);
      timers.add(id);
      return id;
    },
    cancel(id) {
      clearTimeout(id);
      timers.delete(id);
    },
    every(ms, fn) {
      const id = setInterval(() => !dead && fn(), ms);
      offs.add(() => clearInterval(id));
      return () => clearInterval(id);
    },
    frame(fn) {
      const id = requestAnimationFrame((t) => {
        frames.delete(id);
        if (!dead) fn(t);
      });
      frames.add(id);
      return id;
    },
    on(target, type, fn, opts) {
      target.addEventListener(type, fn, opts);
      const off = () => target.removeEventListener(type, fn, opts);
      offs.add(off);
      return off;
    },
    add(off) {
      offs.add(off);
    },
    clearTimers() {
      timers.forEach(clearTimeout);
      timers.clear();
      frames.forEach(cancelAnimationFrame);
      frames.clear();
    },
    destroy() {
      dead = true;
      timers.forEach(clearTimeout);
      frames.forEach(cancelAnimationFrame);
      offs.forEach((off) => off());
      timers.clear();
      frames.clear();
      offs.clear();
    },
  };
}
