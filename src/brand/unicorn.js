// The Daga Games unicorn. Drawn for this app: a sleepy, proud unicorn whose
// mane is made of the game colours.

const MANE = ['#ff4fa0', '#ffa36b', '#ffc062', '#4fe0b0', '#5cc8ff', '#9b7bff'];

const SPARKLE = (cx, cy, r, fill) => {
  const k = r * 0.2;
  return `<path d="M${cx} ${cy - r}c${k * 0.25} ${r * 0.5} ${k} ${r * 0.76} ${r} ${r}c${-r + k} ${r * 0.24} ${-r + k * 0.25} ${r * 0.5} ${-r} ${r}c${-k * 0.25} ${-r * 0.5} ${-k} ${-r * 0.76} ${-r} ${-r}c${r - k} ${-r * 0.24} ${r - k * 0.25} ${-r * 0.5} ${r} ${-r}z" fill="${fill}"/>`;
};

/** The unicorn's body, on a 128 grid. `id` keeps gradient ids unique. */
function body(id) {
  return `
  <defs>
    <linearGradient id="${id}-horn" x1="78" y1="44" x2="104" y2="2" gradientUnits="userSpaceOnUse">
      <stop stop-color="#ffc062"/><stop offset="1" stop-color="#fff1c9"/>
    </linearGradient>
    <linearGradient id="${id}-coat" x1="44" y1="24" x2="92" y2="126" gradientUnits="userSpaceOnUse">
      <stop stop-color="#ffffff"/><stop offset="1" stop-color="#efd9f6"/>
    </linearGradient>
  </defs>

  <path d="M52 30C30 30 14 46 12 70c-1 12 3 22 3 22s6-12 12-20c6-9 14-18 22-26z" fill="${MANE[5]}"/>
  <path d="M54 34C36 38 24 54 22 76c-1 14 4 28 4 28s4-16 10-27c5-10 12-20 20-28z" fill="${MANE[4]}"/>
  <path d="M56 40C42 48 34 62 33 82c-1 14 3 30 3 30s5-18 10-30c4-10 9-20 14-29z" fill="${MANE[3]}"/>

  <path d="M38 132C38 102 43 62 56 44c4-8 12-13 20-11 6 1 10 5 14 11 7 10 14 22 19 32 4 8 2 16-5 20-6 3-13 2-19-2l-7-5c-1 12 5 28 16 43z" fill="url(#${id}-coat)"/>
  <path d="M78 89c-1 12 5 28 16 43h-8c-8-13-12-28-12-46z" fill="#e3c8ee" opacity=".7"/>

  <path d="M56 38c-3-10-2-20 3-28 6 6 10 14 11 24z" fill="url(#${id}-coat)"/>
  <path d="M60 33c-1-6-1-11 1-16 3 4 5 9 6 14z" fill="#ffc4dd"/>

  <path d="M72 36L102 2 84 44z" fill="url(#${id}-horn)"/>
  <path d="M79 28l9 6M86 20l7 5M93 12l4 3" stroke="#f79a3c" stroke-width="2.2" stroke-linecap="round" opacity=".7"/>

  <path d="M58 30C44 42 40 60 42 80c1 12 6 24 6 24s2-16 5-28c3-11 6-22 10-32z" fill="${MANE[2]}"/>
  <path d="M60 28C50 44 49 60 52 76c2 9 6 16 6 16s0-13 2-23c2-10 4-22 8-33z" fill="${MANE[1]}"/>
  <path d="M60 26c8-6 18-4 24 4 2 6 1 12-4 16 0-7-4-12-10-14-4-1-8 0-12 3z" fill="${MANE[0]}"/>
  <path d="M61 26c-6 10-7 22-4 34 1-10 5-19 12-26z" fill="${MANE[0]}"/>

  <path d="M80 62c4 4 10 4 14 0" stroke="#3a1d4d" stroke-width="2.6" stroke-linecap="round"/>
  <path d="M80 62l-3 2M84.5 65l-1.5 3M90 65.5l.5 3" stroke="#3a1d4d" stroke-width="2" stroke-linecap="round"/>
  <ellipse cx="88" cy="76" rx="7" ry="4.5" fill="#ff8fb8" opacity=".55"/>
  <ellipse cx="103" cy="79" rx="1.8" ry="2.4" fill="#3a1d4d" opacity=".75"/>
  <path d="M95 88c3 1 6 0 8-2" stroke="#3a1d4d" stroke-width="2" stroke-linecap="round" opacity=".7"/>`;
}

/**
 * The unicorn on its own, for headers and empty spaces.
 * @param {{ size?: number, id?: string, sparkles?: boolean }} [opts]
 */
export function unicornSVG({ size = 96, id = 'uni', sparkles = true } = {}) {
  return `<svg class="unicorn" width="${size}" height="${size}" viewBox="0 0 128 128" fill="none" role="img" aria-label="Daga Games unicorn">
  ${body(id)}
  ${sparkles ? SPARKLE(113, 32, 8, '#fff1c9') + SPARKLE(26, 22, 6, '#ffd9ec') + '<circle cx="117" cy="52" r="1.8" fill="#d9a8f0"/>' : ''}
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
    <radialGradient id="${id}-bg" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(74 50) rotate(90) scale(104)">
      <stop stop-color="#7a2f86"/><stop offset=".45" stop-color="#3a1a54"/><stop offset="1" stop-color="#170b24"/>
    </radialGradient>
    <clipPath id="${id}-clip"><rect width="128" height="128" rx="${rounded ? 29 : 0}"/></clipPath>
  </defs>
  <g clip-path="url(#${id}-clip)">
    <rect width="128" height="128" fill="url(#${id}-bg)"/>
    <circle cx="18" cy="100" r="1.2" fill="#fff" opacity=".7"/>
    <circle cx="108" cy="104" r="1.4" fill="#fff" opacity=".6"/>
    <circle cx="14" cy="34" r="1" fill="#fff" opacity=".6"/>
    <circle cx="44" cy="12" r="1.2" fill="#fff" opacity=".5"/>
    ${SPARKLE(112, 30, 8.5, '#fff1c9')}
    ${SPARKLE(22, 60, 5, '#ffd9ec')}
    ${SPARKLE(104, 112, 4, '#d9a8f0')}
    <g transform="translate(6 12) scale(.92)">${body(id)}</g>
  </g>
</svg>`;
}
