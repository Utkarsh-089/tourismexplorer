/**
 * Storage helpers that never throw.
 *
 * A hyperDart component runs inside a cross-origin iframe, where localStorage
 * can be missing or blocked outright. Every access is guarded and silently
 * degrades to an in-memory Map, so the component behaves the same either way.
 */

const memory = new Map();

let backend = null;

function resolveBackend() {
  if (backend) return backend;
  try {
    const probe = '__hd_tourism_probe__';
    window.localStorage.setItem(probe, '1');
    window.localStorage.removeItem(probe);
    backend = window.localStorage;
  } catch {
    backend = {
      getItem: (k) => (memory.has(k) ? memory.get(k) : null),
      setItem: (k, v) => memory.set(k, v),
      removeItem: (k) => memory.delete(k)
    };
  }
  return backend;
}

export function readJSON(key, fallback = null) {
  try {
    const raw = resolveBackend().getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed == null ? fallback : parsed;
  } catch {
    return fallback;
  }
}

export function writeJSON(key, value) {
  try {
    resolveBackend().setItem(key, JSON.stringify(value));
    return true;
  } catch {
    // Quota exceeded or storage blocked - drop the write, keep the UI alive.
    return false;
  }
}

export function removeKey(key) {
  try {
    resolveBackend().removeItem(key);
  } catch {
    /* ignore */
  }
}
