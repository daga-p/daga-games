// One drawn logo per game, on a 120 grid. Used on the hub tiles and in each game's lobby,
// so a game is recognisable before its name is read. Each one has a little face of its own.

const FONT = `font-family="'Bricolage Grotesque Variable', sans-serif" font-weight="800"`;
const INK = '#2b1036';

const n = (v) => Math.round(v * 100) / 100;

/** Two eyes, a smile and a blush, centred on (x, y). s scales the whole face. */
function face(x, y, s = 1, { blush = '#ff6fa3', wink = false } = {}) {
  const ex = n(6 * s);
  const r = n(2.7 * s);
  const left = wink
    ? `<path d="M${n(x - ex - r)} ${n(y - 0.5 * s)}q${r} ${n(-2.6 * s)} ${n(2 * r)} 0" stroke="${INK}" stroke-width="${n(1.9 * s)}" stroke-linecap="round"/>`
    : `<circle cx="${n(x - ex)}" cy="${n(y - s)}" r="${r}" fill="${INK}"/><circle cx="${n(x - ex + 0.9 * s)}" cy="${n(y - 2 * s)}" r="${n(0.95 * s)}" fill="#fff"/>`;
  return `<g>
    ${left}
    <circle cx="${n(x + ex)}" cy="${n(y - s)}" r="${r}" fill="${INK}"/><circle cx="${n(x + ex + 0.9 * s)}" cy="${n(y - 2 * s)}" r="${n(0.95 * s)}" fill="#fff"/>
    <path d="M${n(x - 4 * s)} ${n(y + 4 * s)}q${n(4 * s)} ${n(4.4 * s)} ${n(8 * s)} 0" stroke="${INK}" stroke-width="${n(1.9 * s)}" stroke-linecap="round"/>
    <ellipse cx="${n(x - 11.5 * s)}" cy="${n(y + 4 * s)}" rx="${n(3.4 * s)}" ry="${n(2.1 * s)}" fill="${blush}" opacity=".6"/>
    <ellipse cx="${n(x + 11.5 * s)}" cy="${n(y + 4 * s)}" rx="${n(3.4 * s)}" ry="${n(2.1 * s)}" fill="${blush}" opacity=".6"/>
  </g>`;
}

/** The app's four-point sparkle, centred on (x, y) with radius r. */
const sparkle = (x, y, r, fill = '#fff1c9') =>
  `<path d="M${x} ${n(y - r)}c${n(r * 0.06)} ${n(r * 0.52)} ${n(r * 0.24)} ${n(r * 0.8)} ${r} ${r}-${n(r * 0.76)} ${n(r * 0.2)}-${n(r * 0.94)} ${n(r * 0.48)}-${r} ${r}-${n(r * 0.06)}-${n(r * 0.52)}-${n(r * 0.24)}-${n(r * 0.8)}-${r}-${r} ${n(r * 0.76)}-${n(r * 0.2)} ${n(r * 0.94)}-${n(r * 0.48)} ${r}-${r}z" fill="${fill}"/>`;

