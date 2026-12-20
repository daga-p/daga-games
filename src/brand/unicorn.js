// The Daga Games unicorn. Drawn for this app: a small prancing unicorn with a
// pink and violet mane, a gold horn and a heart on her flank.

const INK = '#3d1b63';
const HOOF = '#b79bff';

const n = (v) => Math.round(v * 100) / 100;

const SPARKLE = (cx, cy, r, fill) => {
  const k = r * 0.2;
  return `<path d="M${n(cx)} ${n(cy - r)}c${n(k * 0.25)} ${n(r * 0.5)} ${n(k)} ${n(r * 0.76)} ${n(r)} ${n(r)}c${n(-r + k)} ${n(r * 0.24)} ${n(-r + k * 0.25)} ${n(r * 0.5)} ${n(-r)} ${n(r)}c${n(-k * 0.25)} ${n(-r * 0.5)} ${n(-k)} ${n(-r * 0.76)} ${n(-r)} ${n(-r)}c${n(r - k)} ${n(-r * 0.24)} ${n(r - k * 0.25)} ${n(-r * 0.5)} ${n(r)} ${n(-r)}z" fill="${fill}"/>`;
};

const HORN = 'M99.5 30C103 33.5 108 34.5 112 33L117.5 3Z';

// The outlined shapes, back to front, on a 128 grid: [path, fill, shine].
// `shine` is a soft highlight drawn straight after its shape, so the head and
// ear still sit in front of the mane's shine.
const shapes = (id) => [
  // tail
  [
    'M40 74C37 63 27 56 18 61C9 66 11 78 10.5 87C10 94 7 98.5 2.5 101C10 107.5 21.5 106 26.5 98C30.5 91 28 84 33 82C36 81 38.5 83 40.5 85Z',
    `url(#${id}-tail)`,
    'M34 70C29 63 21 63 18 69C15 75 18 83 16.5 90C16 94 14 97 11 99.5M35.5 78C31 74 26 75 25 80C24 85 26 90 22 96',
  ],
  // far back leg and hoof
  ['M51.5 94L52 116.6Q52.1 121.6 56.6 121.6L59.8 121.6Q64.3 121.6 64.2 116.6L63.8 94', '#e6d3f5'],
  ['M51.94 113.8L52 116.6Q52.1 121.6 56.6 121.6L59.8 121.6Q64.3 121.6 64.2 116.6L64.15 113.8Z', '#a488ec'],
  // torso
  ['M72 50C64 60 46 58.5 38 68C31.5 77 32.5 92 40 97.5C50 102.5 80 102.5 90 97.5C97.5 93 100.5 82 98.5 70C97 62 94 56 90 50Z', `url(#${id}-coat)`],
  // raised front leg and hoof
  [
    'M91 72.5C98.5 74 107 78 110.8 84.5C112.6 87.8 112 91 110.6 93.6L106.2 109.4Q105 113 101.4 112L97.6 111Q94 110 95 106.4L99.6 92.4C97.4 90.6 93.6 89.4 89 89',
    '#ffffff',
  ],
  ['M96.3 102.4L95 106.4Q94 110 97.6 111L101.4 112Q105 113 106.2 109.4L107.4 105Z', HOOF],
  // near legs and hooves
  ['M35.5 86C34.5 96 35.5 108 36 118.5Q36.2 124 41 124L45 124Q50 124 49.9 118.5C49.8 110 49.5 100 50.5 93', '#ffffff'],
  ['M35.9 115.5L36 118.5Q36.2 124 41 124L45 124Q50 124 49.9 118.5L49.85 115.5Z', HOOF],
  ['M74.5 93C75 101 75.2 110 75.3 118.5Q75.4 124 80.2 124L84.3 124Q89.2 124 89.1 118.5C89 108 89.6 99 90.5 90', '#ffffff'],
  ['M75.26 115.5L75.3 118.5Q75.4 124 80.2 124L84.3 124Q89.2 124 89.1 118.5L89.12 115.5Z', HOOF],
  // mane down the neck
  [
    'M90 24C80 19.5 68.5 25 66 36C64.5 43 66.5 48 62.5 53.5C57.5 59 54.5 66 56.5 74.5C61 74.5 64.5 72.5 66.5 69C66.8 74 65 79 61.5 82.5C69.5 84 77.5 80 81 73C82.2 76 82 79 81 82C87.5 78 90.5 70.5 89.5 62.5C88.5 55.5 85.5 50.5 86.5 43.5C87.5 36.5 91.5 31 90 24Z',
    `url(#${id}-hair)`,
    'M83 27.5C75 31 71.5 39 72.5 47C73.5 54 69.5 59 66 64M85.5 36C80 42 80 49 82 56C84 63 81 70 77 75',
  ],
  // head
  [
    'M79 45C78.5 32.5 89 25.5 100 26.5C110 27.5 117 34.5 118.2 43.5C123.2 45.6 125.6 50.6 124.6 56.8C123.5 63.8 117.2 68 110 67.2C103.6 71.6 91.6 71.4 85.4 66.4C80.6 61.6 79.3 53 79 45Z',
    '#ffffff',
  ],
  // ear
  ['M82.5 38C79.5 32 78.5 26 79.5 20.5C85.5 22 90 27 92 32.5Z', '#ffffff'],
  // fringe
  [
    'M85 36C85 28 92 22 100 23C105 23.5 109 26 111 30C114 30 117 28 118.5 25C120.5 30 118.5 36 113 38C108 39.5 104 37 101 34.5C96 32 90 33 85 36Z',
    `url(#${id}-hair)`,
    'M90 28.5C94 26.5 99 26.5 103 28.5',
  ],
  // horn
  [HORN, `url(#${id}-horn)`],
];

