// Battleships rules: a 10 by 10 sea, five ships, no two ships touching (not even at corners).

export const N = 10;
export const COLS = 'ABCDEFGHIJ';
export const SHIPS = [
  { id: 'carrier', name: 'Carrier', size: 5 },
  { id: 'battleship', name: 'Battleship', size: 4 },
  { id: 'cruiser', name: 'Cruiser', size: 3 },
  { id: 'submarine', name: 'Submarine', size: 3 },
  { id: 'destroyer', name: 'Destroyer', size: 2 },
];

export const key = (r, c) => r * N + c;
export const cellName = (r, c) => COLS[c] + (r + 1);
const rand = (n) => Math.floor(Math.random() * n);
const pick = (list) => list[rand(list.length)];
const inSea = (r, c) => r >= 0 && r < N && c >= 0 && c < N;

/** Cells a ship covers. h = lying along a row, bow to the right; otherwise bow down. */
export function cellsAt(size, r, c, h) {
  return Array.from({ length: size }, (_, i) => (h ? { r, c: c + i } : { r: r + i, c }));
}

export function canPlace(fleet, size, r, c, h, ignore) {
  const want = cellsAt(size, r, c, h);
  if (!want.every((p) => inSea(p.r, p.c))) return false;
  for (const other of fleet) {
    if (other === ignore || !other.cells.length) continue;
    for (const o of other.cells) for (const w of want) if (Math.abs(o.r - w.r) <= 1 && Math.abs(o.c - w.c) <= 1) return false;
  }
  return true;
}

export function moveShip(ship, r, c, h) {
  ship.r = r;
  ship.c = c;
  ship.h = h;
  ship.cells = cellsAt(ship.size, r, c, h);
}

export function randomFleet() {
  for (let attempt = 0; attempt < 50; attempt++) {
    const fleet = SHIPS.map((d) => ({ ...d, r: 0, c: 0, h: true, cells: [], hits: 0, sunk: false }));
    let ok = true;
    for (const ship of fleet) {
      let placed = false;
      for (let t = 0; t < 200 && !placed; t++) {
        const h = Math.random() < 0.5;
        const r = rand(N);
        const c = rand(N);
        if (canPlace(fleet, ship.size, r, c, h)) {
          moveShip(ship, r, c, h);
          placed = true;
        }
      }
      if (!placed) {
        ok = false;
        break;
      }
    }
    if (ok) return fleet;
  }
  throw new Error('Could not place the fleet');
}

/** One player's half of the game: their ships and every shot fired at them. */
export function makeSide(fleet) {
  const occ = {};
  fleet.forEach((ship, i) => ship.cells.forEach((p) => (occ[key(p.r, p.c)] = i)));
  return { fleet, occ, shots: {} }; // shots: key → 'miss' | 'hit' | 'clear'
}

/**
 * Fire at a side. Sinking a ship also clears the water around it, since no ship can touch another.
 * Returns null when that square was already resolved.
 */
export function fire(side, r, c) {
  const k = key(r, c);
  if (side.shots[k]) return null;
  const index = side.occ[k];
  if (index == null) {
    side.shots[k] = 'miss';
    return { result: 'miss', r, c, cleared: [] };
  }
  const ship = side.fleet[index];
  side.shots[k] = 'hit';
  ship.hits++;
  if (ship.hits < ship.size) return { result: 'hit', ship, r, c, cleared: [] };

  ship.sunk = true;
  const cleared = [];
  for (const p of ship.cells)
    for (let dr = -1; dr <= 1; dr++)
      for (let dc = -1; dc <= 1; dc++) {
        const rr = p.r + dr;
        const cc = p.c + dc;
        if (!inSea(rr, cc) || side.shots[key(rr, cc)]) continue;
        side.shots[key(rr, cc)] = 'clear';
        cleared.push({ r: rr, c: cc });
      }
  return { result: 'sunk', ship, r, c, cleared };
}

export const allSunk = (side) => side.fleet.every((s) => s.sunk);
export const afloat = (side) => side.fleet.filter((s) => !s.sunk).length;

/**
 * The rival captain. Hunts at random until something is hit, then works along the wreck:
 * extends a line of hits at both ends, or probes the four neighbours of a lone hit.
 * It only ever uses what a real opponent could see.
 */
export function pickTarget(side) {
  const shot = (r, c) => !!side.shots[key(r, c)];
  const open = [];
  for (let r = 0; r < N; r++)
    for (let c = 0; c < N; c++) {
      if (side.shots[key(r, c)] === 'hit' && !side.fleet[side.occ[key(r, c)]].sunk) open.push({ r, c });
    }

  const wanted = [];
  if (open.length) {
    const live = new Set(open.map((p) => key(p.r, p.c)));
    const seen = new Set();
    for (const start of open) {
      if (seen.has(key(start.r, start.c))) continue;
      const cluster = [start];
      const queue = [start];
      seen.add(key(start.r, start.c));
      while (queue.length) {
        const cur = queue.pop();
        for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const rr = cur.r + dr;
          const cc = cur.c + dc;
          const kk = key(rr, cc);
          if (inSea(rr, cc) && live.has(kk) && !seen.has(kk)) {
            seen.add(kk);
            cluster.push({ r: rr, c: cc });
            queue.push({ r: rr, c: cc });
          }
        }
      }
      if (cluster.length >= 2) {
        if (cluster.every((p) => p.r === cluster[0].r)) {
          const r = cluster[0].r;
          const cs = cluster.map((p) => p.c);
          const min = Math.min(...cs);
          const max = Math.max(...cs);
          if (inSea(r, min - 1) && !shot(r, min - 1)) wanted.push([r, min - 1]);
          if (inSea(r, max + 1) && !shot(r, max + 1)) wanted.push([r, max + 1]);
        } else {
          const c = cluster[0].c;
          const rs = cluster.map((p) => p.r);
          const min = Math.min(...rs);
          const max = Math.max(...rs);
          if (inSea(min - 1, c) && !shot(min - 1, c)) wanted.push([min - 1, c]);
          if (inSea(max + 1, c) && !shot(max + 1, c)) wanted.push([max + 1, c]);
        }
      } else {
        for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          if (inSea(start.r + dr, start.c + dc) && !shot(start.r + dr, start.c + dc)) wanted.push([start.r + dr, start.c + dc]);
        }
      }
    }
  }
  if (wanted.length) return pick(wanted);

  const pool = [];
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (!shot(r, c)) pool.push([r, c]);
  return pick(pool);
}
