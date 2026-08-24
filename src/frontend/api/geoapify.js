import {
  DEFAULT_CATEGORIES,
  PLACES_LIMIT,
  SEARCH_RADIUS_M,
  categoryLabel,
  isInScope
} from '../data/categories.js';
import * as cache from '../lib/cache.js';
import * as budget from '../lib/budget.js';

/**
 * Geoapify Places client.
 *
 * Endpoint (from the problem statement):
 *   GET https://api.geoapify.com/v2/places
 *       ?categories=tourism.sights
 *       &filter=circle:{longitude},{latitude},5000
 *       &limit=20
 *       &apiKey=YOUR_API_KEY
 *
 * Request-frugality, in order of effect:
 *   1. coordinates come from searchData / the curated city list, so geocoding is
 *      almost never needed,
 *   2. a fresh cache entry short-circuits before anything is spent,
 *   3. identical concurrent requests share one in-flight promise,
 *   4. the daily budget hard-stops live calls and falls back to stale cache.
 *
 * There is no bundled/demo fallback: with no key, no cache and no budget, the
 * caller gets an explicit error state rather than fabricated data.
 */

export const PLACES_ENDPOINT = 'https://api.geoapify.com/v2/places';
export const GEOCODE_ENDPOINT = 'https://api.geoapify.com/v1/geocode/search';
export const REQUEST_TIMEOUT_MS = 6000;

export const API_KEY = String(import.meta.env?.VITE_GEOAPIFY_API_KEY || '').trim();
export const hasApiKey = Boolean(API_KEY);

const inflight = new Map();

/** Coordinates are rounded so nearby views reuse one cache entry. */
function coordKey(value) {
  return Number(value).toFixed(3);
}

export function placesCacheKey({ lat, lon, categories, radius, limit }) {
  return [
    'places',
    coordKey(lat),
    coordKey(lon),
    [...categories].sort().join('+'),
    radius,
    limit
  ].join('|');
}

export function buildPlacesUrl({
  lat,
  lon,
  categories = DEFAULT_CATEGORIES,
  radius = SEARCH_RADIUS_M,
  limit = PLACES_LIMIT,
  apiKey = API_KEY
}) {
  const params = new URLSearchParams();
  params.set('categories', categories.join(','));
  // Geoapify proximity/filter coordinates are longitude first.
  params.set('filter', `circle:${lon},${lat},${radius}`);
  params.set('limit', String(limit));
  // Optional per the API table: keeps the 20 returned places the ones closest to
  // the city centre instead of an arbitrary slice of the circle.
  params.set('bias', `proximity:${lon},${lat}`);
  params.set('apiKey', apiKey);
  return `${PLACES_ENDPOINT}?${params.toString()}`;
}

/** Same URL with the key masked - safe to show in the UI or log. */
export function redactUrl(url) {
  return String(url).replace(/(apiKey=)[^&]*/i, '$1***');
}

function pickDescription(properties) {
  const raw = properties?.datasource?.raw || {};
  const candidate =
    properties?.description ||
    raw.description ||
    raw['description:en'] ||
    raw.inscription ||
    raw['historic:civilization'] ||
    '';
  const text = String(candidate).trim();
  // An empty description must not render, per the response-format notes.
  return text.length > 1 ? text : '';
}

export function normalizeFeature(feature) {
  const properties = feature?.properties || {};
  const geometry = feature?.geometry || {};
  const coords = Array.isArray(geometry.coordinates) ? geometry.coordinates : [];
  const lon = Number.isFinite(properties.lon) ? properties.lon : Number(coords[0]);
  const lat = Number.isFinite(properties.lat) ? properties.lat : Number(coords[1]);
  const name = String(properties.name || '').trim();
  if (!name || !Number.isFinite(lat) || !Number.isFinite(lon)) return null;
  const categories = Array.isArray(properties.categories) ? properties.categories.map(String) : [];
  if (!isInScope(categories)) return null;
  return {
    id: String(properties.place_id || `${name}:${lat.toFixed(5)},${lon.toFixed(5)}`),
    name,
    categories,
    lat,
    lon,
    address: String(properties.formatted || properties.address_line2 || '').trim(),
    description: pickDescription(properties),
    city: String(properties.city || '').trim(),
    website: String(properties.website || properties?.datasource?.raw?.website || '').trim(),
    wikidata: String(properties?.datasource?.raw?.wikidata || '').trim()
  };
}

