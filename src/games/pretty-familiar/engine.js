/* eslint-disable */
// Pretty Familiar game engine: catalogue, round generator, adaptive difficulty,
// scoring and session state. Carried over unchanged from the original game's
// compiled build so it plays exactly the same; only saving was rerouted. It
// has no UI. The readable API is the export list at the bottom.

let __storage = null;
/** Give the engine somewhere to keep the profile: { getItem, setItem }. */
export function useStorage(adapter) {
  __storage = adapter;
}

  function ii(e) {
    let t = e >>> 0 || 2654435769,
      n = () => {
        t = (t + 1831565813) >>> 0;
        let r = t;
        return (
          (r = Math.imul(r ^ (r >>> 15), r | 1)),
          (r ^= r + Math.imul(r ^ (r >>> 7), r | 61)),
          ((r ^ (r >>> 14)) >>> 0) / 4294967296
        );
      };
    return ((n.seed = e), n);
  }
  var Qs = (e, t, n) => t + Math.floor(e() * (n - t + 1));
  function Bs(e, t, n) {
    let r = 0,
      l = t.map((o) => {
        let s = Math.max(0, n(o));
        return ((r += s), s);
      });
    if (r <= 0) return t.length ? t[Math.floor(e() * t.length)] : null;
    let i = e() * r;
    for (let o = 0; o < t.length; o += 1)
      if (((i -= l[o]), i <= 0)) return t[o];
    return t[t.length - 1];
  }
  var Qn = (e, t) => {
    let n = t.slice();
    for (let r = n.length - 1; r > 0; r -= 1) {
      let l = Math.floor(e() * (r + 1));
      [n[r], n[l]] = [n[l], n[r]];
    }
    return n;
  };
  var Rf = [
      {
        level: 1,
        name: "Blush",
        tier: 1,
        gridSize: 4,
        lagBias: 0.2,
        twinTrapProb: 0,
        lookalikeNewBias: 0,
        allowLookalikes: !1,
        freezeProb: 0.3,
        freezeMin: 4,
        freezeMax: 8,
      },
      {
        level: 2,
        name: "Ros\xE9",
        tier: 2,
        gridSize: 6,
        lagBias: 0.4,
        twinTrapProb: 0,
        lookalikeNewBias: 0,
        allowLookalikes: !1,
        freezeProb: 0.42,
        freezeMin: 5,
        freezeMax: 10,
      },
      {
        level: 3,
        name: "Bloom",
        tier: 3,
        gridSize: 8,
        lagBias: 0.6,
        twinTrapProb: 0.3,
        lookalikeNewBias: 0.3,
        allowLookalikes: !0,
        freezeProb: 0.52,
        freezeMin: 6,
        freezeMax: 12,
      },
      {
        level: 4,
        name: "Sparkle",
        tier: 4,
        gridSize: 9,
        lagBias: 0.8,
        twinTrapProb: 0.45,
        lookalikeNewBias: 0.45,
        allowLookalikes: !0,
        freezeProb: 0.62,
        freezeMin: 7,
        freezeMax: 13,
      },
      {
        level: 5,
        name: "Diamond",
        tier: 5,
        gridSize: 12,
        lagBias: 1,
        twinTrapProb: 0.6,
        lookalikeNewBias: 0.55,
        allowLookalikes: !0,
        freezeProb: 0.7,
        freezeMin: 7,
        freezeMax: 14,
      },
      {
        level: 6,
        name: "Couture",
        tier: 5,
        gridSize: 15,
        lagBias: 1.2,
        twinTrapProb: 0.7,
        lookalikeNewBias: 0.65,
        allowLookalikes: !0,
        freezeProb: 0.76,
        freezeMin: 8,
        freezeMax: 15,
      },
    ],
    Ws = Rf.length,
    $0 = (e) => 2400 + e * 800,
    Ir = (e) => (e.length ? e.reduce((t, n) => t + n, 0) / e.length : 0),
    oi = class {
      constructor({ startLevel: t = 1, adaptive: n = !0 } = {}) {
        ((this.adaptive = n),
          (this.value = Math.max(1, Math.min(Ws, t))),
          (this.rounds = []),
          (this.cooldown = 0),
          (this.highestLevel = this.level));
      }
      get level() {
        return Math.max(1, Math.min(Ws, Math.floor(this.value + 1e-9)));
      }
      config() {
        let t = Rf[this.level - 1],
          n = this.rounds.filter((i) => i.twinPresent),
          r = n.length >= 4 ? 1 - Ir(n.map((i) => (i.correct ? 1 : 0))) : 0,
          l = Math.min(0.6, Math.max(0, (r - 0.3) * 1.5));
        return {
          ...t,
          twinTrapProb: t.twinTrapProb * (1 - l),
          lookalikeNewBias: t.lookalikeNewBias * (1 - l),
          deadlineMs: $0(t.gridSize),
        };
      }
      onRound(t) {
        if ((this.rounds.push(t), !this.adaptive)) return;
        if (this.cooldown > 0) {
          this.cooldown -= 1;
          return;
        }
        let n = this.rounds.slice(-6),
          r = this.rounds.slice(-4);
        if (n.length < 4) return;
        let l = Ir(n.map((u) => (u.correct ? 1 : 0))),
          i = Ir(r.map((u) => (u.correct ? 1 : 0))),
          o = this.consecutiveCorrect(),
          s = 0;
        (i >= 0.99 && o >= 3
          ? (s = 0.7)
          : l >= 0.75
            ? (s = 0.34)
            : l <= 0.4
              ? (s = -0.5)
              : l <= 0.58 && (s = -0.2),
          s !== 0 &&
            ((this.value = Math.max(1, Math.min(Ws + 0.999, this.value + s))),
            (this.cooldown = 2),
            (this.highestLevel = Math.max(this.highestLevel, this.level))));
      }
      consecutiveCorrect() {
        let t = 0;
        for (
          let n = this.rounds.length - 1;
          n >= 0 && this.rounds[n].correct;
          n -= 1
        )
          t += 1;
        return t;
      }
      stats() {
        let t = this.rounds,
          n = t.filter((l) => l.twinPresent),
          r = (l) => (l.length ? Ir(l.map((i) => (i.correct ? 1 : 0))) : null);
        return {
          overallAccuracy: r(t),
          twinAccuracy: r(n),
          avgResponseTime: t.length ? Ir(t.map((l) => l.rt)) : null,
          accuracyByGrid: t.reduce(
            (l, i) => ((l[i.gridSize] ||= []).push(i.correct ? 1 : 0), l),
            {},
          ),
          accuracyByOldestDistractor: t.reduce((l, i) => {
            let o =
              i.maxDistractorLag == null
                ? "n/a"
                : i.maxDistractorLag <= 5
                  ? "1-5"
                  : i.maxDistractorLag <= 11
                    ? "6-11"
                    : i.maxDistractorLag <= 19
                      ? "12-19"
                      : "20+";
            return ((l[o] ||= []).push(i.correct ? 1 : 0), l);
          }, {}),
          highestLevel: this.highestLevel,
        };
      }
    };
  var F = (e, t, n, r, l = null, i = null) => ({
      objectId: e,
      category: t,
      displayName: n,
      tier: r,
      visualSimilarityGroup: l || e,
      variant: i,
      asset: e,
    }),
    on = [
      F("lipstick_pink", "beauty", "Pink Lipstick", 1, "lipstick", "pink"),
      F("handbag_pink", "fashion", "Pink Handbag", 1, "handbag", "pink"),
      F("bow_pink", "fashion", "Pink Bow", 1, "bow", "pink"),
      F("diamond", "jewellery", "Diamond", 1),
      F("macaron_pink", "treats", "Rose Macaron", 1, "macaron", "pink"),
      F("teddy_bear", "cute", "Teddy Bear", 1),
      F("coffee_cup", "lifestyle", "Coffee Cup", 1),
      F("butterfly", "cute", "Butterfly", 1),
      F("heel_pink", "fashion", "Pink Heel", 1, "heel", "pink"),
      F("perfume_round", "beauty", "Round Perfume", 1, "perfume", "round"),
      F(
        "cupcake_strawberry",
        "treats",
        "Strawberry Cupcake",
        1,
        "cupcake",
        "strawberry",
      ),
      F("star", "cute", "Star", 1),
      F("heart", "cute", "Heart", 2),
      F("moon", "cute", "Crescent Moon", 2),
      F("flower", "cute", "Flower", 2),
      F("cherry", "treats", "Cherries", 2),
      F("ice_cream", "treats", "Ice Cream", 2),
      F("camera", "lifestyle", "Camera", 2),
      F("phone", "lifestyle", "Phone", 2),
      F("candle", "lifestyle", "Candle", 2),
      F("gift_box", "cute", "Gift Box", 2),
      F("key", "cute", "Heart Key", 2),
      F("shopping_bag", "lifestyle", "Shopping Bag", 2),
      F("tiara", "jewellery", "Tiara", 2),
      F(
        "pearl_necklace",
        "jewellery",
        "Pearl Necklace",
        2,
        "necklace",
        "pearl",
      ),
      F(
        "sunglasses_heart",
        "fashion",
        "Heart Sunglasses",
        2,
        "sunglasses",
        "heart",
      ),
      F("lipstick_red", "beauty", "Red Lipstick", 3, "lipstick", "red"),
      F("handbag_lilac", "fashion", "Lilac Handbag", 3, "handbag", "lilac"),
      F("bow_violet", "fashion", "Violet Bow", 3, "bow", "violet"),
      F("macaron_lilac", "treats", "Lavender Macaron", 3, "macaron", "lilac"),
      F("perfume_square", "beauty", "Square Perfume", 3, "perfume", "square"),
      F(
        "sunglasses_round",
        "fashion",
        "Round Sunglasses",
        3,
        "sunglasses",
        "round",
      ),
      F("heel_red", "fashion", "Red Heel", 3, "heel", "red"),
      F("cupcake_cherry", "treats", "Cherry Cupcake", 3, "cupcake", "cherry"),
      F("nail_polish_pink", "beauty", "Pink Polish", 3, "polish", "pink"),
      F("seashell", "cute", "Seashell", 3),
      F("cocktail_pink", "treats", "Pink Cocktail", 3),
      F("love_letter", "cute", "Love Letter", 3),
      F("polaroid", "lifestyle", "Instant Photo", 3),
      F("headphones", "lifestyle", "Headphones", 3),
      F("lipstick_berry", "beauty", "Berry Lipstick", 4, "lipstick", "berry"),
      F("nail_polish_lilac", "beauty", "Lilac Polish", 4, "polish", "lilac"),
      F(
        "diamond_necklace",
        "jewellery",
        "Diamond Necklace",
        4,
        "necklace",
        "diamond",
      ),
      F("gemstone_pink", "jewellery", "Pink Gem", 4, "gemstone", "pink"),
      F("gemstone_blue", "jewellery", "Blue Gem", 4, "gemstone", "blue"),
      F("ring", "jewellery", "Ring", 4),
      F("pearl_earrings", "jewellery", "Pearl Earrings", 4),
      F("charm_bracelet", "jewellery", "Charm Bracelet", 4),
      F("gold_hoop", "jewellery", "Gold Hoop", 4),
      F("heart_pendant", "jewellery", "Heart Pendant", 4),
      F("mascara", "beauty", "Mascara", 4),
      F("compact_mirror", "beauty", "Compact Mirror", 4),
      F("clutch", "fashion", "Clutch", 4),
      F("ballet_flat", "fashion", "Ballet Flat", 4),
      F("mini_dress", "fashion", "Mini Dress", 4),
      F("beret", "fashion", "Beret", 5),
      F("silk_scarf", "fashion", "Silk Scarf", 5),
      F("hairbrush", "beauty", "Hairbrush", 5),
      F("makeup_brush", "beauty", "Makeup Brush", 5),
      F("skincare_jar", "beauty", "Skincare Jar", 5),
      F("powder_puff", "beauty", "Powder Puff", 5),
      F("lip_print", "beauty", "Lip Print", 5),
      F("strawberry", "treats", "Strawberry", 5),
      F("choc_heart", "treats", "Chocolate Heart", 5),
      F("candy", "treats", "Candy", 5),
      F("sparkling_glass", "treats", "Sparkling Glass", 5),
      F("clover", "cute", "Lucky Clover", 5),
      F("diary", "lifestyle", "Diary", 5),
      F("slippers", "lifestyle", "Fluffy Slippers", 5),
      F("sleep_mask", "lifestyle", "Sleep Mask", 5),
    ],
    le = Object.fromEntries(on.map((e) => [e.objectId, e])),
    Z0 = on.reduce(
      (e, t) => ((e[t.visualSimilarityGroup] ||= []).push(t.objectId), e),
      {},
    ),
    Rr = Object.fromEntries(Object.entries(Z0).filter(([, e]) => e.length > 1));
  var Ff = (e) => on.filter((t) => t.tier <= e);
  var si = class {
    constructor() {
      ((this.map = new Map()), (this.order = []));
    }
    has(t) {
      return this.map.has(t);
    }
    get size() {
      return this.map.size;
    }
    ids() {
      return this.order.slice();
    }
    record(t, n) {
      let r = this.map.get(t);
      if (!r)
        return (
          this.map.set(t, {
            firstIndex: n,
            lastIndex: n,
            timesShown: 1,
            indices: [n],
          }),
          this.order.push(t),
          { wasNew: !0, lagSinceLast: null, lagSinceFirst: null, timesShown: 1 }
        );
      let l = n - r.lastIndex,
        i = n - r.firstIndex;
      return (
        (r.lastIndex = n),
        (r.timesShown += 1),
        r.indices.push(n),
        {
          wasNew: !1,
          lagSinceLast: l,
          lagSinceFirst: i,
          timesShown: r.timesShown,
        }
      );
    }
    lagOf(t, n) {
      let r = this.map.get(t);
      return r ? n - r.lastIndex : 1 / 0;
    }
    timesShown(t) {
      return this.map.get(t)?.timesShown ?? 0;
    }
    groupsSeen(t) {
      let n = new Set();
      return (this.order.forEach((r) => n.add(t[r].visualSimilarityGroup)), n);
    }
    reset() {
      (this.map.clear(), (this.order = []));
    }
  };
  var Of = 14,
    ai = class {
      constructor({
        rng: t,
        difficulty: n,
        preCollected: r = [],
        recentlyUsed: l = [],
      }) {
        ((this.rng = t),
          (this.difficulty = n),
          (this.preCollected = r.filter((i) => le[i])),
          (this.recentlyUsed = new Set(l)),
          (this.seen = new si()),
          (this.roundIndex = 0),
          (this.lastGrid = []),
          (this.frozenUntil = {}),
          (this.groupRep = {}),
          Object.entries(Rr).forEach(([i, o]) => {
            this.groupRep[i] = Qn(this.rng, o)[0];
          }));
      }
      poolIds(t, n) {
        return Ff(t)
          .filter((r) => {
            if (n.allowLookalikes) return !0;
            let l = r.visualSimilarityGroup;
            return Rr[l] ? this.groupRep[l] === r.objectId : !0;
          })
          .map((r) => r.objectId);
      }
      poolFor(t, n = 6, r = !1) {
        let l = (s) =>
            s.filter(
              (u) => !this.seen.has(u) && !(r && this.recentlyUsed.has(u)),
            ).length,
          i = t.tier,
          o = this.poolIds(i, t);
        for (; i < 5 && l(o) < n;) ((i += 1), (o = this.poolIds(i, t)));
        return o;
      }
      seedCollection() {
        let t = this.difficulty.config(),
          n = Math.max(3, t.gridSize - 1),
          r = [],
          l = new Set();
        this.preCollected.forEach((o) => {
          this.seen.has(o) ||
            (r.push(o),
            l.add(le[o].visualSimilarityGroup),
            this.seen.record(o, 0));
        });
        let i = Qn(this.rng, this.poolFor(t, n + 2, !0));
        return (
          [
            ...i.filter((o) => !this.recentlyUsed.has(o)),
            ...i.filter((o) => this.recentlyUsed.has(o)),
          ].forEach((o) => {
            if (r.length >= n || this.seen.has(o)) return;
            let s = le[o].visualSimilarityGroup;
            l.has(s) || (l.add(s), r.push(o), this.seen.record(o, 0));
          }),
          (this.roundIndex = 1),
          (this.lastGrid = r.slice()),
          r.map((o) => ({
            objectId: o,
            displayName: le[o].displayName,
            isNew: !0,
            lag: null,
          }))
        );
      }
      pickNewObject(t, n, r) {
        let l = this.seen.groupsSeen(le),
          i = t.filter((c) => l.has(le[c].visualSimilarityGroup)),
          o = t.filter((c) => !l.has(le[c].visualSimilarityGroup)),
          s;
        n.allowLookalikes && i.length && this.rng() < n.lookalikeNewBias
          ? (s = i)
          : (s = o.length ? o : t);
        let u = this.lastGrid.slice(0, 3).map((c) => le[c].category);
        return Bs(this.rng, s, (c) => {
          let m = 1;
          return (
            u.includes(le[c].category) && (m *= 0.7),
            r <= Of && this.recentlyUsed.has(c) && (m *= 0.06),
            (m *= 0.6 + this.rng() * 0.8),
            m
          );
        });
      }
      thawed(t, n) {
        let r = this.seen.ids(),
          l = r.filter((i) => (this.frozenUntil[i] || 0) <= t);
        if (l.length < n) {
          let i = r
            .filter((o) => (this.frozenUntil[o] || 0) > t)
            .sort(
              (o, s) => (this.frozenUntil[o] || 0) - (this.frozenUntil[s] || 0),
            );
          for (; l.length < n && i.length;) {
            let o = i.shift();
            ((this.frozenUntil[o] = 0), l.push(o));
          }
        }
        return l;
      }
      pickDistractors(t, n, r, l) {
        let i = this.thawed(l, t),
          o = Math.max(1, ...i.map((y) => this.seen.lagOf(y, l))),
          s = i.reduce((y, g) => {
            let C = le[g].visualSimilarityGroup;
            return ((y[C] = (y[C] || 0) + 1), y);
          }, {}),
          u = [],
          c = new Set(
            i.concat(
              (Rr[le[n].visualSimilarityGroup] || []).filter(
                (y) => y !== n && this.seen.has(y),
              ),
            ),
          ),
          m = (Rr[le[n].visualSimilarityGroup] || []).filter(
            (y) => y !== n && this.seen.has(y),
          );
        if (r.twinTrapProb > 0 && m.length && this.rng() < r.twinTrapProb) {
          let y = Qn(this.rng, m)[0];
          ((this.frozenUntil[y] = 0),
            u.push(y),
            c.delete(y),
            c.has(y) || c.delete(y));
        }
        for (; u.length < t && c.size > 0;) {
          let y = [...c],
            g = Bs(this.rng, y, (C) => {
              let T = this.seen.lagOf(C, l),
                N = 1 + r.lagBias * (T / o) * 2;
              return (
                this.lastGrid.includes(C) && (N *= 0.35),
                (s[le[C].visualSimilarityGroup] || 0) > 1 &&
                  (N *= 1 + r.lagBias * 0.5),
                (N *= 0.7 + this.rng() * 0.6),
                N
              );
            });
          (u.push(g), c.delete(g));
        }
        if (
          r.level <= 2 &&
          u.length > 1 &&
          !u.some((g) => this.seen.lagOf(g, l) <= 3)
        ) {
          let g = i.filter((C) => this.seen.lagOf(C, l) <= 3 && !u.includes(C));
          if (g.length) {
            let C = 0;
            (u.forEach((T, N) => {
              this.seen.lagOf(T, l) > this.seen.lagOf(u[C], l) && (C = N);
            }),
              (u[C] = Qn(this.rng, g)[0]));
          }
        }
        return u;
      }
      nextRound() {
        let t = this.difficulty.config(),
          n = this.roundIndex,
          r = n <= Of,
          i = this.poolFor(t, r ? 10 : 6, r).filter((Q) => !this.seen.has(Q));
        if (!i.length) return null;
        let o = Math.min(t.gridSize, this.seen.size + 1),
          s = this.pickNewObject(i, t, n),
          u = this.pickDistractors(o - 1, s, t, n),
          c = {};
        u.forEach((Q) => {
          c[Q] = this.seen.lagOf(Q, n);
        });
        let m = le[s].visualSimilarityGroup,
          y = u.some((Q) => le[Q].visualSimilarityGroup === m),
          g = Qn(this.rng, [s, ...u]),
          C = g.map((Q) => {
            let d = le[Q];
            return {
              objectId: Q,
              displayName: d.displayName,
              category: d.category,
              visualSimilarityGroup: d.visualSimilarityGroup,
              isNew: Q === s,
              lag: Q === s ? null : c[Q],
            };
          }),
          T = t.freezeProb * 0.09;
        (u.forEach((Q) => {
          (this.seen.record(Q, n),
            (this.frozenUntil[Q] =
              this.rng() < T ? n + Qs(this.rng, t.freezeMin, t.freezeMax) : 0));
        }),
          this.seen.record(s, n),
          (this.frozenUntil[s] =
            this.rng() < t.freezeProb
              ? n + Qs(this.rng, t.freezeMin, t.freezeMax)
              : 0));
        let N = u.map((Q) => c[Q]);
        return (
          (this.lastGrid = g.slice()),
          (this.roundIndex += 1),
          {
            roundIndex: n,
            roundNumber: n,
            gridSize: o,
            tiles: C,
            newObjectId: s,
            correctIndex: g.indexOf(s),
            distractorIds: u.slice(),
            distractorLags: N,
            maxDistractorLag: N.length ? Math.max(...N) : null,
            minDistractorLag: N.length ? Math.min(...N) : null,
            twinPresent: y,
            collectionSize: this.seen.size,
            level: this.difficulty.level,
            levelName: t.name,
            deadlineMs: t.deadlineMs,
          }
        );
      }
    },
    T1 = on.length;
  var be = {
      BASE_FIND: 100,
      GRID_STEP: 15,
      GRID_FREE: 4,
      COLLECTION_STEP: 20,
      COLLECTION_PER: 6,
      TWIN_BONUS: 50,
      DIFFICULTY_STEP: 0.06,
      gridBonus(e) {
        return Math.max(0, e - be.GRID_FREE) * be.GRID_STEP;
      },
      collectionBonus(e) {
        return Math.floor(e / be.COLLECTION_PER) * be.COLLECTION_STEP;
      },
      depthBonus(e) {
        let t = e;
        return t == null
          ? 0
          : t >= 14
            ? 100
            : t >= 10
              ? 75
              : t >= 7
                ? 50
                : t >= 4
                  ? 25
                  : 0;
      },
      streakBonus(e) {
        return e === 5
          ? 50
          : e === 10
            ? 150
            : e >= 20 && e % 10 === 0
              ? 300
              : 0;
      },
    },
    ui = class {
      constructor() {
        ((this.total = 0), (this.streak = 0), (this.bestStreak = 0));
      }
      award(t, n) {
        if (!n)
          return (
            (this.streak = 0),
            {
              points: 0,
              base: 0,
              gridBonus: 0,
              collectionBonus: 0,
              depthBonus: 0,
              twinBonus: 0,
              streakBonus: 0,
              streak: 0,
              milestone: 0,
            }
          );
        let r = be.BASE_FIND,
          l = be.gridBonus(t.gridSize),
          i = be.collectionBonus(t.collectionSize),
          o = be.depthBonus(t.maxDistractorLag),
          s = t.twinPresent ? be.TWIN_BONUS : 0,
          u = 1 + (t.level - 1) * be.DIFFICULTY_STEP,
          c = Math.round((r + l + i + o + s) * u);
        ((this.streak += 1),
          (this.bestStreak = Math.max(this.bestStreak, this.streak)));
        let m = be.streakBonus(this.streak),
          y = c + m;
        return (
          (this.total += y),
          {
            points: y,
            base: r,
            gridBonus: l,
            collectionBonus: i,
            depthBonus: o,
            twinBonus: s,
            streakBonus: m,
            multiplier: u,
            streak: this.streak,
            milestone: m > 0 ? this.streak : 0,
          }
        );
      }
    };
  var zf = 0,
    ci = class {
      constructor({ seed: t, startedAt: n }) {
        ((zf += 1),
          (this.sessionId = `pf-${n}-${zf}`),
          (this.seed = t),
          (this.startedAt = n),
          (this.rows = []));
      }
      record({
        round: t,
        tappedObjectId: n,
        correct: r,
        rt: l,
        award: i,
        difficultyValue: o,
        paused: s,
        timedOut: u,
        timestamp: c,
      }) {
        this.rows.push({
          sessionId: this.sessionId,
          seed: this.seed,
          roundNumber: this.rows.length + 1,
          gridSize: t.gridSize,
          newObjectId: t.newObjectId,
          newObjectCategory: t.tiles.find((m) => m.isNew)?.category,
          newObjectSimilarityGroup: t.tiles.find((m) => m.isNew)
            ?.visualSimilarityGroup,
          gridObjectIds: t.tiles.map((m) => m.objectId),
          distractorIds: t.distractorIds,
          distractorLags: t.distractorLags,
          oldestDistractorLag: t.maxDistractorLag,
          newestDistractorLag: t.minDistractorLag,
          twinInGrid: t.twinPresent,
          collectionSize: t.collectionSize,
          tappedObjectId: u ? null : n,
          response: u ? "timeout" : "tap",
          correct: r,
          responseTimeMs: l,
          difficultyLevel: t.level,
          difficultyValue: o,
          scoreAwarded: i.points,
          streakAfter: i.streak,
          pausedDuringRound: !!s,
          timestamp: c,
        });
      }
      metrics({
        totalScore: t,
        bestStreak: n,
        difficultyStats: r,
        collectionSize: l,
        durationMs: i,
      }) {
        let o = this.rows,
          s = o.filter((y) => !y.pausedDuringRound && y.response !== "timeout"),
          u = o.filter((y) => y.twinInGrid),
          c = o.filter((y) => y.correct),
          m = (y) =>
            y.length ? y.filter((g) => g.correct).length / y.length : null;
        return {
          totalScore: t,
          rounds: o.length,
          overallAccuracy: m(o),
          twinAccuracy: m(u),
          twinRounds: u.length,
          longestStreak: n,
          deepestRecall: c.length
            ? Math.max(...c.map((y) => y.oldestDistractorLag || 0))
            : 0,
          largestGridSolved: c.length
            ? Math.max(...c.map((y) => y.gridSize))
            : 0,
          avgResponseTimeMs: s.length
            ? Math.round(s.reduce((y, g) => y + g.responseTimeMs, 0) / s.length)
            : null,
          highestLevel: r.highestLevel,
          objectsCollected: l,
          accuracyByGrid: r.accuracyByGrid,
          accuracyByOldestDistractor: r.accuracyByOldestDistractor,
          durationMs: i,
          seed: this.seed,
          sessionId: this.sessionId,
        };
      }
    };
  var Af = "prettyFamiliar.profile.v1",
    js = {
      bestScore: 0,
      bestAccuracy: 0,
      longestStreak: 0,
      deepestRecall: 0,
      largestGrid: 0,
      highestLevel: 1,
      gamesPlayed: 0,
      mostCollected: 0,
      sessions: [],
      settings: null,
    },
    Us = null;
  function Df() {
    return __storage;
  }
  function Fr() {
    let e = Df();
    if (e)
      try {
        let t = e.getItem(Af);
        if (t) return { ...js, ...JSON.parse(t) };
      } catch {}
    return Us ? { ...js, ...Us } : { ...js };
  }
  function Qf(e) {
    Us = e;
    let t = Df();
    if (!t) return !1;
    try {
      return (t.setItem(Af, JSON.stringify(e)), !0);
    } catch {
      return !1;
    }
  }
  function Bf(e) {
    let t = Fr(),
      n = {
        score: e.totalScore > t.bestScore,
        accuracy: (e.overallAccuracy || 0) > t.bestAccuracy,
        streak: e.longestStreak > t.longestStreak,
        depth: e.deepestRecall > t.deepestRecall,
        grid: e.largestGridSolved > t.largestGrid,
        level: e.highestLevel > t.highestLevel,
      },
      r = {
        ...t,
        bestScore: Math.max(t.bestScore, e.totalScore),
        bestAccuracy: Math.max(t.bestAccuracy, e.overallAccuracy || 0),
        longestStreak: Math.max(t.longestStreak, e.longestStreak),
        deepestRecall: Math.max(t.deepestRecall, e.deepestRecall),
        largestGrid: Math.max(t.largestGrid, e.largestGridSolved),
        highestLevel: Math.max(t.highestLevel, e.highestLevel),
        mostCollected: Math.max(t.mostCollected, e.objectsCollected),
        gamesPlayed: t.gamesPlayed + 1,
        sessions: [
          {
            at: e.sessionId,
            score: e.totalScore,
            accuracy: e.overallAccuracy,
            streak: e.longestStreak,
            level: e.highestLevel,
            rounds: e.rounds,
          },
          ...t.sessions,
        ].slice(0, 12),
      };
    return (
      Qf(r),
      {
        profile: r,
        previous: t,
        records: n,
        isPersonalBest: n.score && t.gamesPlayed > 0,
      }
    );
  }
  function Wf(e) {
    let t = Fr();
    Qf({ ...t, settings: e });
  }
  var I = {
      INTRO: "INTRO",
      TUTORIAL: "TUTORIAL",
      PRACTICE: "PRACTICE",
      COLLECTION_REVEAL: "COLLECTION_REVEAL",
      OBJECT_ENTER: "OBJECT_ENTER",
      AWAITING_RESPONSE: "AWAITING_RESPONSE",
      FEEDBACK: "FEEDBACK",
      OBJECT_EXIT: "OBJECT_EXIT",
      ROUND_TRANSITION: "ROUND_TRANSITION",
      PAUSED: "PAUSED",
      RESULTS: "RESULTS",
    },
    Ht = {
      enterMs: 360,
      feedbackCorrectMs: 620,
      feedbackWrongMs: 1050,
      exitMs: 200,
      transitionMs: 1250,
      revealMs: 2600,
    },
    sn = { maxRounds: 40, minRounds: 24, targetMs: 168e3, practiceRounds: 3 },
    jf = (e, t) => ({
      objectId: e,
      displayName: le[e].displayName,
      category: le[e].category,
      visualSimilarityGroup: le[e].visualSimilarityGroup,
      isNew: t,
      lag: null,
    }),
    Uf = ["lipstick_pink", "handbag_pink"],
    Ut = [
      {
        prompt: "Which one have you not seen yet?",
        newId: "bow_pink",
        tiles: ["lipstick_pink", "bow_pink", "handbag_pink"],
        done: "Yes \u2014 the bow is new.",
      },
      {
        prompt: "And now?",
        newId: "diamond",
        tiles: ["handbag_pink", "diamond", "lipstick_pink", "bow_pink"],
        done: "Perfect. Everything you see goes in the bag.",
      },
    ],
    jt = () => (typeof performance < "u" ? performance.now() : Date.now()),
    Hf = [],
    fi = class {
      constructor(t = {}) {
        ((this.options = { hearts: !0, adaptive: !0, seed: null, ...t }),
          (this.listeners = new Set()),
          this.resetToIntro());
      }
      subscribe(t) {
        return (this.listeners.add(t), () => this.listeners.delete(t));
      }
      emit() {
        ((this.version += 1), this.listeners.forEach((t) => t()));
      }
      snapshot() {
        return {
          version: this.version,
          phase: this.phase,
          mode: this.mode,
          round: this.round,
          reveal: this.reveal,
          feedback: this.feedback,
          lastAward: this.lastAward,
          score: this.scoring ? this.scoring.total : 0,
          streak: this.scoring ? this.scoring.streak : 0,
          bestStreak: this.scoring ? this.scoring.bestStreak : 0,
          milestone: this.milestone,
          hearts: this.hearts,
          roundNo: this.roundNo,
          plannedRounds: sn.maxRounds,
          level: this.difficulty ? this.difficulty.level : 1,
          levelName: this.difficulty ? this.difficulty.config().name : "",
          collectionSize: this.activeGenerator()
            ? this.activeGenerator().seen.size
            : 0,
          tutorialStep: this.tutorialStep,
          tutorialFeedback: this.tutorialFeedback,
          tutorialTiles: this.tutorialTiles,
          transition: this.transition,
          results: this.results,
          seed: this.seed,
        };
      }
      activeGenerator() {
        return this.generator;
      }
      resetToIntro() {
        ((this.version = 0),
          (this.phase = I.INTRO),
          (this.mode = "idle"),
          (this.round = null),
          (this.reveal = null),
          (this.feedback = null),
          (this.lastAward = null),
          (this.milestone = 0),
          (this.hearts = 3),
          (this.roundNo = 0),
          (this.tutorialStep = -1),
          (this.tutorialFeedback = null),
          (this.tutorialTiles = null),
          (this.transition = null),
          (this.results = null),
          (this.scoring = null),
          (this.difficulty = null),
          (this.generator = null),
          (this.recorder = null),
          (this.tutorialSeen = []),
          (this.seed = null),
          (this.pausedRound = !1),
          (this.resumePhase = null),
          (this.shownLevel = 1),
          (this.startedAt = null));
      }
      goIntro() {
        (this.resetToIntro(), this.emit());
      }
      startTutorial() {
        ((this.phase = I.TUTORIAL),
          (this.mode = "tutorial"),
          (this.tutorialStep = -1),
          (this.tutorialFeedback = null),
          (this.tutorialTiles = Uf.map((t) => jf(t, !0))),
          (this.tutorialSeen = [...Uf]),
          Ut.forEach((t) =>
            t.tiles.forEach((n) => {
              this.tutorialSeen.includes(n) || this.tutorialSeen.push(n);
            }),
          ),
          this.emit());
      }
      tutorialBeginStep(t) {
        this.tutorialStep = t;
        let n = Ut[t];
        ((this.tutorialTiles = n
          ? n.tiles.map((r) => jf(r, r === n.newId))
          : null),
          (this.tutorialFeedback = null),
          this.emit());
      }
      tutorialTap(t) {
        let n = Ut[this.tutorialStep];
        if (!n || this.tutorialFeedback) return null;
        let r = t === n.newId;
        return (
          (this.tutorialFeedback = {
            correct: r,
            tappedObjectId: t,
            newObjectId: n.newId,
          }),
          this.emit(),
          { correct: r, last: this.tutorialStep === Ut.length - 1 }
        );
      }
      beginSession({ practice: t = !0 } = {}) {
        let n = this.options.seed ?? Math.floor(Math.random() * 2147483648);
        ((this.seed = n),
          (this.difficulty = new oi({ adaptive: this.options.adaptive })),
          (this.generator = new ai({
            rng: ii(n),
            difficulty: this.difficulty,
            preCollected: this.tutorialSeen,
            recentlyUsed: Hf,
          })),
          (this.scoring = new ui()),
          (this.recorder = new ci({ seed: n, startedAt: Date.now() })),
          (this.hearts = 3),
          (this.roundNo = 0),
          (this.shownLevel = 1),
          (this.results = null),
          (this.round = null),
          (this.feedback = null),
          t
            ? ((this.practiceLeft = sn.practiceRounds),
              (this.mode = "practice"),
              (this.phase = I.PRACTICE),
              (this.transition = {
                kind: "practice",
                title: "Quick warm-up",
                sub: "Three rounds. Nothing counts yet.",
              }))
            : ((this.mode = "main"),
              (this.phase = I.ROUND_TRANSITION),
              (this.transition = {
                kind: "start",
                title: "Here we go",
                sub: "Tap whatever you have not seen before.",
              })),
          this.emit());
      }
      startMainRound() {
        ((this.mode = "main"),
          (this.startedAt = jt()),
          (this.roundNo = 0),
          this.beginRound());
      }
      revealCollection() {
        let t = this.activeGenerator();
        ((this.reveal = t.seedCollection()),
          this.mode === "main" && (this.startedAt = jt()),
          (this.phase = I.COLLECTION_REVEAL),
          this.emit());
      }
      endReveal() {
        this.phase === I.COLLECTION_REVEAL &&
          ((this.reveal = null), this.beginRound());
      }
      beginRound() {
        let n = this.activeGenerator().nextRound();
        if (!n) {
          this.finish();
          return;
        }
        ((this.round = n),
          (this.feedback = null),
          (this.lastAward = null),
          (this.milestone = 0),
          (this.pausedRound = !1),
          (this.roundNo += 1),
          (this.phase = I.OBJECT_ENTER),
          this.emit());
      }
      arm() {
        this.phase === I.OBJECT_ENTER &&
          ((this.phase = I.AWAITING_RESPONSE),
          (this.armedAt = jt()),
          this.emit());
      }
      tap(t) {
        return this.phase !== I.AWAITING_RESPONSE ||
          !this.round.tiles.some((n) => n.objectId === t)
          ? null
          : this.resolve(t, Math.round(jt() - this.armedAt), !1);
      }
      timeout() {
        return this.phase !== I.AWAITING_RESPONSE
          ? null
          : this.resolve(null, Math.round(jt() - this.armedAt), !0);
      }
      resolve(t, n, r) {
        let l = this.round,
          i = !r && t === l.newObjectId,
          o = { points: 0, streak: 0, milestone: 0 };
        return (
          this.mode === "main" &&
            ((o = this.scoring.award(l, i)),
            this.difficulty.onRound({
              correct: i,
              rt: n,
              gridSize: l.gridSize,
              maxDistractorLag: l.maxDistractorLag,
              twinPresent: l.twinPresent,
            }),
            this.recorder.record({
              round: l,
              tappedObjectId: t,
              correct: i,
              rt: n,
              award: o,
              difficultyValue: Number(this.difficulty.value.toFixed(2)),
              paused: this.pausedRound,
              timedOut: r,
              timestamp: Date.now(),
            }),
            !i &&
              !r &&
              this.options.hearts &&
              (this.hearts = Math.max(0, this.hearts - 1))),
          (this.lastAward = o),
          (this.milestone = o.milestone || 0),
          (this.feedback = {
            correct: i,
            tappedObjectId: t,
            newObjectId: l.newObjectId,
            isTimeout: r,
            message: r
              ? "Time\u2019s up!"
              : i
                ? "New find!"
                : "Already in your bag!",
            points: o.points,
          }),
          (this.phase = I.FEEDBACK),
          this.emit(),
          this.feedback
        );
      }
      endFeedback() {
        this.phase === I.FEEDBACK &&
          ((this.phase = I.OBJECT_EXIT), this.emit());
      }
      endExit() {
        if (this.phase !== I.OBJECT_EXIT) return;
        if (this.mode === "practice") {
          if (((this.practiceLeft -= 1), this.practiceLeft <= 0)) {
            ((this.transition = {
              kind: "toMain",
              title: "Ready",
              sub: "Now it counts.",
            }),
              (this.phase = I.ROUND_TRANSITION),
              this.emit());
            return;
          }
          this.beginRound();
          return;
        }
        let t = jt() - this.startedAt;
        if (
          this.roundNo >= sn.maxRounds ||
          (t >= sn.targetMs && this.roundNo >= sn.minRounds)
        ) {
          this.finish();
          return;
        }
        let n = this.difficulty.level;
        if (n > this.shownLevel) {
          ((this.shownLevel = n),
            (this.transition = {
              kind: "levelUp",
              title: `Level ${n} \xB7 ${this.difficulty.config().name}`,
              sub: `${this.difficulty.config().gridSize} to scan now.`,
            }),
            (this.phase = I.ROUND_TRANSITION),
            this.emit());
          return;
        }
        this.beginRound();
      }
      endTransition() {
        if (this.phase !== I.ROUND_TRANSITION && this.phase !== I.PRACTICE)
          return;
        let t = this.transition?.kind;
        if (((this.transition = null), t === "toMain")) {
          this.startMainRound();
          return;
        }
        if (t === "levelUp") {
          this.beginRound();
          return;
        }
        this.revealCollection();
      }
      pause() {
        [I.RESULTS, I.INTRO, I.PAUSED, I.TUTORIAL].includes(this.phase) ||
          ((this.resumePhase = this.phase),
          (this.pausedRound = !0),
          (this.phase = I.PAUSED),
          this.emit());
      }
      resume() {
        this.phase === I.PAUSED &&
          ([I.OBJECT_ENTER, I.AWAITING_RESPONSE].includes(this.resumePhase)
            ? (this.phase = I.OBJECT_ENTER)
            : (this.phase = this.resumePhase || I.OBJECT_ENTER),
          (this.resumePhase = null),
          this.emit());
      }
      quitToResults() {
        if (
          this.mode !== "main" ||
          !this.recorder ||
          this.recorder.rows.length === 0
        ) {
          this.goIntro();
          return;
        }
        this.finish();
      }
      finish() {
        Hf = this.generator.seen.ids();
        let t = this.recorder.metrics({
            totalScore: this.scoring.total,
            bestStreak: this.scoring.bestStreak,
            difficultyStats: this.difficulty.stats(),
            collectionSize: this.generator.seen.size,
            durationMs: Math.round(jt() - (this.startedAt ?? jt())),
          }),
          n = Bf(t);
        ((this.results = { metrics: t, ...n, rounds: this.recorder.rows }),
          (this.phase = I.RESULTS),
          (this.mode = "idle"),
          this.emit());
      }
    };

export {
  fi as Engine,
  I as PHASE,
  Ht as TIMING,
  sn as SESSION,
  Rf as LEVELS,
  on as CATALOG,
  le as OBJECTS,
  Fr as loadProfile,
};