export const glyphs = {
  // A happy bubble with its letter friends.
  'pop-words': `
<svg viewBox="0 0 120 120" fill="none" aria-hidden="true">
  <defs>
    <radialGradient id="gpw-a" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(38 36) scale(64)">
      <stop stop-color="#ffc4e0"/><stop offset=".55" stop-color="#ff4fa0"/><stop offset="1" stop-color="#c2257a"/>
    </radialGradient>
    <radialGradient id="gpw-b" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(84 76) scale(34)">
      <stop stop-color="#d5c6ff"/><stop offset=".6" stop-color="#9b7bff"/><stop offset="1" stop-color="#6a48d8"/>
    </radialGradient>
  </defs>
  <circle cx="48" cy="54" r="37" fill="url(#gpw-a)"/>
  <path d="M23 42c4-11 12-17 23-19" stroke="#fff" stroke-width="4.5" stroke-linecap="round" opacity=".75"/>
  ${face(48, 58, 1.5, { blush: '#ffd0e6', wink: true })}
  <circle cx="92" cy="86" r="21" fill="url(#gpw-b)"/>
  <path d="M79 79c2-5 6-8 11-9" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".7"/>
  <text x="92" y="96" text-anchor="middle" font-size="27" fill="#fff" ${FONT}>A</text>
  <circle cx="96" cy="32" r="14" fill="#ffc062"/>
  <path d="M88 28c1-3 3-5 6-5.6" stroke="#fff" stroke-width="2.5" stroke-linecap="round" opacity=".8"/>
  <text x="96" y="38" text-anchor="middle" font-size="17" fill="${INK}" ${FONT}>b</text>
  <circle cx="20" cy="100" r="6" fill="#4fe0b0"/>
  ${sparkle(72, 12, 6)}
</svg>`,

  // Three tiles lit on a 3 by 3 board. The middle one is pleased with itself.
  'grid-recall': `
<svg viewBox="0 0 120 120" fill="none" aria-hidden="true">
  <defs>
    <linearGradient id="ggr-a" x1="0" y1="0" x2="1" y2="1">
      <stop stop-color="#d3c4ff"/><stop offset="1" stop-color="#7d58f5"/>
    </linearGradient>
  </defs>
  <g fill="#ffffff" fill-opacity=".14">
    <rect x="43" y="6" width="34" height="34" rx="10"/><rect x="80" y="6" width="34" height="34" rx="10"/>
    <rect x="6" y="43" width="34" height="34" rx="10"/><rect x="80" y="43" width="34" height="34" rx="10"/>
    <rect x="6" y="80" width="34" height="34" rx="10"/><rect x="43" y="80" width="34" height="34" rx="10"/>
  </g>
  <g fill="url(#ggr-a)">
    <rect x="6" y="6" width="34" height="34" rx="10"/>
    <rect x="80" y="80" width="34" height="34" rx="10"/>
  </g>
  <rect x="41" y="41" width="38" height="38" rx="11" fill="#e6dcff"/>
  <rect x="41" y="41" width="38" height="38" rx="11" fill="url(#ggr-a)" opacity=".55"/>
  ${face(60, 59, 1.15, { blush: '#ff8fb8' })}
  ${sparkle(23, 23, 9, '#fff')}
  ${sparkle(97, 97, 9, '#fff')}
</svg>`,

  // A little pink engine with a face plate and a puff of heart steam.
  'pink-express': `
<svg viewBox="0 0 120 120" fill="none" aria-hidden="true">
  <defs>
    <linearGradient id="gpe-a" x1="0" y1="0" x2="0" y2="1">
      <stop stop-color="#ffc9dd"/><stop offset="1" stop-color="#ff6fa3"/>
    </linearGradient>
  </defs>
  <path d="M4 104h112" stroke="#fff" stroke-opacity=".3" stroke-width="4" stroke-linecap="round"/>
  <path d="M16 104v6M38 104v6M60 104v6M82 104v6M104 104v6" stroke="#fff" stroke-opacity=".2" stroke-width="4" stroke-linecap="round"/>
  <rect x="72" y="32" width="36" height="52" rx="9" fill="#ff4fa0"/>
  <rect x="67" y="25" width="46" height="11" rx="5.5" fill="#fff1c9"/>
  <rect x="81" y="44" width="18" height="17" rx="5" fill="#fff" fill-opacity=".9"/>
  <rect x="26" y="52" width="58" height="34" rx="13" fill="url(#gpe-a)"/>
  <rect x="46" y="34" width="13" height="22" rx="3.5" fill="#ff4fa0"/>
  <rect x="42" y="29" width="21" height="9" rx="4.5" fill="#fff1c9"/>
  <path d="M52.5 10c-3.2-4.4-9-3.2-9 1.8 0 4.6 9 9.8 9 9.8s9-5.2 9-9.8c0-5-5.8-6.2-9-1.8z" fill="#fff" opacity=".92"/>
  <path d="M30 5.5c-1.8-2.5-5-1.8-5 1 0 2.6 5 5.5 5 5.5s5-2.9 5-5.5c0-2.8-3.2-3.5-5-1z" fill="#ffb3d1" opacity=".85"/>
  <circle cx="30" cy="68" r="21" fill="#fff6ec"/>
  <circle cx="30" cy="68" r="21" stroke="#ff4fa0" stroke-width="3.5"/>
  ${face(30, 67, 1.25, { blush: '#ff8fb8' })}
  <rect x="8" y="82" width="104" height="10" rx="5" fill="#9b7bff"/>
  <g fill="#1a0b26"><circle cx="34" cy="96" r="11"/><circle cx="63" cy="96" r="11"/><circle cx="92" cy="96" r="11"/></g>
  <g fill="#ffc062"><circle cx="34" cy="96" r="5"/><circle cx="63" cy="96" r="5"/><circle cx="92" cy="96" r="5"/></g>
</svg>`,

  // A golden bow whose knot has seen you before.
  'pretty-familiar': `
<svg viewBox="0 0 120 120" fill="none" aria-hidden="true">
  <defs>
    <linearGradient id="gpf-a" x1="0" y1="0" x2="1" y2="1">
      <stop stop-color="#ffe6b3"/><stop offset="1" stop-color="#ff9d4d"/>
    </linearGradient>
    <linearGradient id="gpf-b" x1="1" y1="0" x2="0" y2="1">
      <stop stop-color="#ffd58c"/><stop offset="1" stop-color="#ff7fab"/>
    </linearGradient>
  </defs>
  <path d="M54 68L30 108l14-4 6 12 16-42z" fill="#ff9d4d"/>
  <path d="M66 68l24 40-14-4-6 12-16-42z" fill="#ffb25e"/>
  <path d="M58 58C40 30 14 24 8 40c-6 15 4 38 19 42 13 3 25-8 31-24z" fill="url(#gpf-a)"/>
  <path d="M62 58c18-28 44-34 50-18 6 15-4 38-19 42-13 3-25-8-31-24z" fill="url(#gpf-b)"/>
  <path d="M18 44c6-7 17-5 27 6" stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity=".55"/>
  <path d="M102 44c-6-7-17-5-27 6" stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity=".55"/>
  <rect x="42" y="40" width="36" height="38" rx="15" fill="#fff4d6"/>
  <rect x="42" y="40" width="36" height="38" rx="15" stroke="#ffb25e" stroke-width="2.5"/>
  ${face(60, 58, 1.1, { blush: '#ff8fb8' })}
  ${sparkle(100, 14, 7)}
  ${sparkle(16, 16, 4.5)}
</svg>`,

  // A cheerful little ship with a flag, out on the waves.
  battleships: `
<svg viewBox="0 0 120 120" fill="none" aria-hidden="true">
  <defs>
    <linearGradient id="gbs-a" x1="0" y1="0" x2="0" y2="1">
      <stop stop-color="#c9eeff"/><stop offset="1" stop-color="#3aa8e8"/>
    </linearGradient>
  </defs>
  <circle cx="92" cy="28" r="17" stroke="#ff4fa0" stroke-width="3.5" opacity=".9"/>
  <circle cx="92" cy="28" r="5.5" fill="#ff4fa0"/>
  <path d="M92 5v9M92 42v9M69 28h9M106 28h9" stroke="#ff4fa0" stroke-width="3.5" stroke-linecap="round"/>
  <path d="M40 16v34" stroke="#fff" stroke-width="4" stroke-linecap="round"/>
  <path d="M43 16l21 8.5-21 8.5z" fill="#ffc062"/>
  <rect x="24" y="46" width="46" height="22" rx="7" fill="#eef9ff"/>
  <circle cx="38" cy="57" r="4.5" fill="#5cc8ff"/><circle cx="56" cy="57" r="4.5" fill="#5cc8ff"/>
  <path d="M6 66h102l-10 27a10 10 0 0 1-9.4 6.5H26a10 10 0 0 1-9-5.6z" fill="url(#gbs-a)"/>
  <path d="M12 72h90" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".55"/>
  ${face(56, 84, 1.25, { blush: '#ff8fb8' })}
  <path d="M2 106c8-6 14-6 22 0s14 6 22 0 14-6 22 0 14 6 22 0 14-6 22 0" stroke="#5cc8ff" stroke-width="5" stroke-linecap="round" opacity=".85"/>
  <path d="M10 116c8-6 14-6 22 0s14 6 22 0 14-6 22 0 14 6 22 0" stroke="#9b7bff" stroke-width="4" stroke-linecap="round" opacity=".6"/>
</svg>`,

  // Three test tubes. The full one is very proud.
  pourfect: `
<svg viewBox="0 0 120 120" fill="none" aria-hidden="true">
  <defs>
    <clipPath id="gpo-1"><path d="M8 26h26v66a13 13 0 0 1-26 0z"/></clipPath>
    <clipPath id="gpo-2"><path d="M42 12h36v82a18 18 0 0 1-36 0z"/></clipPath>
    <clipPath id="gpo-3"><path d="M86 26h26v66a13 13 0 0 1-26 0z"/></clipPath>
  </defs>
  <g clip-path="url(#gpo-1)">
    <rect x="8" y="86" width="26" height="22" fill="#ff4fa0"/><rect x="8" y="68" width="26" height="18" fill="#ffc062"/><rect x="8" y="52" width="26" height="16" fill="#9b7bff"/>
  </g>
  <g clip-path="url(#gpo-2)">
    <rect x="42" y="30" width="36" height="84" fill="#4fe0b0"/>
    <rect x="42" y="30" width="36" height="7" fill="#a8f5dc"/>
  </g>
  <g clip-path="url(#gpo-3)">
    <rect x="86" y="86" width="26" height="22" fill="#9b7bff"/><rect x="86" y="70" width="26" height="16" fill="#ff4fa0"/>
  </g>
  <g stroke="#fff" stroke-opacity=".8" stroke-width="3.5" stroke-linecap="round">
    <path d="M8 24v68a13 13 0 0 0 26 0V24M4 24h34"/>
    <path d="M42 10v84a18 18 0 0 0 36 0V10M37 10h46"/>
    <path d="M86 24v68a13 13 0 0 0 26 0V24M82 24h34"/>
  </g>
  <g stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".5"><path d="M15 58v22M93 74v10"/></g>
  ${face(60, 66, 1.25, { blush: '#ff8fb8' })}
  ${sparkle(100, 9, 6.5)}
  <path d="M21 4c2.6 4 4.5 6.6 4.5 9a4.5 4.5 0 0 1-9 0c0-2.4 1.9-5 4.5-9z" fill="#ff8fb8"/>
</svg>`,

  // The pup, with a bow.
  puppydoku: `
<svg viewBox="0 0 120 120" fill="none" aria-hidden="true">
  <defs>
    <linearGradient id="gpd-a" x1="0" y1="0" x2="0" y2="1">
      <stop stop-color="#ffe2c4"/><stop offset="1" stop-color="#ffb47d"/>
    </linearGradient>
  </defs>
  <path d="M30 34C14 30 4 44 6 62c2 14 10 22 20 20 8-2 10-14 10-26z" fill="#c9703a"/>
  <path d="M90 34c16-4 26 10 24 28-2 14-10 22-20 20-8-2-10-14-10-26z" fill="#c9703a"/>
  <path d="M60 18c24 0 40 16 40 42 0 28-16 46-40 46S20 88 20 60c0-26 16-42 40-42z" fill="url(#gpd-a)"/>
  <path d="M60 60c12 0 22 8 22 20 0 13-9 22-22 22s-22-9-22-22c0-12 10-20 22-20z" fill="#fff6ec"/>
  <path d="M38 34c4-8 12-12 20-12-2 10-8 18-18 22z" fill="#c9703a" opacity=".85"/>
  <ellipse cx="43" cy="54" rx="5" ry="6" fill="${INK}"/><ellipse cx="77" cy="54" rx="5" ry="6" fill="${INK}"/>
  <circle cx="44.5" cy="52" r="1.8" fill="#fff"/><circle cx="78.5" cy="52" r="1.8" fill="#fff"/>
  <path d="M52 70c0-4 4-6 8-6s8 2 8 6-4 7-8 7-8-3-8-7z" fill="${INK}"/>
  <path d="M60 77v6M60 83c-4 5-11 4-12-2M60 83c4 5 11 4 12-2" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>
  <path d="M54 88c0 6 3 10 6 10s6-4 6-10z" fill="#ff6fa3"/>
  <ellipse cx="33" cy="68" rx="6" ry="4" fill="#ff8fb8" opacity=".6"/><ellipse cx="87" cy="68" rx="6" ry="4" fill="#ff8fb8" opacity=".6"/>
  <path d="M84 24c-6-9-18-9-17 0 .8 5.4 9 7 17 3 8 4 16.2 2.4 17-3 1-9-11-9-17 0z" fill="#ff4fa0"/>
  <circle cx="84" cy="25.5" r="4.6" fill="#ffc2dc"/>
  ${sparkle(14, 18, 6)}
</svg>`,

  // Four quarter tiles that make a flower, with a sunny middle.
  mosaic: `
<svg viewBox="0 0 120 120" fill="none" aria-hidden="true">
  <defs><clipPath id="gmo-c"><rect x="6" y="6" width="108" height="108" rx="22"/></clipPath></defs>
  <g clip-path="url(#gmo-c)">
    <rect x="6" y="6" width="108" height="108" fill="#2b1741"/>
    <path d="M6 6h54v54A54 54 0 0 1 6 6z" fill="#d9a8f0"/>
    <path d="M60 6h54v54A54 54 0 0 1 60 6z" fill="#ff4fa0" transform="rotate(90 87 33)"/>
    <path d="M6 60h54v54A54 54 0 0 1 6 60z" fill="#9b7bff" transform="rotate(-90 33 87)"/>
    <path d="M60 60h54v54A54 54 0 0 1 60 60z" fill="#ffc062" transform="rotate(180 87 87)"/>
    <path d="M60 6v108M6 60h108" stroke="#140a1f" stroke-width="3"/>
  </g>
  <rect x="6" y="6" width="108" height="108" rx="22" stroke="#fff" stroke-opacity=".25" stroke-width="2"/>
  <circle cx="60" cy="60" r="22" fill="#2b1741"/>
  <circle cx="60" cy="60" r="18" fill="#fff1c9"/>
  ${face(60, 59, 1.15, { blush: '#ff8fb8' })}
</svg>`,
};
