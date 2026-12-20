/* eslint-disable */
// Mosaic game engine: tile shapes, palettes, puzzle generator and solver,
// adaptive difficulty, scoring and session state. Carried over unchanged from
// the original game's compiled build so puzzles play exactly the same; only
// saving and haptics were rerouted. It has no UI. The readable API is the
// export list at the bottom.

let __storage = null;
/** Give the engine somewhere to keep progress: { get(key), set(key, value) }. */
export function useStorage(adapter) {
  __storage = adapter;
}

const Bs = (obj, key, value) => {
  obj[key] = value;
  return value;
};

  function Lr(e) {
    let t = e >>> 0,
      n = () => {
        t = (t + 1831565813) >>> 0;
        let r = t;
        return (
          (r = Math.imul(r ^ (r >>> 15), r | 1)),
          (r ^= r + Math.imul(r ^ (r >>> 7), r | 61)),
          ((r ^ (r >>> 14)) >>> 0) / 4294967296
        );
      };
    return (
      (n.int = (r) => Math.floor(n() * r)),
      (n.pick = (r) => r[Math.floor(n() * r.length)]),
      (n.shuffle = (r) => {
        let o = r.slice();
        for (let i = o.length - 1; i > 0; i--) {
          let l = Math.floor(n() * (i + 1));
          [o[i], o[l]] = [o[l], o[i]];
        }
        return o;
      }),
      (n.weighted = (r, o) => {
        let i = 0;
        for (let s of r) i += o(s);
        let l = n() * i;
        for (let s of r) if (((l -= o(s)), l <= 0)) return s;
        return r[r.length - 1];
      }),
      n
    );
  }
  function Rh(e, t, n) {
    switch (e.t) {
      case "circle": {
        let r = t - e.cx,
          o = n - e.cy;
        return r * r + o * o <= e.r * e.r;
      }
      case "ring": {
        let r = t - e.cx,
          o = n - e.cy,
          i = r * r + o * o;
        return i >= e.r0 * e.r0 && i <= e.r1 * e.r1;
      }
      case "rect":
        return t >= e.x && t <= e.x + e.w && n >= e.y && n <= e.y + e.h;
      case "poly": {
        let r = e.pts,
          o = !1;
        for (let i = 0, l = r.length - 1; i < r.length; l = i++) {
          let [s, a] = r[i],
            [c, h] = r[l];
          a > n != h > n && t < ((c - s) * (n - a)) / (h - a) + s && (o = !o);
        }
        return o;
      }
      default:
        return !1;
    }
  }
  function Cf(e, t, n) {
    for (let r = e.length - 1; r >= 0; r--) {
      let o = e[r];
      for (let i of o.prims) if (Rh(i, t, n)) return o.role;
    }
    return null;
  }
  var Q = (e) => ({ role: "a", prims: e }),
    si = (e) => ({ role: "b", prims: e }),
    Pf = (e) => ({ role: "p", prims: e }),
    ft = (e, t, n) => ({ t: "circle", cx: e, cy: t, r: n }),
    dt = (e, t, n, r) => ({ t: "ring", cx: e, cy: t, r0: n, r1: r }),
    Dt = (e, t, n, r) => ({ t: "rect", x: e, y: t, w: n, h: r }),
    bt = (...e) => ({ t: "poly", pts: e }),
    zh = [
      {
        id: "quarter",
        styles: ["bloom", "mosaic"],
        w: 1,
        layers: [Q([ft(0, 0, 0.995)])],
      },
      {
        id: "quarterSm",
        styles: ["bloom"],
        w: 0.7,
        layers: [Q([ft(0, 0, 0.62)])],
      },
      {
        id: "halfDisc",
        styles: ["bloom", "mosaic"],
        w: 0.9,
        layers: [Q([ft(0.5, 0, 0.5)])],
      },
      {
        id: "pieRings",
        styles: ["bloom"],
        w: 0.8,
        layers: [Q([ft(0, 0, 0.995)]), si([ft(0, 0, 0.46)])],
      },
      {
        id: "notch",
        styles: ["bloom", "mosaic"],
        w: 0.7,
        layers: [Q([Dt(0, 0, 1, 1)]), Pf([ft(0, 0, 0.66)])],
      },
      {
        id: "lens",
        styles: ["bloom"],
        w: 0.5,
        layers: [Q([ft(0, 0, 0.995)]), Pf([ft(1, 1, 0.72)])],
      },
      {
        id: "ribbonQ",
        styles: ["flow"],
        w: 1.2,
        layers: [Q([dt(0, 0, 0.3, 0.7)])],
      },
      {
        id: "ribbonBar",
        styles: ["flow"],
        w: 0.9,
        layers: [Q([Dt(0.3, 0, 0.4, 1)])],
      },
      {
        id: "ribbonX",
        styles: ["flow"],
        w: 0.8,
        layers: [Q([dt(0, 0, 0.3, 0.7), dt(1, 1, 0.3, 0.7)])],
      },
      {
        id: "ribbonT",
        styles: ["flow"],
        w: 0.6,
        layers: [Q([dt(0, 0, 0.3, 0.7)]), si([dt(1, 1, 0.3, 0.7)])],
      },
      {
        id: "fan",
        styles: ["flow"],
        w: 0.7,
        layers: [
          Q([dt(0, 0, 0.24, 0.34), dt(0, 0, 0.46, 0.56), dt(0, 0, 0.68, 0.78)]),
        ],
      },
      {
        id: "tri",
        styles: ["facet", "mosaic"],
        w: 1.1,
        layers: [Q([bt([0, 0], [1, 0], [0, 1])])],
      },
      {
        id: "triTwo",
        styles: ["facet", "mosaic"],
        w: 1,
        layers: [
          Q([bt([0, 0], [1, 0], [0, 1])]),
          si([bt([1, 0], [1, 1], [0, 1])]),
        ],
      },
      {
        id: "halfSq",
        styles: ["facet", "mosaic"],
        w: 0.9,
        layers: [Q([Dt(0, 0, 0.5, 1)])],
      },
      {
        id: "halfSqTwo",
        styles: ["facet"],
        w: 0.7,
        layers: [Q([Dt(0, 0, 0.5, 1)]), si([Dt(0.5, 0, 0.5, 1)])],
      },
      {
        id: "trap",
        styles: ["facet", "mosaic"],
        w: 0.8,
        layers: [Q([bt([0, 0], [1, 0], [0.74, 0.6], [0.26, 0.6])])],
      },
      {
        id: "spire",
        styles: ["facet"],
        w: 0.7,
        layers: [Q([bt([0, 1], [1, 1], [0.5, 0.06])])],
      },
      {
        id: "wedge",
        styles: ["facet"],
        w: 0.6,
        layers: [Q([bt([0, 0], [1, 0], [0.5, 0.52])])],
      },
      {
        id: "stair",
        styles: ["facet"],
        w: 0.5,
        layers: [Q([Dt(0, 0, 0.5, 0.5), Dt(0.5, 0, 0.5, 1)])],
      },
      {
        id: "dot",
        styles: ["bloom", "flow", "facet", "mosaic"],
        w: 0.35,
        layers: [Q([ft(0.5, 0.5, 0.3)])],
      },
      {
        id: "diamond",
        styles: ["facet", "mosaic"],
        w: 0.35,
        layers: [Q([bt([0.5, 0.06], [0.94, 0.5], [0.5, 0.94], [0.06, 0.5])])],
      },
      {
        id: "solid",
        styles: ["bloom", "facet", "mosaic", "flow"],
        w: 0.3,
        layers: [Q([Dt(0, 0, 1, 1)])],
      },
      {
        id: "ringO",
        styles: ["bloom", "flow"],
        w: 0.3,
        layers: [Q([dt(0.5, 0.5, 0.3, 0.62)])],
      },
      {
        id: "paper",
        styles: ["bloom", "flow", "facet", "mosaic"],
        w: 0.28,
        layers: [],
      },
    ];
  function Lh(e, t) {
    switch (e) {
      case 0:
        return [t, 0.002];
      case 1:
        return [1 - 0.002, t];
      case 2:
        return [1 - t, 1 - 0.002];
      default:
        return [0.002, 1 - t];
    }
  }
  function Ih(e) {
    let t = [];
    for (let n = 0; n < 4; n++) {
      let r = "";
      for (let o = 0; o < 8; o++) {
        let [i, l] = Lh(n, (o + 0.5) / 8);
        r += Cf(e, i, l) || "p";
      }
      t.push(r);
    }
    return t;
  }
  function Ah(e) {
    let n = (l) => {
        let s = "";
        for (let a = 0; a < 17; a++)
          for (let c = 0; c < 17; c++) {
            let h = (a + 0.5) / 17,
              v = (c + 0.5) / 17,
              [p, y] = l(h, v);
            s += Cf(e, p, y) || "p";
          }
        return s;
      },
      r = n((l, s) => [l, s]),
      o = n((l, s) => [1 - s, l]),
      i = n((l, s) => [1 - l, 1 - s]);
    return r === o ? 1 : r === i ? 2 : 4;
  }
  function Oh(e) {
    let t = new Set();
    for (let n of e) n.role !== "p" && t.add(n.role);
    return t.size || 1;
  }
  var G = {},
    Mf = zh.map((e) => {
      let t = {
        id: e.id,
        styles: e.styles,
        weight: e.w,
        layers: e.layers,
        edges: Ih(e.layers),
        rotStates: Ah(e.layers),
        inkRoles: Oh(e.layers),
        empty: e.layers.length === 0,
      };
      return ((G[e.id] = t), t);
    });
  function Dh(e, t) {
    let n = [];
    for (let r = 0; r < 4; r++) n.push(e.edges[(r - t + 4) % 4]);
    return n;
  }
  function en(e, t) {
    let n = G[e.shape],
      r = Dh(n, e.rot)[t],
      o = "";
    for (let i of r) o += i === "p" ? "." : String(e[i] ?? 0);
    return o;
  }
  function _f(e) {
    return e.split("").reverse().join("");
  }
  function le(e) {
    let t = G[e.shape];
    if (t.empty) return "paper";
    let n = t.rotStates === 1 ? 0 : e.rot % t.rotStates;
    return `${e.shape}|${n}|${e.a}|${t.inkRoles > 1 ? e.b : ""}`;
  }
  var Ir = [
    {
      id: "fuchsia",
      name: "Fuchsia",
      paper: "#F3EEF2",
      inks: ["#DB4E88", "#26307A", "#8B4FB5"],
    },
    {
      id: "periwinkle",
      name: "Periwinkle",
      paper: "#F0F0F7",
      inks: ["#5B6FD6", "#C22E6E", "#3B2A73"],
    },
    {
      id: "orchid",
      name: "Orchid",
      paper: "#F2ECF1",
      inks: ["#8E3A8C", "#1E4A88", "#D0629A"],
    },
    {
      id: "iris",
      name: "Iris",
      paper: "#EFEEF6",
      inks: ["#4B3AA0", "#D94F87", "#2E7BC4"],
    },
    {
      id: "amethyst",
      name: "Amethyst",
      paper: "#F2EFF6",
      inks: ["#6A2E9E", "#D6336C", "#6785D2"],
    },
    {
      id: "midnight",
      name: "Midnight",
      paper: "#F1EEF3",
      inks: ["#1F2A6B", "#C93B8E", "#9765C8"],
    },
  ];
  function Uh(e) {
    let { pieces: t, slots: n, targetSig: r } = e,
      o = [];
    for (let s = 0; s < n.length; s++) t[n[s]].locked || o.push(s);
    let i = o.map((s) => n[s]),
      l = i.map((s) => {
        let a = t[s],
          c = G[a.shape].rotStates;
        return o.map((h) => {
          let v = 1 / 0,
            p = null;
          for (let y = 0; y < 4; y++) {
            if (le({ ...a, rot: y }) !== r[h]) continue;
            let C = c === 1 ? 0 : (y - a.rot + 4) % 4;
            C < v && ((v = C), (p = y));
          }
          return { turns: v, rot: p };
        });
      });
    return { movableSlots: o, movablePieces: i, compat: l };
  }
  function An(e, t = {}) {
    let n = t.allowSwaps ?? e.allowSwaps ?? !0,
      { movableSlots: r, movablePieces: o, compat: i } = Uh(e),
      l = r.length;
    if (l === 0) return { cost: 0, rotations: 0, swaps: 0, plan: [] };
    if (!n) {
      let m = 0,
        w = !0,
        g = [];
      for (let x = 0; x < l; x++) {
        let k = i[x][x];
        if (k.turns === 1 / 0) {
          w = !1;
          break;
        }
        m += k.turns;
        for (let _ = 0; _ < k.turns; _++)
          g.push({ type: "rotate", piece: o[x] });
      }
      if (w) return { cost: m, rotations: m, swaps: 0, plan: g };
    }
    let s = r
        .map((m, w) => w)
        .sort((m, w) => {
          let g = i.reduce((k, _) => k + (_[m].turns < 1 / 0 ? 1 : 0), 0),
            x = i.reduce((k, _) => k + (_[w].turns < 1 / 0 ? 1 : 0), 0);
          return g - x;
        }),
      a = s.map((m) =>
        Math.min(...i.map((w) => (w[m].turns < 1 / 0 ? w[m].turns : 1 / 0))),
      ),
      c = new Array(l + 1).fill(0);
    for (let m = l - 1; m >= 0; m--)
      c[m] = c[m + 1] + (a[m] === 1 / 0 ? 0 : a[m]);
    let h = { cost: 1 / 0, assign: null, rotations: 0, swaps: 0 },
      v = new Array(l).fill(-1),
      p = new Array(l).fill(!1),
      y = 0,
      C = 4e5;
    function P() {
      let m = new Array(l);
      for (let _ = 0; _ < l; _++) m[s[_]] = v[_];
      let w = 0;
      for (let _ = 0; _ < l; _++) w += i[v[_]][s[_]].turns;
      let g = o.map((_, L) => L),
        x = 0;
      for (let _ = 0; _ < l; _++)
        for (; g[_] !== m[_];) {
          let L = g.indexOf(m[_]);
          (([g[_], g[L]] = [g[L], g[_]]), x++);
        }
      let k = w + x;
      k < h.cost &&
        (h = { cost: k, assign: v.slice(), rotations: w, swaps: x });
    }
    function N(m, w, g) {
      if (y++ > C || w + c[m] + Math.ceil(g / 2) >= h.cost) return;
      if (m === l) {
        P();
        return;
      }
      let x = s[m];
      for (let k = 0; k < l; k++) {
        if (p[k]) continue;
        let _ = i[k][x];
        _.turns !== 1 / 0 &&
          ((p[k] = !0),
          (v[m] = k),
          N(m + 1, w + _.turns, g + (k === x ? 0 : 1)),
          (p[k] = !1),
          (v[m] = -1));
      }
    }
    if ((N(0, 0, 0), !h.assign))
      return { cost: 0, rotations: 0, swaps: 0, plan: [], degenerate: !0 };
    let f = new Array(l);
    for (let m = 0; m < l; m++) f[s[m]] = h.assign[m];
    let u = [],
      d = o.map((m, w) => w);
    for (let m = 0; m < l; m++)
      for (; d[m] !== f[m];) {
        let w = d.indexOf(f[m]);
        (u.push({ type: "swap", slots: [r[m], r[w]] }),
          ([d[m], d[w]] = [d[w], d[m]]));
      }
    for (let m = 0; m < l; m++) {
      let w = h.assign[m],
        g = s[m],
        x = i[w][g].turns;
      for (let k = 0; k < x; k++) u.push({ type: "rotate", piece: o[w] });
    }
    return {
      cost: h.cost,
      rotations: h.rotations,
      swaps: h.swaps,
      plan: u,
      exhausted: y > C,
    };
  }
  function ai(e) {
    let t = [];
    for (let n = 0; n < e.slots.length; n++) {
      let r = e.pieces[e.slots[n]];
      r.locked || (le(r) !== e.targetSig[n] && t.push(n));
    }
    return t;
  }
  function ui(e) {
    for (let t = 0; t < e.slots.length; t++)
      if (le(e.pieces[e.slots[t]]) !== e.targetSig[t]) return !1;
    return !0;
  }
  var Nf = ["bloom", "flow", "facet", "mosaic"],
    Fh = {
      3: { cols: 2, rows: 2 },
      4: { cols: 2, rows: 2 },
      5: { cols: 3, rows: 2 },
      6: { cols: 3, rows: 2 },
      7: { cols: 3, rows: 3 },
      8: { cols: 3, rows: 3 },
      9: { cols: 3, rows: 3 },
      10: { cols: 4, rows: 3 },
      11: { cols: 4, rows: 3 },
      12: { cols: 4, rows: 3 },
    };
  function Af(e) {
    let t = Fh[Math.max(3, Math.min(12, e))];
    return { ...t, cells: t.cols * t.rows };
  }
  function Tf(e, t, n) {
    let r = [];
    for (let o of e)
      if (!(!n && o.rotStates === 1))
        for (let i = 0; i < o.rotStates; i++) {
          if (o.empty) {
            r.push({ shape: o.id, rot: i, a: 0, b: 0, w: o.weight });
            continue;
          }
          for (let l = 0; l < t.length; l++)
            if (o.inkRoles === 1)
              r.push({ shape: o.id, rot: i, a: l, b: l, w: o.weight });
            else
              for (let s = 0; s < t.length; s++)
                s !== l &&
                  r.push({
                    shape: o.id,
                    rot: i,
                    a: l,
                    b: s,
                    w: o.weight * 0.8,
                  });
        }
    return r;
  }
  function Rf(e, t, n, r) {
    return en(e, t) === _f(en(n, r));
  }
  function zf(e, t, n, r, o, i) {
    let l = t * n,
      s = new Array(l).fill(null),
      a = Tf(r, o, !0),
      c = Tf(r, o, !1),
      h = 0,
      v = 0,
      p = 3e4,
      y = [];
    for (let N = 0; N < l; N++) y.push(N);
    function C(N) {
      let f = N % t,
        u = (N / t) | 0,
        d = h < i ? a : c,
        m = [];
      for (let w of d) {
        if (f > 0) {
          let x = s[N - 1];
          if (x && !Rf(w, 3, x, 1)) continue;
        }
        if (u > 0) {
          let x = s[N - t];
          if (x && !Rf(w, 0, x, 2)) continue;
        }
        let g = 1;
        (f > 0 && /[^.]/.test(en(w, 3)) && (g += 1.6),
          u > 0 && /[^.]/.test(en(w, 0)) && (g += 1.6),
          m.push({ c: w, w: w.w * g }));
      }
      return m;
    }
    function P(N) {
      if (N === l) return !0;
      if (v++ > p) return !1;
      let f = y[N],
        u = C(f);
      for (; u.length;) {
        let d = 0;
        for (let k of u) d += k.w;
        let m = e() * d,
          w = u.length - 1;
        for (let k = 0; k < u.length; k++)
          if (((m -= u[k].w), m <= 0)) {
            w = k;
            break;
          }
        let g = u[w].c;
        u = u.slice(0, w).concat(u.slice(w + 1));
        let x = G[g.shape].rotStates === 1;
        if (
          ((s[f] = { shape: g.shape, rot: g.rot, a: g.a, b: g.b }),
          x && h++,
          P(N + 1))
        )
          return !0;
        (x && h--, (s[f] = null));
      }
      return !1;
    }
    return P(0) ? s : null;
  }
  function Lf(e, t, n) {
    let r = e.length,
      o = 0,
      i = 0,
      l = new Set(),
      s = new Set(),
      a = new Set();
    for (let p = 0; p < r; p++) {
      let y = e[p];
      (G[y.shape].empty ||
        (o++, a.add(y.a), G[y.shape].inkRoles > 1 && a.add(y.b)),
        l.add(le(y)),
        s.add(y.shape));
      let C = p % t,
        P = (p / t) | 0;
      if (C + 1 < t) {
        let N = en(y, 1);
        /[^.]/.test(N) && i++;
      }
      if (P + 1 < n) {
        let N = en(y, 2);
        /[^.]/.test(N) && i++;
      }
    }
    let c = o / r,
      h = i / Math.max(1, (t - 1) * n + (n - 1) * t),
      v = l.size / r;
    return {
      score:
        c * 3 +
        h * 2.2 +
        v * 1.6 +
        Math.min(s.size, 5) * 0.18 +
        Math.min(a.size, 3) * 0.5,
      inkFrac: c,
      joinFrac: h,
      distinct: l.size,
      shapes: s.size,
      colors: a.size,
    };
  }
  function If(e, t, n) {
    let r = Mf.filter((l) => l.styles.includes(e)),
      o = n.shuffle(r.filter((l) => l.rotStates > 1)),
      i = n.shuffle(r.filter((l) => l.rotStates === 1));
    return o.slice(0, Math.max(3, t)).concat(i.slice(0, 2));
  }
  function ci(e, t, n = {}) {
    let { cols: r, rows: o, cells: i } = Af(t.pieces),
      l = Math.max(0, i - t.pieces),
      s = Ir[e.int(Ir.length)],
      a = t.style || Nf[e.int(Nf.length)],
      c = s.inks.slice(0, Math.max(2, Math.min(3, t.colorVariety))),
      h = null;
    for (let g = 0; g < 30; g++) {
      let x = If(a, t.shapeVariety, e),
        k = zf(e, r, o, x, c, l + 1);
      if (!k) continue;
      let _ = Lf(k, r, o);
      if (
        !(_.distinct < Math.ceil(i * 0.55)) &&
        !(_.inkFrac < 0.7) &&
        ((!h || _.score > h.s.score) && (h = { tiles: k, s: _ }),
        h.s.score > 5.4 && h.s.colors >= Math.min(2, c.length))
      )
        break;
    }
    if (!h)
      for (let g = 0; g < 60 && !h; g++) {
        let x = If(a, 6, e),
          k = zf(e, r, o, x, c, i);
        k && (h = { tiles: k, s: Lf(k, r, o) });
      }
    let v = h.tiles,
      p = v.map(le),
      y = e.shuffle(v.map((g, x) => x));
    y.sort(
      (g, x) =>
        (G[v[g].shape].rotStates === 1 ? -1 : 0) -
        (G[v[x].shape].rotStates === 1 ? -1 : 0),
    );
    let C = new Set(y.slice(0, l)),
      P = v.map((g, x) => ({
        id: x,
        shape: g.shape,
        a: g.a,
        b: g.b,
        rot: g.rot,
        visualRot: g.rot * 90,
        locked: C.has(x),
        homeSlot: x,
      })),
      N = P.map((g) => g.id),
      f = {
        id: n.id || `p-${e.int(1e9)}`,
        seed: n.seed ?? null,
        level: t.level,
        difficulty: t.difficulty ?? t.level,
        cols: r,
        rows: o,
        cells: i,
        style: a,
        paletteId: s.id,
        palette: s,
        target: v,
        targetSig: p,
        pieces: P,
        slots: N,
        locked: [...C],
        scramble: [],
        allowSwaps: t.allowSwaps,
        previewMs: t.previewMs,
        maxPreviews: t.maxPreviews,
        startSlots: null,
        startRotations: null,
        quality: h.s,
      },
      u = t.scrambleRotations + (t.allowSwaps ? t.scrambleSwaps : 0),
      d = Math.max(1, Math.round(u * 0.8)),
      m = u + Math.max(1, Math.min(4, Math.round(u * 0.35))),
      w = null;
    for (let g = 0; g < 26; g++) {
      let x = jh(e, { pieces: P, slots: N, targetSig: p, cells: i }, t),
        k = An(f),
        _ = k.cost >= d && k.cost <= m,
        L = k.cost < d ? d - k.cost : k.cost - m,
        xe = {
          ops: x,
          optimal: k,
          slots: N.slice(),
          rots: P.map((Un) => Un.rot),
          distance: L,
        };
      if (_) {
        w = xe;
        break;
      }
      (!w || L < w.distance) && (w = xe);
    }
    for (let g = 0; g < N.length; g++) N[g] = w.slots[g];
    for (let g = 0; g < P.length; g++)
      ((P[g].rot = w.rots[g]), (P[g].visualRot = w.rots[g] * 90));
    return (
      (f.scramble = w.ops),
      (f.startSlots = N.slice()),
      (f.startRotations = P.map((g) => g.rot)),
      (f.optimalMoves = w.optimal.cost),
      (f.optimalPlan = w.optimal.plan),
      (f.requiredRotations = w.optimal.rotations),
      (f.requiredMoves = w.optimal.swaps),
      f
    );
  }
  function jh(e, t, n) {
    let { pieces: r, slots: o, targetSig: i } = t,
      l = o.map((p, y) => y).filter((p) => !r[o[p]].locked),
      s = l.filter((p) => G[r[o[p]].shape].rotStates > 1),
      a = r.map((p) => p.rot),
      c = o.slice(),
      h = () => {
        for (let p = 0; p < r.length; p++)
          ((r[p].rot = a[p]), (r[p].visualRot = a[p] * 90));
        for (let p = 0; p < o.length; p++) o[p] = c[p];
      },
      v = () => o.every((p, y) => le(r[p]) === i[y]);
    for (let p = 0; p < 24; p++) {
      h();
      let y = [],
        C = 0,
        P = 0,
        N = e.shuffle(s);
      for (; C < n.scrambleRotations && s.length && P++ < 200;) {
        N.length || (N = e.shuffle(s));
        let f = N.pop(),
          u = r[o[f]],
          d = G[u.shape].rotStates,
          m = 1 + e.int(Math.max(1, d - 1));
        ((u.rot = (u.rot + m) % 4),
          (u.visualRot = u.rot * 90),
          y.push({ type: "rotate", piece: u.id, turns: m }),
          (C += m));
      }
      if (n.allowSwaps && l.length >= 2)
        for (let f = 0; f < n.scrambleSwaps; f++) {
          let u = e.shuffle(l),
            [d, m] = [u[0], u[1]];
          (([o[d], o[m]] = [o[m], o[d]]),
            y.push({ type: "swap", slots: [d, m] }));
        }
      if (!v()) return y;
    }
    if ((h(), s.length)) {
      let p = r[o[s[0]]],
        y = 1;
      return (
        (p.rot = (p.rot + y) % 4),
        (p.visualRot = p.rot * 90),
        [{ type: "rotate", piece: p.id, turns: y }]
      );
    }
    if (l.length >= 2) {
      let [p, y] = [l[0], l[1]];
      return (([o[p], o[y]] = [o[y], o[p]]), [{ type: "swap", slots: [p, y] }]);
    }
    return [];
  }
  function Of(e) {
    let t = [],
      n = e.cells;
    (e.slots.length !== n && t.push("slot count mismatch"),
      new Set(e.slots).size !== n && t.push("duplicate pieces on board"),
      ui(e) && t.push("starts already solved"),
      e.optimalMoves > 0 || t.push("needs no moves"));
    for (let o = 0; o < n; o++) {
      let i = e.pieces[e.slots[o]];
      i.locked &&
        le(i) !== e.targetSig[o] &&
        t.push(`locked anchor ${o} is not in its target state`);
    }
    for (let o = 0; o < n; o++) {
      let i = e.pieces[e.slots[o]];
      if (i.locked) continue;
      let l = !1;
      for (let s = 0; s < n && !l; s++)
        if (!e.pieces[e.slots[s]].locked) {
          for (let a = 0; a < 4; a++)
            if (le({ ...i, rot: a }) === e.targetSig[s]) {
              l = !0;
              break;
            }
        }
      l || t.push(`piece in slot ${o} has no valid destination`);
    }
    let r = Vh(e, e.optimalPlan || []);
    return (
      r.solved || t.push("optimal plan does not solve the puzzle"),
      { ok: t.length === 0, problems: t, replayMoves: r.moves }
    );
  }
  function Vh(e, t) {
    let n = e.slots.slice(),
      r = e.pieces.map((l) => ({ ...l })),
      o = 0;
    for (let l of t)
      if (l.type === "swap") {
        let [s, a] = l.slots;
        (([n[s], n[a]] = [n[a], n[s]]), o++);
      } else {
        let s = r[l.piece],
          a = l.turns || 1;
        ((s.rot = (s.rot + a) % 4), (o += a));
      }
    return { solved: n.every((l, s) => le(r[l]) === e.targetSig[s]), moves: o };
  }
  var $h = {
    1: {
      pieces: 3,
      allowSwaps: !0,
      previewMs: 4200,
      scrambleRotations: 2,
      scrambleSwaps: 0,
      shapeVariety: 3,
      colorVariety: 2,
      maxPreviews: 99,
      assist: !0,
    },
    2: {
      pieces: 4,
      allowSwaps: !0,
      previewMs: 3800,
      scrambleRotations: 3,
      scrambleSwaps: 0,
      shapeVariety: 4,
      colorVariety: 2,
      maxPreviews: 99,
      assist: !0,
    },
    3: {
      pieces: 4,
      allowSwaps: !0,
      previewMs: 3500,
      scrambleRotations: 3,
      scrambleSwaps: 1,
      shapeVariety: 4,
      colorVariety: 2,
      maxPreviews: 99,
      assist: !0,
    },
    4: {
      pieces: 5,
      allowSwaps: !0,
      previewMs: 3200,
      scrambleRotations: 4,
      scrambleSwaps: 1,
      shapeVariety: 5,
      colorVariety: 3,
      maxPreviews: 3,
      assist: !0,
    },
    5: {
      pieces: 6,
      allowSwaps: !0,
      previewMs: 3e3,
      scrambleRotations: 4,
      scrambleSwaps: 2,
      shapeVariety: 5,
      colorVariety: 3,
      maxPreviews: 3,
      assist: !1,
    },
    6: {
      pieces: 6,
      allowSwaps: !0,
      previewMs: 2700,
      scrambleRotations: 5,
      scrambleSwaps: 2,
      shapeVariety: 3,
      colorVariety: 2,
      maxPreviews: 2,
      assist: !1,
    },
    7: {
      pieces: 7,
      allowSwaps: !0,
      previewMs: 2500,
      scrambleRotations: 6,
      scrambleSwaps: 2,
      shapeVariety: 4,
      colorVariety: 2,
      maxPreviews: 2,
      assist: !1,
    },
    8: {
      pieces: 8,
      allowSwaps: !0,
      previewMs: 2400,
      scrambleRotations: 6,
      scrambleSwaps: 3,
      shapeVariety: 4,
      colorVariety: 3,
      maxPreviews: 2,
      assist: !1,
    },
    9: {
      pieces: 9,
      allowSwaps: !0,
      previewMs: 2200,
      scrambleRotations: 7,
      scrambleSwaps: 3,
      shapeVariety: 5,
      colorVariety: 3,
      maxPreviews: 1,
      assist: !1,
    },
    10: {
      pieces: 9,
      allowSwaps: !0,
      previewMs: 2100,
      scrambleRotations: 8,
      scrambleSwaps: 4,
      shapeVariety: 3,
      colorVariety: 2,
      maxPreviews: 1,
      assist: !1,
    },
    11: {
      pieces: 10,
      allowSwaps: !0,
      previewMs: 2e3,
      scrambleRotations: 8,
      scrambleSwaps: 4,
      shapeVariety: 4,
      colorVariety: 2,
      maxPreviews: 1,
      assist: !1,
    },
    12: {
      pieces: 11,
      allowSwaps: !0,
      previewMs: 1900,
      scrambleRotations: 9,
      scrambleSwaps: 5,
      shapeVariety: 4,
      colorVariety: 3,
      maxPreviews: 1,
      assist: !1,
    },
    13: {
      pieces: 12,
      allowSwaps: !0,
      previewMs: 1800,
      scrambleRotations: 10,
      scrambleSwaps: 5,
      shapeVariety: 5,
      colorVariety: 3,
      maxPreviews: 1,
      assist: !1,
    },
    14: {
      pieces: 12,
      allowSwaps: !0,
      previewMs: 1700,
      scrambleRotations: 11,
      scrambleSwaps: 6,
      shapeVariety: 3,
      colorVariety: 2,
      maxPreviews: 0,
      assist: !1,
    },
  };
  function On(e) {
    let t = Math.max(1, Math.min(14, Math.round(e)));
    return { ...$h[t], level: t, difficulty: t };
  }
  function Ds(e, t) {
    return 4 + e * 2.1 + t * 0.5;
  }
  function Bh(e) {
    if (!e.completed) return 0.12;
    let t = Math.min(1, e.optimalMoves / Math.max(1, e.moves)),
      n = Ds(e.optimalMoves, e.pieces),
      r = Math.max(0, Math.min(1, (n * 1.6 - e.durationSec) / (n * 1.1))),
      o =
        e.previewsUsed === 0 && e.hintsUsed === 0
          ? 1
          : e.hintsUsed === 0
            ? 0.5
            : 0;
    return Math.max(0, Math.min(1, t * 0.55 + r * 0.3 + o * 0.15));
  }
  var Ar = class {
    constructor(t = 1) {
      ((this.level = t),
        (this.history = []),
        (this.cooldown = 0),
        (this.peak = t));
    }
    record(t) {
      let n = Bh(t);
      (this.history.push(n), this.history.length > 4 && this.history.shift());
      let r = 0;
      if (this.cooldown > 0) this.cooldown--;
      else if (this.history.length >= 2) {
        let [o, i] = this.history.slice(-2),
          l = this.history.reduce((s, a) => s + a, 0) / this.history.length;
        o >= 0.7 && i >= 0.7 && l >= 0.66
          ? (r = 1)
          : o <= 0.42 && i <= 0.42 && l <= 0.5 && (r = -1);
      }
      return (
        (this.level = Math.max(1, Math.min(14, this.level + r))),
        r !== 0 && (this.cooldown = 1),
        (this.peak = Math.max(this.peak, this.level)),
        { level: this.level, change: r, rating: n }
      );
    }
    params() {
      return On(this.level);
    }
  };
  var Df = (e) => Math.max(0, Math.min(1, e));
  function Uf(e) {
    let t = e.difficulty * 100 * (1 + 0.04 * (e.pieces - 3)),
      n = e.optimalMoves / Math.max(e.moves, e.optimalMoves, 1),
      r = Df((n - 0.45) / 0.55),
      o = t * 0.6 * r,
      i = Ds(e.optimalMoves, e.pieces),
      l = Df((i * 1.5 - e.durationSec) / (i * 1.2)),
      s = t * 0.25 * l,
      c = e.previewsUsed === 0 && e.hintsUsed === 0 ? t * 0.15 : 0,
      h = t * 0.08 * e.previewsUsed + t * 0.15 * e.hintsUsed,
      v = t + o + s + c - h,
      p = Math.max(t * 0.3, v);
    return {
      total: Math.round(p),
      base: Math.round(t),
      efficiency: n,
      efficiencyBonus: Math.round(o),
      timeBonus: Math.round(s),
      unaidedBonus: Math.round(c),
      penalties: Math.round(h),
      par: i,
    };
  }
  function Ff(e, t) {
    let n = e.filter((l) => l.completed),
      r = n.length ? n.reduce((l, s) => l + s.durationSec, 0) / n.length : 0,
      o = n.map((l) => Math.min(1, l.optimalMoves / Math.max(1, l.moves))),
      i = o.length ? o.reduce((l, s) => l + s, 0) / o.length : 0;
    return {
      totalScore: t,
      puzzlesCompleted: n.length,
      puzzlesAttempted: e.length,
      averageSolveSec: Math.round(r * 10) / 10,
      averageEfficiency: Math.round(i * 100),
      bestEfficiency: o.length ? Math.round(Math.max(...o) * 100) : 0,
      hardestCompleted: n.length ? Math.max(...n.map((l) => l.difficulty)) : 0,
      highestReached: e.length ? Math.max(...e.map((l) => l.difficulty)) : 0,
      previewsUsed: e.reduce((l, s) => l + s.previewsUsed, 0),
      hintsUsed: e.reduce((l, s) => l + s.hintsUsed, 0),
      unaidedPuzzles: n.filter((l) => l.previewsUsed === 0 && l.hintsUsed === 0)
        .length,
      totalMoves: e.reduce((l, s) => l + s.moves, 0),
      totalOptimal: e.reduce((l, s) => l + s.optimalMoves, 0),
    };
  }
  var Or = class {
    constructor(t, n) {
      ((this.sessionId = t),
        (this.seed = n),
        (this.startedAt = new Date().toISOString()),
        (this.rounds = []),
        (this.actions = []),
        (this.truncatedActions = 0));
    }
    action(t) {
      if (this.actions.length >= 1200) {
        this.truncatedActions++;
        return;
      }
      this.actions.push({ t: Math.round(performance.now()), ...t });
    }
    startPuzzle(t, n) {
      return (
        (this.current = {
          sessionId: this.sessionId,
          puzzleId: t.id,
          puzzleIndex: n.index,
          kind: n.kind,
          difficulty: t.difficulty,
          level: t.level,
          pieces: t.pieces.filter((r) => !r.locked).length,
          lockedAnchors: t.locked.length,
          board: { cols: t.cols, rows: t.rows },
          style: t.style,
          palette: t.paletteId,
          startingConfiguration: {
            slots: t.startSlots.slice(),
            rotations: t.startRotations.slice(),
          },
          targetConfiguration: t.target.map((r) => ({
            shape: r.shape,
            rot: r.rot,
            a: r.a,
            b: r.b,
          })),
          requiredTransformations: {
            rotations: t.requiredRotations,
            moves: t.requiredMoves,
          },
          optimalMoves: t.optimalMoves,
          scramble: t.scramble,
          moves: 0,
          rotations: 0,
          swaps: 0,
          previewsUsed: 0,
          hintsUsed: 0,
          startedAt: new Date().toISOString(),
          startMs: performance.now(),
        }),
        this.current
      );
    }
    finishPuzzle(t) {
      if (!this.current) return null;
      let n = Math.max(0.1, (performance.now() - this.current.startMs) / 1e3),
        r = {
          ...this.current,
          durationSec: Math.round(n * 100) / 100,
          ...t,
          finishedAt: new Date().toISOString(),
        };
      return (delete r.startMs, this.rounds.push(r), (this.current = null), r);
    }
    export() {
      return {
        sessionId: this.sessionId,
        seed: this.seed,
        startedAt: this.startedAt,
        endedAt: new Date().toISOString(),
        rounds: this.rounds,
        actions: this.actions,
        truncatedActions: this.truncatedActions,
      };
    }
  };
  var fi = "mosaic.progress.v1",
    Hh = ["tessera.progress.v1"],
    Dn = {
      personalBest: 0,
      sessions: [],
      highestLevel: 0,
      totalPuzzles: 0,
      averageEfficiency: 0,
      played: 0,
    };
  function jf() {
    return __storage;
  }
  var Us = null,
    di = {
      async load() {
        let e = jf();
        if (e)
          try {
            let t = await e.get(fi);
            return t
              ? { ...Dn, ...(typeof t == "string" ? JSON.parse(t) : t) }
              : { ...Dn };
          } catch {}
        try {
          let t = window.localStorage.getItem(fi);
          if (t) return { ...Dn, ...JSON.parse(t) };
          for (let n of Hh) {
            let r = window.localStorage.getItem(n);
            if (r) return { ...Dn, ...JSON.parse(r) };
          }
          return { ...Dn };
        } catch {}
        return Us ? { ...Us } : { ...Dn };
      },
      async save(e) {
        Us = { ...e };
        let t = jf();
        if (t)
          try {
            return (await t.set(fi, JSON.stringify(e)), !0);
          } catch {}
        try {
          return (window.localStorage.setItem(fi, JSON.stringify(e)), !0);
        } catch {}
        return !1;
      },
      merge(e, t) {
        let n = [
            {
              at: new Date().toISOString(),
              score: t.totalScore,
              puzzles: t.puzzlesCompleted,
              efficiency: t.averageEfficiency,
              level: t.hardestCompleted,
            },
            ...e.sessions,
          ].slice(0, 10),
          r = e.played + 1,
          o = e.totalPuzzles + t.puzzlesCompleted,
          i = Math.round(
            (e.averageEfficiency * e.played + t.averageEfficiency) / r,
          );
        return {
          personalBest: Math.max(e.personalBest, t.totalScore),
          highestLevel: Math.max(e.highestLevel, t.hardestCompleted),
          sessions: n,
          played: r,
          totalPuzzles: o,
          averageEfficiency: i,
        };
      },
    };
  var T = {
      INTRO: "INTRO",
      TUTORIAL: "TUTORIAL",
      TARGET_PREVIEW: "TARGET_PREVIEW",
      PUZZLE_ACTIVE: "PUZZLE_ACTIVE",
      PIECE_MOVING: "PIECE_MOVING",
      PUZZLE_COMPLETE: "PUZZLE_COMPLETE",
      ROUND_TRANSITION: "ROUND_TRANSITION",
      PAUSED: "PAUSED",
      RESULTS: "RESULTS",
    },
    Dr = 18e4,
    Qh = (e) => Math.max(900, Math.min(2e3, 700 + 110 * e)),
    Zh = 1050,
    Kh = 200,
    Xh = 2600,
    Gh = 18e3,
    q = () => (typeof performance < "u" ? performance.now() : Date.now()),
    pi = class {
      constructor(t = {}) {
        Bs(this, "getSnapshot", () => this.state);
        ((this.seed = t.seed ?? Math.floor(Math.random() * 1e9) >>> 0),
          (this.rng = Lr(this.seed)),
          (this.settings = {
            reducedMotion: !1,
            patterns: !1,
            sound: !1,
            ...t.settings,
          }),
          (this.listeners = new Set()),
          (this.timers = new Map()),
          (this.progress = null),
          (this.version = 0),
          (this.state = {
            phase: T.INTRO,
            resumePhase: null,
            roundKind: null,
            puzzle: null,
            roundIndex: 0,
            moves: 0,
            rotations: 0,
            swaps: 0,
            previewsUsed: 0,
            hintsUsed: 0,
            hintSlot: null,
            dragging: null,
            score: 0,
            level: 1,
            lastResult: null,
            tutorialDone: !1,
            sessionEndsAt: null,
            pausedRemainingMs: null,
            previewEndsAt: null,
            previewTotalMs: 0,
            metrics: null,
            progress: null,
            newPersonalBest: !1,
            settings: this.settings,
            version: 0,
            solvedFlash: !1,
          }),
          (this.difficulty = new Ar(1)),
          (this.recorder = new Or(`s-${this.seed}-${Date.now()}`, this.seed)),
          (this.roundStartMs = 0));
      }
      subscribe(t) {
        return (this.listeners.add(t), () => this.listeners.delete(t));
      }
      set(t) {
        (this.version++,
          (this.state = {
            ...this.state,
            ...t,
            version: this.version,
            settings: this.settings,
          }));
        for (let n of this.listeners) n();
      }
      touch() {
        this.set({});
      }
      async init() {
        let t = await di.load();
        ((this.progress = t),
          this.set({ progress: t, tutorialDone: t.played > 0 }));
      }
      updateSettings(t) {
        ((this.settings = { ...this.settings, ...t }), this.set({}));
      }
      after(t, n, r) {
        this.clear(t);
        let o = { fn: r, endAt: q() + n, remaining: null };
        ((o.id = setTimeout(() => {
          (this.timers.delete(t), r());
        }, n)),
          this.timers.set(t, o));
      }
      clear(t) {
        let n = this.timers.get(t);
        n && (clearTimeout(n.id), this.timers.delete(t));
      }
      clearAll() {
        for (let t of [...this.timers.keys()]) this.clear(t);
      }
      freezeTimers() {
        for (let [t, n] of this.timers)
          (clearTimeout(n.id),
            (n.remaining = Math.max(0, n.endAt - q())),
            this.timers.set(t, n));
      }
      thawTimers() {
        for (let [t, n] of this.timers) {
          let r = n.remaining ?? Math.max(0, n.endAt - q());
          ((n.endAt = q() + r),
            (n.remaining = null),
            (n.id = setTimeout(() => {
              (this.timers.delete(t), n.fn());
            }, r)),
            this.timers.set(t, n));
        }
      }
      begin({ skipTutorial: t = !1 } = {}) {
        (this.clearAll(), (this.rng = Lr(this.seed)));
        let n =
          this.progress && this.progress.highestLevel > 2
            ? Math.max(1, Math.min(14, this.progress.highestLevel - 2))
            : 1;
        ((this.difficulty = new Ar(n)),
          (this.recorder = new Or(`s-${this.seed}-${Date.now()}`, this.seed)),
          this.set({
            score: 0,
            roundIndex: 0,
            lastResult: null,
            metrics: null,
            newPersonalBest: !1,
            sessionEndsAt: null,
            level: n,
            hintSlot: null,
            dragging: null,
          }),
          t ? this.beginRound("warmup") : this.beginTutorial());
      }
      restartSession() {
        ((this.seed = (this.seed * 1103515245 + 12345) >>> 0),
          this.begin({ skipTutorial: !0 }));
      }
      beginTutorial() {
        let t = Ir[0],
          n = (a, c) => ({ shape: "quarter", rot: a, a: c, b: c }),
          r = [n(2, 0), n(3, 1), n(1, 2), n(0, 0)],
          o = r.map(le),
          i = [
            {
              id: 0,
              shape: "quarter",
              a: 0,
              b: 0,
              rot: 1,
              visualRot: 90,
              locked: !1,
              homeSlot: 0,
            },
            {
              id: 1,
              shape: "quarter",
              a: 1,
              b: 1,
              rot: 3,
              visualRot: 270,
              locked: !1,
              homeSlot: 1,
            },
            {
              id: 2,
              shape: "quarter",
              a: 2,
              b: 2,
              rot: 1,
              visualRot: 90,
              locked: !1,
              homeSlot: 2,
            },
            {
              id: 3,
              shape: "quarter",
              a: 0,
              b: 0,
              rot: 0,
              visualRot: 0,
              locked: !0,
              homeSlot: 3,
            },
          ],
          l = {
            id: "tutorial",
            level: 0,
            difficulty: 1,
            cols: 2,
            rows: 2,
            cells: 4,
            style: "bloom",
            paletteId: t.id,
            palette: t,
            target: r,
            targetSig: o,
            pieces: i,
            slots: [0, 2, 1, 3],
            locked: [3],
            scramble: [],
            allowSwaps: !0,
            previewMs: 3400,
            maxPreviews: 99,
            startSlots: [0, 2, 1, 3],
            startRotations: i.map((a) => a.rot),
            isTutorial: !0,
          },
          s = An(l);
        ((l.optimalMoves = s.cost),
          (l.optimalPlan = s.plan),
          (l.requiredRotations = s.rotations),
          (l.requiredMoves = s.swaps),
          this.recorder.startPuzzle(l, { index: 0, kind: "tutorial" }),
          this.set({
            phase: T.TARGET_PREVIEW,
            roundKind: "tutorial",
            puzzle: l,
            moves: 0,
            rotations: 0,
            swaps: 0,
            previewsUsed: 0,
            hintsUsed: 0,
            hintSlot: null,
            previewEndsAt: q() + 3400,
            previewTotalMs: 3400,
            solvedFlash: !1,
          }),
          this.after("preview", 3400, () => {
            ((this.roundStartMs = q()), this.set({ phase: T.PUZZLE_ACTIVE }));
          }));
      }
      tutorialPrompt() {
        let t = this.state.puzzle;
        if (!t || !t.isTutorial) return null;
        if (this.state.phase === T.TARGET_PREVIEW)
          return { text: "Study the artwork.", slots: [] };
        let n = ai(t);
        if (!n.length) return { text: "Perfect. Let\u2019s play.", slots: [] };
        let r = n.filter((o) => {
          let i = t.pieces[t.slots[o]];
          for (let l = 0; l < 4; l++)
            if (le({ ...i, rot: l }) === t.targetSig[o]) return !0;
          return !1;
        });
        return r.length
          ? {
              text: "Tap the marked tile to turn it.",
              slots: r.slice(0, 1),
              gesture: "tap",
            }
          : {
              text: "Drag one tile onto the other to swap them.",
              slots: n.slice(0, 2),
              gesture: "drag",
            };
      }
      beginRound(t) {
        let n = t === "warmup" ? On(1) : this.difficulty.params(),
          r = null;
        for (let l = 0; l < 6; l++) {
          let s = ci(this.rng, n, { seed: this.seed });
          if (Of(s).ok) {
            r = s;
            break;
          }
          r = r || s;
        }
        let o = this.state.roundIndex + (t === "session" ? 1 : 0);
        this.recorder.startPuzzle(r, { index: o, kind: t });
        let i = t === "warmup" ? 4200 : r.previewMs;
        (this.set({
          phase: T.TARGET_PREVIEW,
          roundKind: t,
          puzzle: r,
          roundIndex: o,
          moves: 0,
          rotations: 0,
          swaps: 0,
          previewsUsed: 0,
          hintsUsed: 0,
          hintSlot: null,
          previewEndsAt: q() + i,
          previewTotalMs: i,
          dragging: null,
          level: n.level,
          solvedFlash: !1,
        }),
          this.after("preview", i, () => {
            ((this.roundStartMs = q()),
              this.recorder.current && (this.recorder.current.startMs = q()),
              this.set({ phase: T.PUZZLE_ACTIVE }));
          }));
      }
      startMainSession() {
        (this.set({ sessionEndsAt: q() + Dr }),
          this.after("session", Dr, () => this.endSession("time")),
          this.beginRound("session"));
      }
      msLeft() {
        let t = this.state;
        return t.pausedRemainingMs != null
          ? t.pausedRemainingMs
          : t.sessionEndsAt
            ? Math.max(0, t.sessionEndsAt - q())
            : Dr;
      }
      canInteract() {
        let t = this.state.phase;
        return t === T.PUZZLE_ACTIVE || t === T.PIECE_MOVING;
      }
      rotatePiece(t) {
        if (!this.canInteract() || this.state.dragging != null) return !1;
        let n = this.state.puzzle,
          r = n.pieces[t];
        if (!r || r.locked) return !1;
        if (G[r.shape].rotStates === 1)
          return (
            this.recorder.action({ kind: "rotate-noop", piece: t }),
            "noop"
          );
        let o = r.rot;
        return (
          (r.rot = (r.rot + 1) % 4),
          (r.visualRot += 90),
          this.recorder.action({
            kind: "rotate",
            piece: t,
            slot: n.slots.indexOf(t),
            fromRotation: o,
            toRotation: r.rot,
          }),
          this.set({
            moves: this.state.moves + 1,
            rotations: this.state.rotations + 1,
            hintSlot: null,
          }),
          this.checkSolved(),
          !0
        );
      }
      beginDrag(t) {
        if (!this.canInteract()) return !1;
        let n = this.state.puzzle.pieces[t];
        return !n || n.locked
          ? !1
          : (this.set({ phase: T.PIECE_MOVING, dragging: t }), !0);
      }
      endDrag(t) {
        if (this.state.dragging == null) return !1;
        let n = this.state.dragging,
          r = this.state.puzzle,
          o = r.slots.indexOf(n),
          i = !1;
        if (
          t != null &&
          t !== o &&
          t >= 0 &&
          t < r.slots.length &&
          !r.pieces[r.slots[t]].locked
        ) {
          let l = r.slots[t];
          ((r.slots[o] = l),
            (r.slots[t] = n),
            (i = !0),
            this.recorder.action({
              kind: "swap",
              piece: n,
              other: l,
              fromSlot: o,
              toSlot: t,
            }));
        } else
          t != null &&
            this.recorder.action({
              kind: "drop-cancelled",
              piece: n,
              fromSlot: o,
              toSlot: t,
            });
        return (
          this.set({
            phase: T.PUZZLE_ACTIVE,
            dragging: null,
            moves: this.state.moves + (i ? 1 : 0),
            swaps: this.state.swaps + (i ? 1 : 0),
            hintSlot: i ? null : this.state.hintSlot,
          }),
          i && this.checkSolved(),
          i
        );
      }
      cancelDrag() {
        this.state.dragging != null &&
          (this.recorder.action({
            kind: "drag-cancelled",
            piece: this.state.dragging,
          }),
          this.set({ phase: T.PUZZLE_ACTIVE, dragging: null }));
      }
      previewAllowed() {
        let t = this.state;
        return !t.puzzle || t.phase !== T.PUZZLE_ACTIVE
          ? !1
          : t.previewsUsed < (t.puzzle.maxPreviews ?? 0)
            ? !0
            : q() - this.roundStartMs > 4e4;
      }
      usePreview() {
        if (!this.previewAllowed()) return !1;
        (this.recorder.action({ kind: "preview" }),
          this.recorder.current &&
            (this.recorder.current.previewsUsed = this.state.previewsUsed + 1));
        let t = Qh(this.state.puzzle.pieces.filter((n) => !n.locked).length);
        return (
          this.set({
            phase: T.TARGET_PREVIEW,
            previewsUsed: this.state.previewsUsed + 1,
            previewEndsAt: q() + t,
            previewTotalMs: t,
            hintSlot: null,
          }),
          this.after("preview", t, () => this.set({ phase: T.PUZZLE_ACTIVE })),
          !0
        );
      }
      hintAvailable() {
        let t = this.state;
        return t.phase !== T.PUZZLE_ACTIVE || !t.puzzle || t.puzzle.isTutorial
          ? !1
          : q() - this.roundStartMs > Gh || t.moves > t.puzzle.optimalMoves + 3;
      }
      useHint() {
        if (!this.hintAvailable()) return !1;
        let t = ai(this.state.puzzle);
        if (!t.length) return !1;
        let n = t[this.rng.int(t.length)];
        return (
          this.recorder.action({ kind: "hint", slot: n }),
          this.recorder.current &&
            (this.recorder.current.hintsUsed = this.state.hintsUsed + 1),
          this.set({ hintSlot: n, hintsUsed: this.state.hintsUsed + 1 }),
          this.after("hint", Xh, () => this.set({ hintSlot: null })),
          !0
        );
      }
      checkSolved() {
        let t = this.state.puzzle;
        if (!t || !ui(t)) return !1;
        (this.clear("hint"), this.clear("preview"));
        let n = this.state,
          r = n.roundKind,
          o = Math.max(0.4, (q() - this.roundStartMs) / 1e3),
          i = {
            completed: !0,
            moves: n.moves,
            rotations: n.rotations,
            swaps: n.swaps,
            previewsUsed: n.previewsUsed,
            hintsUsed: n.hintsUsed,
            optimalMoves: t.optimalMoves,
            difficulty: t.difficulty,
            pieces: t.pieces.filter((a) => !a.locked).length,
            durationSec: o,
            level: t.level,
            kind: r,
          },
          l = r === "session" ? Uf(i) : { total: 0 };
        ((i.score = l.total),
          this.recorder.finishPuzzle({
            ...i,
            completionStatus: "solved",
            scoreAwarded: l.total,
            scoreBreakdown: l,
          }));
        let s = n.level;
        (r === "session" && (s = this.difficulty.record(i).level),
          this.set({
            phase: T.PUZZLE_COMPLETE,
            score: n.score + l.total,
            lastResult: { ...i, breakdown: l },
            level: s,
            hintSlot: null,
            dragging: null,
            solvedFlash: !0,
          }));
        return (
          this.after("complete", Zh, () => {
            (this.set({ phase: T.ROUND_TRANSITION, solvedFlash: !1 }),
              this.after("transition", Kh, () => {
                if (r === "tutorial") {
                  this.beginRound("warmup");
                  return;
                }
                if (r === "warmup") {
                  this.startMainSession();
                  return;
                }
                if (this.msLeft() < 6e3) {
                  this.endSession("time");
                  return;
                }
                this.beginRound("session");
              }));
          }),
          !0
        );
      }
      pause() {
        if (
          this.state.phase === T.PAUSED ||
          this.state.phase === T.RESULTS ||
          this.state.phase === T.INTRO
        )
          return;
        this.freezeTimers();
        let t = this.state.sessionEndsAt
          ? Math.max(0, this.state.sessionEndsAt - q())
          : null;
        this.set({
          resumePhase:
            this.state.dragging != null ? T.PUZZLE_ACTIVE : this.state.phase,
          phase: T.PAUSED,
          dragging: null,
          pausedRemainingMs: t,
          previewRemainingMs: this.state.previewEndsAt
            ? Math.max(0, this.state.previewEndsAt - q())
            : null,
        });
      }
      resume() {
        if (this.state.phase !== T.PAUSED) return;
        let t = this.state.pausedRemainingMs,
          n = this.state.previewRemainingMs;
        (this.set({
          phase: this.state.resumePhase || T.PUZZLE_ACTIVE,
          resumePhase: null,
          sessionEndsAt: t != null ? q() + t : this.state.sessionEndsAt,
          pausedRemainingMs: null,
          previewEndsAt: n != null ? q() + n : this.state.previewEndsAt,
          previewRemainingMs: null,
        }),
          this.thawTimers());
      }
      endSession(t = "time") {
        this.clearAll();
        let n = this.state;
        this.recorder.current &&
          this.recorder.finishPuzzle({
            completed: !1,
            completionStatus: t === "time" ? "timeout" : "abandoned",
            moves: n.moves,
            rotations: n.rotations,
            swaps: n.swaps,
            previewsUsed: n.previewsUsed,
            hintsUsed: n.hintsUsed,
            optimalMoves: n.puzzle ? n.puzzle.optimalMoves : 0,
            difficulty: n.puzzle ? n.puzzle.difficulty : 0,
            pieces: n.puzzle
              ? n.puzzle.pieces.filter((a) => !a.locked).length
              : 0,
            scoreAwarded: 0,
          });
        let r = this.recorder.rounds.filter((a) => a.kind === "session"),
          o = Ff(r, n.score);
        o.highestReached = Math.max(o.highestReached, this.difficulty.peak);
        let i = this.progress || {
            personalBest: 0,
            sessions: [],
            highestLevel: 0,
            totalPuzzles: 0,
            averageEfficiency: 0,
            played: 0,
          },
          l = o.totalScore > i.personalBest && o.puzzlesCompleted > 0,
          s = di.merge(i, o);
        ((this.progress = s),
          di.save(s),
          this.set({
            phase: T.RESULTS,
            metrics: o,
            progress: s,
            newPersonalBest: l,
            dragging: null,
            hintSlot: null,
          }));
      }
      exportSession() {
        return this.recorder.export();
      }
      debugPlan() {
        if (!this.state.puzzle) return null;
        let t = An(this.state.puzzle);
        return {
          cost: t.cost,
          plan: t.plan,
          slots: this.state.puzzle.slots.slice(),
        };
      }
    };

export {
  pi as Engine,
  T as PHASE,
  G as SHAPES,
  Ir as PALETTES,
  di as progressStore,
  Dr as SESSION_MS,
};
