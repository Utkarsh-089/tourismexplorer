import { readJSON, writeJSON } from './storage.js';

/**
 * Request budget - the "never run out of API credits" guard.
 *
 * Geoapify's free tier is a daily allowance, and a search component can be
 * mounted hundreds of times a day. Three limits are enforced here:
 *
 *   1. a hard daily cap (default 200 requests, reset at local midnight),
 *   2. a minimum gap between two live requests (burst protection),
 *   3. one in-flight request per cache key (dedupe, in requestPlaces).
 *
 * When the cap is reached the component serves stale cache if any exists, and
 * otherwise says plainly in the UI that no live data is available today.
 */

const KEY = 'hd.tourismexplorer.budget.v1';

const envLimit = Number(import.meta.env?.VITE_GEOAPIFY_DAILY_BUDGET);
export const DAILY_LIMIT = Number.isFinite(envLimit) && envLimit > 0 ? Math.floor(envLimit) : 200;
export const MIN_GAP_MS = 350;

let lastCallAt = 0;

function today() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function load() {
  const state = readJSON(KEY, null);
  if (!state || state.day !== today()) return { day: today(), used: 0 };
  return { day: state.day, used: Number(state.used) || 0 };
}

export function stats() {
  const state = load();
  return {
    used: state.used,
    limit: DAILY_LIMIT,
    remaining: Math.max(0, DAILY_LIMIT - state.used),
    day: state.day
  };
}

export function canSpend() {
  return stats().remaining > 0;
}

/** Returns false when the request must not go out (cap reached or too soon). */
export function spend() {
  const state = load();
  if (state.used >= DAILY_LIMIT) return false;
  const now = Date.now();
  if (now - lastCallAt < MIN_GAP_MS) return false;
  lastCallAt = now;
  writeJSON(KEY, { day: state.day, used: state.used + 1 });
  return true;
}

export function reset() {
  writeJSON(KEY, { day: today(), used: 0 });
}
