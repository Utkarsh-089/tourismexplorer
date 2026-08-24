import { readJSON, writeJSON } from './storage.js';

/**
 * Stale-while-revalidate cache for Geoapify responses.
 *
 * Why this exists: every cache hit is an API request that never happens. A
 * revisited city, a back-navigation, a theme switch, a re-render and a sandbox
 * hot reload all cost zero requests. Entries stay readable past their TTL so a
 * spent quota or a network error can still render real data.
 */

const KEY = 'hd.tourismexplorer.cache.v1';
export const FRESH_MS = 24 * 60 * 60 * 1000; // a POI list barely changes in a day
export const STALE_MS = 30 * 24 * 60 * 60 * 1000; // usable-but-old ceiling
const MAX_ENTRIES = 60;

function load() {
  const store = readJSON(KEY, {});
  return store && typeof store === 'object' ? store : {};
}

function save(store) {
  const entries = Object.entries(store);
  if (entries.length > MAX_ENTRIES) {
    entries.sort((a, b) => (b[1]?.at || 0) - (a[1]?.at || 0));
    store = Object.fromEntries(entries.slice(0, MAX_ENTRIES));
  }
  writeJSON(KEY, store);
}

/** @returns {{value:any, age:number, fresh:boolean}|null} */
export function get(key) {
  const entry = load()[key];
  if (!entry || typeof entry.at !== 'number') return null;
  const age = Date.now() - entry.at;
  if (age > STALE_MS) return null;
  return { value: entry.value, age, fresh: age <= FRESH_MS };
}

export function set(key, value) {
  const store = load();
  store[key] = { at: Date.now(), value };
  save(store);
}

export function stats() {
  const store = load();
  const keys = Object.keys(store);
  let fresh = 0;
  for (const k of keys) {
    const age = Date.now() - (store[k]?.at || 0);
    if (age <= FRESH_MS) fresh += 1;
  }
  return { entries: keys.length, fresh };
}

export function clear() {
  writeJSON(KEY, {});
}
