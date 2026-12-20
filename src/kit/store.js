// Saving. Everything is kept in memory and written through to the device:
// Capacitor Preferences inside the app (UserDefaults on iOS), localStorage in
// a browser. If neither is available the app still runs, it just forgets.

import { Preferences } from '@capacitor/preferences';

const PREFIX = 'dg.';
const cache = new Map();
const listeners = new Map();
let ready = false;

export async function initStore() {
  if (ready) return;
  try {
    const { keys } = await Preferences.keys();
    await Promise.all(
      keys
        .filter((k) => k.startsWith(PREFIX))
        .map(async (k) => {
          const { value } = await Preferences.get({ key: k });
          if (value == null) return;
          try {
            cache.set(k.slice(PREFIX.length), JSON.parse(value));
          } catch {
            /* a corrupt entry is treated as missing */
          }
        }),
    );
  } catch {
    /* storage unavailable: run from memory */
  }
  ready = true;
}

function clone(value) {
  return value == null ? value : JSON.parse(JSON.stringify(value));
}

export function get(key, fallback = null) {
  return cache.has(key) ? clone(cache.get(key)) : clone(fallback);
}

export function set(key, value) {
  cache.set(key, clone(value));
  Preferences.set({ key: PREFIX + key, value: JSON.stringify(value) }).catch(() => {});
  listeners.get(key)?.forEach((fn) => fn(value));
}

export function update(key, fallback, fn) {
  const next = fn(get(key, fallback));
  set(key, next);
  return next;
}

export function remove(key) {
  cache.delete(key);
  Preferences.remove({ key: PREFIX + key }).catch(() => {});
}

export function subscribe(key, fn) {
  if (!listeners.has(key)) listeners.set(key, new Set());
  listeners.get(key).add(fn);
  return () => listeners.get(key).delete(fn);
}

export async function resetAll() {
  const keys = [...cache.keys()];
  cache.clear();
  await Promise.all(keys.map((k) => Preferences.remove({ key: PREFIX + k }).catch(() => {})));
}

/** A store view for one game: keys are kept under "<id>." */
export function scoped(id) {
  const k = (key) => `${id}.${key}`;
  return {
    get: (key, fallback) => get(k(key), fallback),
    set: (key, value) => set(k(key), value),
    update: (key, fallback, fn) => update(k(key), fallback, fn),
    remove: (key) => remove(k(key)),
  };
}

// ── app-wide settings and tallies ───────────────────────────────────

const SETTINGS_DEFAULT = { sound: true, haptics: true };

export const settings = {
  get: () => ({ ...SETTINGS_DEFAULT, ...get('settings', {}) }),
  set(patch) {
    set('settings', { ...settings.get(), ...patch });
  },
  subscribe: (fn) => subscribe('settings', () => fn(settings.get())),
};

const META_DEFAULT = { last: null, plays: {}, sparkles: {}, firstRun: true };

export const meta = {
  get: () => ({ ...META_DEFAULT, ...get('meta', {}) }),
  /** Call when a game is opened. */
  touch(gameId) {
    update('meta', META_DEFAULT, (m) => ({ ...META_DEFAULT, ...m, last: gameId }));
  },
  /** Call when a run ends. Sparkles are the 0 to 3 rating on the results screen. */
  recordRun(gameId, sparkles = 0) {
    update('meta', META_DEFAULT, (m) => {
      const next = { ...META_DEFAULT, ...m };
      next.plays = { ...next.plays, [gameId]: (next.plays[gameId] || 0) + 1 };
      next.sparkles = { ...next.sparkles, [gameId]: (next.sparkles[gameId] || 0) + sparkles };
      return next;
    });
  },
  totalSparkles() {
    return Object.values(meta.get().sparkles).reduce((a, b) => a + b, 0);
  },
  totalPlays() {
    return Object.values(meta.get().plays).reduce((a, b) => a + b, 0);
  },
};
