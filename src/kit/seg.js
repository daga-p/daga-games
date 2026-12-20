import { h } from './dom.js';
import { sfx } from './sound.js';
import { haptic } from './haptics.js';

/**
 * A segmented control with a sliding thumb.
 * segmented({ options: [{ id, label, icon? }], value, onChange, label }) → { el, set(id, silent), get() }
 */
export function segmented({ options, value, onChange, label }) {
  let current = value ?? options[0].id;
  const thumb = h('i.seg__thumb');
  const buttons = options.map((opt) =>
    h('button.seg__opt', { type: 'button', onclick: () => set(opt.id) }, opt.icon && h('span.seg__icon', { html: opt.icon }), h('span', opt.label)),
  );
  const el = h('.seg', { role: 'group', 'aria-label': label, style: { '--n': options.length } }, thumb, buttons);

  function paint() {
    const index = Math.max(0, options.findIndex((o) => o.id === current));
    el.style.setProperty('--i', index);
    buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(i === index)));
  }

  function set(id, silent = false) {
    if (id === current) return;
    current = id;
    paint();
    if (!silent) {
      sfx.tap();
      haptic.select();
      onChange?.(id);
    }
  }

  paint();
  return { el, set, get: () => current };
}
