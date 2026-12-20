// Five little warships, drawn from above on a 40-unit grid, bow pointing right.
// Colours come from CSS variables so a ship can be yours, the enemy's, or sunk.

const U = 40;

/** The outline of a surface ship: square-ish stern on the left, pointed bow on the right. */
function hull(L, m, bow) {
  const t = 4.4 + m;
  const b = 35.6 - m;
  const x0 = 2.5 + m;
  const tip = L - 2.5 - m * 1.7;
  const bs = L - bow - m * 0.4;
  const pinch = 5.2 - m * 0.5;
  return `M${x0 + 6} ${t}H${bs}C${bs + bow * 0.4} ${t + 0.6} ${tip - 1.6} ${20 - pinch} ${tip} 20C${tip - 1.6} ${20 + pinch} ${bs + bow * 0.4} ${b - 0.6} ${bs} ${b}H${x0 + 6}C${x0 + 2} ${b} ${x0} ${b - 3} ${x0} ${b - 7}V${t + 7}C${x0} ${t + 3} ${x0 + 2} ${t} ${x0 + 6} ${t}Z`;
}

const shell = (L, bow) =>
  `<path class="sh-hull" d="${hull(L, 0, bow)}"/><path class="sh-deck" d="${hull(L, 3.6, bow)}"/><path class="sh-shine" d="M12 10.2H${L - bow - 4}"/>`;

/** A gun turret at (x, 20). dir 1 points at the bow, -1 at the stern. */
function turret(x, r, barrels, dir = 1, len = 10) {
  const ys = barrels === 2 ? [-2.1, 2.1] : [0];
  const lines = ys.map((dy) => `<path class="sh-gun" d="M${x + dir * (r - 2)} ${20 + dy}h${dir * len}"/>`).join('');
  return `${lines}<circle class="sh-top" cx="${x}" cy="20" r="${r}"/><circle class="sh-dot" cx="${x}" cy="20" r="${r * 0.32}"/>`;
}

const plane = (x, y) =>
  `<path class="sh-plane" transform="translate(${x} ${y}) rotate(90) scale(.7)" d="M0-7 1.6-2 8 1.6v2L1.6 2.4 1.2 6.4 3 8v1.2L0 8.4-3 9.2V8l1.8-1.6-.4-4L-8 3.6v-2L-1.6-2Z"/>`;