/** The whole unicorn on a 128 grid. `id` keeps gradient ids unique. */
function body(id) {
  const S = shapes(id);
  return `
  <defs>
    <linearGradient id="${id}-hair" x1="62" y1="24" x2="92" y2="84" gradientUnits="userSpaceOnUse">
      <stop stop-color="#ff5fae"/><stop offset=".55" stop-color="#c77dff"/><stop offset="1" stop-color="#8f74ff"/>
    </linearGradient>
    <linearGradient id="${id}-tail" x1="40" y1="62" x2="4" y2="104" gradientUnits="userSpaceOnUse">
      <stop stop-color="#ff5fae"/><stop offset=".6" stop-color="#c77dff"/><stop offset="1" stop-color="#8f74ff"/>
    </linearGradient>
    <linearGradient id="${id}-horn" x1="103" y1="32" x2="117" y2="4" gradientUnits="userSpaceOnUse">
      <stop stop-color="#ffb347"/><stop offset="1" stop-color="#ffe9a8"/>
    </linearGradient>
    <linearGradient id="${id}-coat" x1="60" y1="50" x2="66" y2="102" gradientUnits="userSpaceOnUse">
      <stop stop-color="#ffffff"/><stop offset="1" stop-color="#f1e2fb"/>
    </linearGradient>
    <clipPath id="${id}-hornclip"><path d="${HORN}"/></clipPath>
  </defs>
  <g stroke="#fff" fill="#fff" stroke-width="6.4" stroke-linejoin="round" stroke-linecap="round">${S.map(([d]) => `<path d="${d}"/>`).join('')}</g>
  <g stroke="${INK}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round">
    ${S.map(
      ([d, fill, shine]) =>
        `<path d="${d}" fill="${fill}"/>` + (shine ? `<path d="${shine}" fill="none" stroke="#fff" stroke-width="1.7" opacity=".4"/>` : ''),
    ).join('\n    ')}
  </g>
  <path d="M117.6 45.4C121.8 47.4 123.8 51.8 122.9 56.8C122 62.6 116.8 66.4 110.8 65.8C107 61.6 107.2 52.6 110.8 47.8C112.6 45.8 115.2 45 117.6 45.4Z" fill="#ecd6f9"/>
  <ellipse cx="99.5" cy="47.5" rx="3" ry="3.9" fill="${INK}"/>
  <circle cx="100.6" cy="46" r="1.1" fill="#fff"/>
  <circle cx="98.6" cy="49.5" r=".5" fill="#fff" opacity=".8"/>
  <ellipse cx="92" cy="56.5" rx="4.2" ry="2.8" fill="#ff9fc6" opacity=".8"/>
  <path d="M109.6 60C111.6 62.8 114.8 62.8 116.8 60.2" stroke="${INK}" stroke-width="1.7" stroke-linecap="round" fill="none"/>
  <ellipse cx="118.8" cy="52.6" rx="1" ry="1.3" fill="${INK}" opacity=".85"/>
  <path d="M83 34.2C81.4 30.6 81 27.4 81.4 24.8C84.8 26.4 87.2 29 88.6 32Z" fill="#ffb3d6"/>
  <g clip-path="url(#${id}-hornclip)" stroke="#f39a3b" stroke-width="1.25" stroke-linecap="round" opacity=".75" fill="none">
    <path d="M100 27.5C104 30 109 31 114 29.5M103 22C106.5 24.4 110.5 25.2 115 24M106.5 16.4C109.5 18.4 112.5 19 116 18M110 10.8C112 12.2 114.4 12.8 117 12.2"/>
  </g>
  <circle cx="107.4" cy="27.4" r=".8" fill="#fff"/><circle cx="111" cy="21.6" r=".7" fill="#fff"/><circle cx="113.7" cy="15.6" r=".55" fill="#fff"/>
  <path d="M48 85.6C43.4 82.2 41.4 80 41.4 77.5C41.4 75.4 43 73.9 45 73.9C46.2 73.9 47.3 74.6 48 75.6C48.7 74.6 49.8 73.9 51 73.9C53 73.9 54.6 75.4 54.6 77.5C54.6 80 52.6 82.2 48 85.6Z" fill="#ff5fae"/>`;
}

