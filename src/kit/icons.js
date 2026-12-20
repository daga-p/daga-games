// The one icon set. 24px grid, 2px round strokes, drawn for this app.
// Filled glyphs (sparkle, play, heart) use currentColor as fill.

const stroke = (body) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;

const solid = (body) => `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${body}</svg>`;

/** Four-point sparkle path centred on 12,12. The app's star. */
export const SPARKLE_PATH =
  'M12 1.5c.5 5.2 2.3 8 9 10.5-6.7 2.5-8.5 5.3-9 10.5-.5-5.2-2.3-8-9-10.5 6.7-2.5 8.5-5.3 9-10.5z';

export const icons = {
  back: stroke('<path d="M15 5l-7 7 7 7"/>'),
  forward: stroke('<path d="M9 5l7 7-7 7"/>'),
  close: stroke('<path d="M6 6l12 12M18 6L6 18"/>'),
  pause: solid('<rect x="6" y="5" width="4.2" height="14" rx="1.6"/><rect x="13.8" y="5" width="4.2" height="14" rx="1.6"/>'),
  play: solid('<path d="M8 5.3v13.4a1 1 0 0 0 1.52.86l10.7-6.7a1 1 0 0 0 0-1.72L9.52 4.44A1 1 0 0 0 8 5.3z"/>'),
  undo: stroke('<path d="M8 6L4 10l4 4"/><path d="M4 10h10a6 6 0 0 1 0 12h-3"/>'),
  hint: stroke(
    '<path d="M9 18h6M10 21.5h4"/><path d="M12 2.5a6.5 6.5 0 0 0-4 11.6c.7.6 1 1.3 1 2.1V17h6v-.8c0-.8.3-1.5 1-2.1a6.5 6.5 0 0 0-4-11.6z"/>',
  ),
  restart: stroke('<path d="M4 4v5h5"/><path d="M4.6 9A8.5 8.5 0 1 1 3.5 12.5"/>'),
  sound: stroke('<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4z"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/>'),
  soundOff: stroke('<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/>'),
  haptic: stroke('<rect x="8" y="3.5" width="8" height="17" rx="2.2"/><path d="M4.5 9v6M2 10.5v3M19.5 9v6M22 10.5v3"/>'),
  games: stroke(
    '<rect x="3.5" y="3.5" width="7" height="7" rx="2.2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2.2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2.2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2.2"/>',
  ),
  stats: stroke('<path d="M5 20v-7M12 20V5M19 20v-10"/>'),
  settings: stroke('<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.2"/><circle cx="9" cy="17" r="2.2"/>'),
  lock: stroke('<rect x="5" y="10.5" width="14" height="10" rx="2.6"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>'),
  check: stroke('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
  sparkle: solid(`<path d="${SPARKLE_PATH}"/>`),
  heart: solid('<path d="M12 20.5s-8-4.7-8-10.6A4.4 4.4 0 0 1 12 7.3a4.4 4.4 0 0 1 8 2.6c0 5.9-8 10.6-8 10.6z"/>'),
  eye: stroke('<path d="M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>'),
  shuffle: stroke('<path d="M3 7h3.5c5 0 6 10 11 10H21"/><path d="M3 17h3.5c1.7 0 2.9-1.1 4-2.6M14 9.6C15 8.1 16.1 7 17.5 7H21"/><path d="M18.5 4.5L21 7l-2.5 2.5M18.5 14.5L21 17l-2.5 2.5"/>'),
  rotate: stroke('<path d="M20 4v5h-5"/><path d="M19.4 9A8.5 8.5 0 1 0 20.5 12.5"/>'),
  target: stroke('<circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="2.2"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/>'),
  paw: solid(
    '<ellipse cx="6.2" cy="10.2" rx="2" ry="2.6"/><ellipse cx="10" cy="6.2" rx="2" ry="2.7"/><ellipse cx="14" cy="6.2" rx="2" ry="2.7"/><ellipse cx="17.8" cy="10.2" rx="2" ry="2.6"/><path d="M12 11.2c-2.9 0-5.4 3-5.4 5.5 0 1.8 1.4 2.8 2.9 2.8 1 0 1.6-.5 2.5-.5s1.5.5 2.5.5c1.5 0 2.9-1 2.9-2.8 0-2.5-2.5-5.5-5.4-5.5z"/>',
  ),
  cross: stroke('<path d="M7 7l10 10M17 7L7 17"/>'),
  info: stroke('<circle cx="12" cy="12" r="9"/><path d="M9.7 9.3a2.4 2.4 0 1 1 3.3 2.5c-.7.4-1 .9-1 1.7"/><path d="M12 16.8v.1"/>'),
  clock: stroke('<circle cx="12" cy="12.5" r="8"/><path d="M12 8.5v4l2.5 2"/><path d="M9.5 2.5h5"/>'),
  flame: stroke('<path d="M12 21c3.9 0 6.5-2.7 6.5-6.3 0-3.6-2.7-5.4-3.6-8.2-1.5.9-2.2 2.3-2.3 3.8C11.3 8.6 10.8 5.6 8.6 3 8.5 6.8 5.5 9.2 5.5 14.3 5.5 18.2 8.1 21 12 21z"/>'),
  trophy: stroke('<path d="M8 4h8v6a4 4 0 0 1-8 0V4z"/><path d="M8 6H4.5v1.5A3.5 3.5 0 0 0 8 11M16 6h3.5v1.5A3.5 3.5 0 0 1 16 11M12 14v4M8.5 20.5h7"/>'),
  trash: stroke('<path d="M4.5 6.5h15M9.5 6.5V4.5h5v2M6.5 6.5l.9 12.2a2 2 0 0 0 2 1.8h5.2a2 2 0 0 0 2-1.8l.9-12.2"/>'),
  plus: stroke('<path d="M12 5v14M5 12h14"/>'),
  bolt: solid('<path d="M13.5 2L5 13.5h5.5L9.5 22 19 10h-6l.5-8z"/>'),
  backspace: stroke('<path d="M9 5h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-6-7 6-7z"/><path d="M12 9.5l5 5M17 9.5l-5 5"/>'),
  enter: stroke('<path d="M20 5v7a3 3 0 0 1-3 3H5"/><path d="M9 11l-4 4 4 4"/>'),
  ship: stroke('<path d="M3 14.5h18l-2.2 4.2a2 2 0 0 1-1.8 1.1H7a2 2 0 0 1-1.8-1.1L3 14.5z"/><path d="M7 14.5V10h7l3 4.5M12 10V5.5M12 5.5l4 2-4 2"/>'),
  swap: stroke('<path d="M7 4L3 8l4 4"/><path d="M3 8h13M17 12l4 4-4 4"/><path d="M21 16H8"/>'),
};

/** A row of three sparkles, `count` of them lit. */
export function sparkleRow(count, max = 3) {
  let out = '<span class="sparkles" role="img" aria-label="' + count + ' of ' + max + ' sparkles">';
  for (let i = 0; i < max; i++) {
    out += `<svg viewBox="0 0 24 24" fill="currentColor" class="${i < count ? 'is-on' : ''}" aria-hidden="true"><path d="${SPARKLE_PATH}"/></svg>`;
  }
  return out + '</span>';
}