/** Same name within ~200 m is the same attraction mapped twice. */
const DUPLICATE_DEGREES = 0.002;

export function normalizePlaces(payload) {
  const features = Array.isArray(payload?.features) ? payload.features : [];
  const seen = new Map();
  const places = [];
  for (const feature of features) {
    const place = normalizeFeature(feature);
    if (!place) continue;
    const nameKey = place.name.toLowerCase();
    const previous = seen.get(nameKey) || [];
    const duplicate = previous.some(
      (p) => Math.abs(p.lat - place.lat) < DUPLICATE_DEGREES && Math.abs(p.lon - place.lon) < DUPLICATE_DEGREES
    );
    if (duplicate) continue;
    previous.push({ lat: place.lat, lon: place.lon });
    seen.set(nameKey, previous);
    places.push(place);
  }
  // The API returns 20 places ordered by proximity; within those, surface the
  // ones a visitor is most likely to want first. Ties keep the API's order.
  return places
    .map((place, index) => ({ place, index, score: notabilityScore(place) }))
    .sort((a, b) => (b.score - a.score) || (a.index - b.index))
    .map(({ place }) => ({ ...place, categoryLabel: categoryLabel(place.categories) }));
}

/** Heuristic ranking signals - richer records first, plaques and street art last. */
const CATEGORY_WEIGHTS = [
  ['heritage.unesco', 6],
  ['entertainment.museum', 4],
  ['entertainment.theme_park', 4],
  ['entertainment.zoo', 3],
  ['tourism.sights.castle', 4],
  ['tourism.sights.fort', 3],
  ['tourism.sights.archaeological_site', 3],
  ['tourism.sights.place_of_worship', 3],
  ['tourism.sights.monastery', 3],
  ['tourism.sights.tower', 3],
  ['tourism.sights.bridge', 2],
  ['tourism.sights.ruines', 2],
  ['heritage', 2],
  ['leisure.park', 2],
  ['tourism.attraction.viewpoint', 2],
  ['tourism.attraction', 1],
  ['tourism.sights.memorial.plaque', -2],
  ['tourism.attraction.artwork', -1]
];

export function notabilityScore(place) {
  let score = 0;
  if (place.description) score += 3;
  if (place.wikidata) score += 3;
  if (place.website) score += 1;
  for (const [prefix, weight] of CATEGORY_WEIGHTS) {
    if (place.categories.some((c) => c === prefix || c.startsWith(prefix + '.'))) score += weight;
  }
  return score;
}

function withTimeout(externalSignal) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(new Error('timeout')), REQUEST_TIMEOUT_MS);
  const onAbort = () => controller.abort(externalSignal?.reason);
  if (externalSignal) {
    if (externalSignal.aborted) onAbort();
    else externalSignal.addEventListener('abort', onAbort, { once: true });
  }
  return {
    signal: controller.signal,
    done: () => {
      clearTimeout(timer);
      externalSignal?.removeEventListener?.('abort', onAbort);
    }
  };
}

/** No live data available and nothing usable cached - an explicit error, not a fake result. */
function noLiveData(reason, message) {
  return { places: [], source: 'error', reason, ageMs: 0, budget: budget.stats(), error: message };
}

/**
 * Fetch attractions for one point.
 *
 * @returns {Promise<{places:Array, source:'network'|'cache'|'stale'|'empty'|'error',
 *                    reason?:string, ageMs:number, budget:object, requestUrl?:string}>}
 */