const ART = {
  // Flat top: runway, angled landing strip, island tower, two tiny planes.
  carrier(L) {
    return `${shell(L, 15)}
      <path class="sh-line" d="M14 20H${L - 22}" stroke-dasharray="6 5"/>
      <path class="sh-line sh-line--soft" d="M18 29.4 122 10.6"/>
      <rect class="sh-pad" x="26" y="9.6" width="12" height="8.6" rx="1.8"/>
      <rect class="sh-pad" x="${L - 62}" y="22.4" width="12" height="8.6" rx="1.8"/>
      ${plane(58, 28)}${plane(75, 28)}${plane(154, 12.6)}
      <rect class="sh-top" x="${L * 0.52}" y="1.8" width="32" height="11.6" rx="3.6"/>
      <rect class="sh-glass" x="${L * 0.52 + 20}" y="4.4" width="8" height="6.4" rx="1.8"/>
      <circle class="sh-dot" cx="${L * 0.52 + 9}" cy="7.6" r="2.6"/>
      <path class="sh-flag" d="M9 20l7-3.4v6.8Z"/>`;
  },
  // Big guns fore and aft, a tall bridge in the middle.
  battleship(L) {
    return `${shell(L, 25)}
      ${turret(36, 7.2, 2, -1, 11)}
      ${turret(107, 7.2, 2, 1, 11)}${turret(126, 6, 2, 1, 9)}
      <rect class="sh-top" x="54" y="10" width="38" height="20" rx="5.6"/>
      <rect class="sh-top sh-top--2" x="61" y="13.6" width="22" height="12.8" rx="3.8"/>
      <rect class="sh-glass" x="84.6" y="14.6" width="4.6" height="10.8" rx="1.8"/>
      <circle class="sh-dot" cx="68" cy="20" r="3.8"/><circle class="sh-dot" cx="77.4" cy="20" r="2.4"/>
      <path class="sh-flag" d="M8 20l7-3.4v6.8Z"/>`;
  },
  // Sleek, one gun, a helipad on the stern.
  cruiser(L) {
    return `${shell(L, 23)}
      <circle class="sh-pad" cx="22" cy="20" r="9.4"/>
      <path class="sh-line" d="M19 16.2v7.6M25 16.2v7.6M19 20h6"/>
      ${turret(89, 6.6, 1, 1, 11)}
      <rect class="sh-top" x="40" y="10.4" width="32" height="19.2" rx="5.6"/>
      <rect class="sh-glass" x="64.4" y="14.4" width="4.6" height="11.2" rx="1.8"/>
      <circle class="sh-dot" cx="48.6" cy="20" r="3.6"/><circle class="sh-dot" cx="57.4" cy="20" r="2.2"/>`;
  },
  // A round yellow hull, tail fins, dive planes and a periscope.
  submarine(L) {
    const body = `M24 6.6H${L - 28}C${L - 11} 6.6 ${L - 3} 13 ${L - 3} 20S${L - 11} 33.4 ${L - 28} 33.4H24C12.6 33.4 7 27 7 20S12.6 6.6 24 6.6Z`;
    return `<path class="sh-fin" d="M9.6 4.2h8l3.2 7v17.6l-3.2 7h-8c-2.6-9.8-2.6-21.8 0-31.6Z"/>
      <rect class="sh-fin" x="${L - 45}" y="2.6" width="11" height="34.8" rx="3.4"/>
      <circle class="sh-dot" cx="4.2" cy="20" r="2.6"/>
      <path class="sh-hull" d="${body}"/>
      <path class="sh-spine" d="M22 20H${L - 22}"/>
      <path class="sh-shine" d="M24 11H${L - 31}"/>
      <ellipse class="sh-top" cx="58" cy="20" rx="15" ry="7.6"/>
      <circle class="sh-glass" cx="64.6" cy="20" r="3.2"/><circle class="sh-dot" cx="54" cy="20" r="2.2"/>
      <circle class="sh-hatch" cx="30" cy="20" r="3"/><circle class="sh-hatch" cx="${L - 28}" cy="20" r="3"/>`;
  },
  // Small and quick: a bridge, one gun, depth charges on the stern.
  destroyer(L) {
    return `${shell(L, 21)}
      <circle class="sh-dot" cx="12.4" cy="15.4" r="2.1"/><circle class="sh-dot" cx="12.4" cy="24.6" r="2.1"/>
      ${turret(56, 6, 1, 1, 9)}
      <rect class="sh-top" x="20" y="10.6" width="24" height="18.8" rx="5.2"/>
      <rect class="sh-glass" x="37.4" y="14.4" width="4" height="11.2" rx="1.7"/>
      <circle class="sh-dot" cx="28" cy="20" r="3.2"/>`;
  },
};

/** One ship as an SVG string. `upright` turns it bow-down. */
export function shipSVG(id, size, upright = false) {
  const L = size * U;
  const art = ART[id](L);
  return upright
    ? `<svg class="sh sh--${id}" viewBox="0 0 ${U} ${L}" preserveAspectRatio="none" aria-hidden="true"><g transform="translate(${U} 0) rotate(90)">${art}</g></svg>`
    : `<svg class="sh sh--${id}" viewBox="0 0 ${L} ${U}" preserveAspectRatio="none" aria-hidden="true">${art}</svg>`;
}

/** What marks a square once it has been fired on. */
export const MARKS = {
  hit: `<svg viewBox="0 0 40 40" aria-hidden="true"><path class="mk-flame" d="M20 4.6l3.8 8.6 8.8-3.4-3.4 8.8 8.6 3.8-8.6 3.8 3.4 8.8-8.8-3.4-3.8 8.6-3.8-8.6-8.8 3.4 3.4-8.8L2 22.4l8.6-3.8-3.4-8.8 8.8 3.4Z"/><path class="mk-core" d="M20 12.8l2.2 4.8 5-1.8-1.8 5 4.8 2.2-4.8 2.2 1.8 5-5-1.8-2.2 4.8-2.2-4.8-5 1.8 1.8-5-4.8-2.2 4.8-2.2-1.8-5 5 1.8Z"/></svg>`,
  miss: `<svg viewBox="0 0 40 40" aria-hidden="true"><circle class="mk-ring" cx="20" cy="20" r="7.4"/><circle class="mk-drop" cx="20" cy="20" r="2.2"/></svg>`,
  clear: `<svg viewBox="0 0 40 40" aria-hidden="true"><circle class="mk-dot" cx="20" cy="20" r="2.4"/></svg>`,
};