/**
 * The unicorn on its own, for headers and empty spaces.
 * @param {{ size?: number, id?: string, sparkles?: boolean }} [opts]
 */
export function unicornSVG({ size = 96, id = 'uni', sparkles = true } = {}) {
  return `<svg class="unicorn" width="${size}" height="${size}" viewBox="0 0 128 128" fill="none" role="img" aria-label="Daga Games unicorn">
  ${body(id)}
  ${sparkles ? SPARKLE(30, 30, 7, '#fff1c9') + SPARKLE(54, 16, 4, '#ffd9ec') + SPARKLE(118, 86, 4.5, '#d9c2ff') : ''}
</svg>`;
}

/**
 * The app mark: the unicorn in a plum night-sky tile. Used for the app icon,
 * the launch screen and the hub header. `rounded: false` gives a full square
 * for iOS, which rounds the corners itself.
 */
export function markSVG({ size = 64, id = 'mark', rounded = true } = {}) {
  return `<svg class="mark" width="${size}" height="${size}" viewBox="0 0 128 128" fill="none" role="img" aria-label="Daga Games">
  <defs>
    <radialGradient id="${id}-bg" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(66 56) rotate(90) scale(100)">
      <stop stop-color="#8a3597"/><stop offset=".5" stop-color="#3f1c5b"/><stop offset="1" stop-color="#170b24"/>
    </radialGradient>
    <clipPath id="${id}-clip"><rect width="128" height="128" rx="${rounded ? 29 : 0}"/></clipPath>
  </defs>
  <g clip-path="url(#${id}-clip)">
    <rect width="128" height="128" fill="url(#${id}-bg)"/>
    <circle cx="16" cy="96" r="1.2" fill="#fff" opacity=".7"/>
    <circle cx="112" cy="26" r="1.3" fill="#fff" opacity=".6"/>
    <circle cx="14" cy="40" r="1" fill="#fff" opacity=".6"/>
    <circle cx="70" cy="11" r="1.1" fill="#fff" opacity=".5"/>
    <circle cx="116" cy="100" r="1" fill="#fff" opacity=".5"/>
    ${SPARKLE(30, 30, 7.5, '#fff1c9')}
    ${SPARKLE(50, 16, 3.6, '#ffd9ec')}
    ${SPARKLE(112, 88, 4.4, '#d9c2ff')}
    <g transform="translate(12.6 14.6) scale(.8)">${body(id)}</g>
  </g>
</svg>`;
}
