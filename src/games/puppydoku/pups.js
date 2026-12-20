// The six pups. One is yours from the start, the rest move in as you solve levels.

export const PUPS = [
  { id: 'coco', name: 'Coco', breed: 'Maltese', unlock: 0, body: '#FBF4EC', ear: '#F3E4D3', ears: 'fluffy', muzzle: '#FFFDFB' },
  { id: 'biscuit', name: 'Biscuit', breed: 'golden pup', unlock: 3, body: '#F5CE8B', ear: '#E3AC5F', ears: 'floppy', muzzle: '#FBE7C4' },
  { id: 'pancake', name: 'Pancake', breed: 'corgi', unlock: 6, body: '#F4A85C', ear: '#E28B3C', ears: 'pointy', muzzle: '#FFF3E2' },
  { id: 'fifi', name: 'Fifi', breed: 'toy poodle', unlock: 10, body: '#F3D7C8', ear: '#E8BCA6', ears: 'fluffy', muzzle: '#FAE9DE' },
  { id: 'noodle', name: 'Noodle', breed: 'dachshund', unlock: 15, body: '#C98A57', ear: '#A96B3D', ears: 'long', muzzle: '#E9C29A' },
  { id: 'reign', name: 'Reign', breed: 'royal pup', unlock: 20, body: '#F2C879', ear: '#DBA34F', ears: 'floppy', muzzle: '#FBE7C4', crown: true },
];

export const pupById = (id) => PUPS.find((p) => p.id === id) || PUPS[0];

const INK = '#4B2B46';

export function pupSVG(pup, { locked = false } = {}) {
  const p = typeof pup === 'string' ? pupById(pup) : pup;
  const w = 3;
  const body = locked ? '#3A2850' : p.body;
  const ear = locked ? '#33224A' : p.ear;
  const muzzle = locked ? '#44305C' : p.muzzle;
  const line = locked ? '#5A4372' : INK;
  const o = `stroke="${line}" stroke-width="${w}"`;

  let ears;
  if (p.ears === 'floppy') {
    ears = `<ellipse cx="21" cy="48" rx="11" ry="19" fill="${ear}" ${o} transform="rotate(14 21 48)"/><ellipse cx="79" cy="48" rx="11" ry="19" fill="${ear}" ${o} transform="rotate(-14 79 48)"/>`;
  } else if (p.ears === 'pointy') {
    ears = `<path d="M22 46 16 18Q30 22 38 32Z" fill="${ear}" ${o} stroke-linejoin="round"/><path d="M78 46 84 18Q70 22 62 32Z" fill="${ear}" ${o} stroke-linejoin="round"/>`;
  } else if (p.ears === 'long') {
    ears = `<ellipse cx="19" cy="56" rx="10" ry="23" fill="${ear}" ${o} transform="rotate(8 19 56)"/><ellipse cx="81" cy="56" rx="10" ry="23" fill="${ear}" ${o} transform="rotate(-8 81 56)"/>`;
  } else {
    ears = `<circle cx="22" cy="42" r="12" fill="${ear}" ${o}/><circle cx="78" cy="42" r="12" fill="${ear}" ${o}/><circle cx="30" cy="30" r="9" fill="${ear}" ${o}/><circle cx="70" cy="30" r="9" fill="${ear}" ${o}/>`;
  }
  const fluff = p.ears === 'fluffy' ? `<circle cx="50" cy="26" r="11" fill="${body}" ${o}/>` : '';
  const crown = p.crown
    ? `<path d="M36 16 42 26 50 14 58 26 64 16 62 30H38Z" fill="${locked ? '#5A4372' : '#F5B84C'}" stroke="${line}" stroke-width="2.6" stroke-linejoin="round"/>`
    : '';
  const face = locked
    ? ''
    : `<ellipse cx="50" cy="66" rx="15" ry="11" fill="${muzzle}"/>
      <circle cx="36" cy="72" r="5.5" fill="#F8A8BE" opacity=".75"/><circle cx="64" cy="72" r="5.5" fill="#F8A8BE" opacity=".75"/>
      <g class="pup__eyes"><circle cx="39" cy="53" r="4.4" fill="${INK}"/><circle cx="61" cy="53" r="4.4" fill="${INK}"/><circle cx="40.5" cy="51.5" r="1.4" fill="#fff"/><circle cx="62.5" cy="51.5" r="1.4" fill="#fff"/></g>
      <path d="M45 62Q50 58 55 62 50 68 45 62Z" fill="${INK}"/>
      <path d="M50 66v5M50 71q-5 5-9 1M50 71q5 5 9 1" fill="none" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M46 73q4 8 8 0-4 4-8 0Z" fill="#F27D9C"/>`;

  return `<svg class="pup" viewBox="0 0 100 100" aria-hidden="true">${ears}${fluff}${crown}<ellipse cx="50" cy="56" rx="31" ry="29" fill="${body}" ${o}/>${face}</svg>`;
}
