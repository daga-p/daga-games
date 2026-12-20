// Bottom sheets and toasts. Sheets carry pause, how-to-play and confirmations.

import { h } from './dom.js';
import { sfx } from './sound.js';
import { haptic } from './haptics.js';

const host = () => document.getElementById('overlays');

/**
 * @param {{
 *   title?: string, sub?: string, body?: Node | Node[], accent?: string,
 *   actions?: { label: string, kind?: 'primary'|'glass'|'text', icon?: string, onTap?: () => void, keepOpen?: boolean }[],
 *   dismissible?: boolean, onClose?: (reason: string) => void
 * }} opts
 */
export function openSheet({ title, sub, body, actions = [], accent, dismissible = true, onClose } = {}) {
  let closed = false;

  const close = (reason = 'close') => {
    if (closed) return;
    closed = true;
    wrap.classList.add('is-closing');
    setTimeout(() => wrap.remove(), 230);
    onClose?.(reason);
  };

  const sheet = h(
    '.sheet',
    { role: 'dialog', 'aria-modal': 'true', 'aria-label': title || 'Sheet' },
    h('.sheet__grab'),
    title && h('h2.sheet__title', title),
    sub && h('p.sheet__sub', sub),
    body && h('.sheet__body.scroll', body),
    actions.length > 0 &&
      h(
        '.sheet__actions',
        actions.map((a) =>
          h(
            `button.btn.btn--${a.kind || 'glass'}.btn--block`,
            {
              html: (a.icon || '') + `<span>${a.label}</span>`,
              onclick: () => {
                sfx.tap();
                haptic.light();
                if (!a.keepOpen) close('action');
                a.onTap?.();
              },
            },
          ),
        ),
      ),
  );

  const wrap = h(
    '.sheet-wrap',
    { style: accent ? { '--accent': accent } : null },
    h('.sheet-scrim', { onclick: () => dismissible && close('dismiss') }),
    sheet,
  );

  host().append(wrap);
  return { close, el: sheet };
}

let toastEl = null;
let toastTimer = 0;

/** A short message near the top of the playfield. */
export function toast(text, kind = '', ms = 1500) {
  clearTimeout(toastTimer);
  toastEl?.remove();
  toastEl = h(`.toast${kind ? '.toast--' + kind : ''}`, { role: 'status' }, text);
  host().append(toastEl);
  const el = toastEl;
  toastTimer = setTimeout(() => {
    el.classList.add('is-leaving');
    setTimeout(() => el.remove(), 200);
    if (toastEl === el) toastEl = null;
  }, ms);
}

export function clearToast() {
  clearTimeout(toastTimer);
  toastEl?.remove();
  toastEl = null;
}
