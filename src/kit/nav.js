// Screen changes. One screen is visible at a time; the old one fades out
// while the new one settles in.

const host = () => document.getElementById('screens');
let current = null;

/**
 * @param {{ el: HTMLElement, accent?: string, onLeave?: () => void }} screen
 * @param {{ back?: boolean }} [opts]
 */
export function show(screen, { back = false } = {}) {
  const prev = current;
  current = screen;

  if (prev) {
    prev.onLeave?.();
    prev.el.classList.remove('is-entering', 'from-back');
    prev.el.classList.add('is-leaving');
    const el = prev.el;
    setTimeout(() => el.remove(), 180);
  }

  setAccent(screen.accent);
  screen.el.classList.add('is-entering');
  if (back) screen.el.classList.add('from-back');
  host().append(screen.el);
  setTimeout(() => screen.el.classList.remove('is-entering', 'from-back'), 320);
}

export function setAccent(color) {
  document.getElementById('app').style.setProperty('--sky-accent', color || '#ff4fa0');
}

export function currentScreen() {
  return current;
}