export async function requestPlaces({
  lat,
  lon,
  categories = DEFAULT_CATEGORIES,
  radius = SEARCH_RADIUS_M,
  limit = PLACES_LIMIT,
  signal,
  force = false
} = {}) {
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
    return { places: [], source: 'empty', reason: 'no-coordinates', ageMs: 0, budget: budget.stats() };
  }

  const key = placesCacheKey({ lat, lon, categories, radius, limit });

  const cached = cache.get(key);
  if (cached && cached.fresh && !force) {
    return { places: cached.value, source: 'cache', ageMs: cached.age, budget: budget.stats() };
  }

  if (!hasApiKey) {
    return cached
      ? { places: cached.value, source: 'stale', reason: 'no-api-key', ageMs: cached.age, budget: budget.stats() }
      : noLiveData('no-api-key', 'No Geoapify API key configured (VITE_GEOAPIFY_API_KEY).');
  }

  if (inflight.has(key)) return inflight.get(key);

  if (!budget.canSpend()) {
    return cached
      ? { places: cached.value, source: 'stale', reason: 'budget-exhausted', ageMs: cached.age, budget: budget.stats() }
      : noLiveData('budget-exhausted', 'Today\'s Geoapify request budget is used up.');
  }

  const url = buildPlacesUrl({ lat, lon, categories, radius, limit });

  const task = (async () => {
    const { signal: timedSignal, done } = withTimeout(signal);
    try {
      // The burst-protection gap between two live calls (e.g. this request
      // landing right next to the background city-verification sweep) is
      // meant to pace requests, not drop them - wait it out and retry rather
      // than failing a perfectly good request over bad timing. Only a
      // genuinely exhausted daily budget gives up.
      let spent = budget.spend();
      for (let attempt = 0; !spent && budget.canSpend() && attempt < 5; attempt += 1) {
        await new Promise((resolve) => setTimeout(resolve, budget.MIN_GAP_MS));
        spent = budget.spend();
      }
      if (!spent) {
        return cached
          ? { places: cached.value, source: 'stale', reason: 'throttled', ageMs: cached.age, budget: budget.stats() }
          : noLiveData('throttled', 'Too many requests in a row - try again in a moment.');
      }
      const response = await fetch(url, { signal: timedSignal, headers: { Accept: 'application/json' } });
      if (!response.ok) throw new Error(`Geoapify responded ${response.status}`);
      const payload = await response.json();
      const places = normalizePlaces(payload);
      cache.set(key, places);
      return {
        places,
        source: places.length ? 'network' : 'empty',
        ageMs: 0,
        budget: budget.stats(),
        requestUrl: redactUrl(url)
      };
    } catch (error) {
      // A caller-driven abort (navigation, unmount) is not a failure - propagate it.
      if (error?.name === 'AbortError' && signal?.aborted) throw error;
      // Our own watchdog fired, or the network never answered.
      const timedOut = error?.name === 'AbortError' || String(error?.message) === 'timeout';
      const reason = timedOut ? 'timed-out' : 'request-failed';
      if (cached) {
        return { places: cached.value, source: 'stale', reason, ageMs: cached.age, budget: budget.stats() };
      }
      return noLiveData(
        reason,
        timedOut
          ? `The Places API did not respond within ${Math.round(REQUEST_TIMEOUT_MS / 1000)}s.`
          : String(error?.message || error)
      );
    } finally {
      done();
      inflight.delete(key);
    }
  })();

  inflight.set(key, task);
  return task;
}

/**
 * Last-resort city geocoding, for a city that is neither in the curated list nor
 * carries coordinates in searchData. Cached permanently: city centres do not move.
 */
export async function geocodeCity(name, { signal } = {}) {
  const cleaned = String(name || '').trim();
  if (!cleaned || !hasApiKey) return null;
  const key = `geocode|${cleaned.toLowerCase()}`;
  const cached = cache.get(key);
  if (cached) return cached.value;
  if (!budget.canSpend() || !budget.spend()) return null;
  const params = new URLSearchParams({ text: cleaned, type: 'city', limit: '1', format: 'json', apiKey: API_KEY });
  const { signal: timedSignal, done } = withTimeout(signal);
  try {
    const response = await fetch(`${GEOCODE_ENDPOINT}?${params.toString()}`, { signal: timedSignal });
    if (!response.ok) throw new Error(`Geoapify geocode responded ${response.status}`);
    const payload = await response.json();
    const hit = payload?.results?.[0];
    if (!hit || !Number.isFinite(hit.lat) || !Number.isFinite(hit.lon)) return null;
    const value = {
      name: hit.city || hit.name || cleaned,
      country: hit.country || '',
      lat: hit.lat,
      lon: hit.lon
    };
    cache.set(key, value);
    return value;
  } catch {
    return null;
  } finally {
    done();
  }
}

export { budget, cache };
