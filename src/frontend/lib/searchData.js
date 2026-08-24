import { findCity, slugify } from '../data/cities.js';
import { resolveCategoryPreset } from '../data/categories.js';

/**
 * searchData reader.
 *
 * The wrapper hands the component a single searchData object (the sandbox may
 * hand over the raw array from searchData.json), so both shapes are accepted.
 *
 * The important part for this component: a resolved HD_LOCATION entity already
 * carries entityInfo.geo.lat / .long. That is where the coordinates come from -
 * which is why the "resolve the city to latitude and longitude" step in the
 * challenge costs no API call at all.
 */

export function normalizeSearchData(raw) {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (!value || typeof value !== 'object') return null;
  if (!Object.keys(value).length) return null;
  return value;
}

function geoFromEntity(entity) {
  const geo = entity?.entityInfo?.geo;
  if (!geo) return null;
  const lat = Number(geo.lat);
  const lon = Number(geo.long ?? geo.lon ?? geo.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
  return {
    name: geo.city || entity.word || '',
    country: geo.country || '',
    state: geo.state || '',
    timezone: geo.tz || '',
    lat,
    lon
  };
}

const LOCATION_TYPES = ['HD_LOCATION', 'HD_USER_LOCATION'];

/**
 * Mirrors hyperdart.config.js's fallBackRegex (capture whatever follows
 * "in"/"near"), then checks that capture - and the whole query, in case the
 * city name is not at the end - against the curated list. Only fires when
 * entity resolution found nothing usable.
 */
function cityFromQueryText(searchData) {
  const text = extractQueryText(searchData);
  if (!text) return null;
  const match = text.match(/\b(?:in|near)\s+([a-z][a-z .'-]*)$/i);
  const curated = (match && findCity(match[1])) || findCity(text);
  if (!curated) return null;
  return {
    name: curated.name,
    country: curated.country,
    lat: curated.lat,
    lon: curated.lon,
    slug: curated.slug,
    source: 'curated',
    curated
  };
}

/** The location entity the query resolved to, if any. */
export function extractLocationEntity(searchData) {
  const entities = Array.isArray(searchData?.entities) ? searchData.entities : [];
  const located = entities.filter(
    (e) =>
      LOCATION_TYPES.includes(String(e?.collectionType || '')) ||
      String(e?.entityType || '').toUpperCase() === 'LOCATION'
  );
  const withGeo = located.find((e) => geoFromEntity(e));
  return withGeo || located[0] || null;
}

/**
 * Resolve the destination for this render.
 *
 * Priority: coordinates from the resolved entity > curated city match by name >
 * the user's own location (for "things to do near me") > nothing.
 *
 * @returns {{name:string,country:string,state?:string,lat:number,lon:number,slug:string,
 *            source:'searchData'|'curated'|'userLocation',curated?:object}|null}
 */
export function extractCity(searchData) {
  const entity = extractLocationEntity(searchData);
  const geo = geoFromEntity(entity);
  if (geo) {
    const curated = findCity(geo.name) || findCity(entity?.word);
    return {
      name: geo.name || curated?.name || '',
      country: geo.country || curated?.country || '',
      state: geo.state,
      timezone: geo.timezone,
      lat: geo.lat,
      lon: geo.lon,
      slug: curated?.slug || slugify(geo.name || entity?.word),
      source: 'searchData',
      curated: curated || null
    };
  }

  if (entity?.word) {
    const curated = findCity(entity.word);
    if (curated) {
      return {
        name: curated.name,
        country: curated.country,
        lat: curated.lat,
        lon: curated.lon,
        slug: curated.slug,
        source: 'curated',
        curated
      };
    }
  }

  // Last resort: the platform resolved no HD_LOCATION entity at all (NLU miss,
  // ambiguous name, etc.), but the query plainly names a city we already know -
  // e.g. "things to do in Delhi" with an empty entities array should still work.
  const fromText = cityFromQueryText(searchData);
  if (fromText) return fromText;

  const coords = searchData?.userLocation?.position?.coords;
  const position = searchData?.userLocation?.position;
  const lat = Number(coords?.latitude);
  const lon = Number(coords?.longitude);
  if (Number.isFinite(lat) && Number.isFinite(lon)) {
    const name = position?.city || 'Your location';
    return {
      name,
      country: position?.country || '',
      state: position?.place || '',
      lat,
      lon,
      slug: slugify(name),
      source: 'userLocation',
      curated: findCity(name)
    };
  }

  return null;
}

/** The user's own location, kept separate from the queried city. */
export function extractUserLocation(searchData) {
  const position = searchData?.userLocation?.position;
  const lat = Number(position?.coords?.latitude);
  const lon = Number(position?.coords?.longitude);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
  return {
    name: position.city || 'Your location',
    country: position.country || '',
    lat,
    lon,
    slug: slugify(position.city || 'your-location')
  };
}

export function extractQueryText(searchData) {
  return String(searchData?.query || searchData?.queryTerm || searchData?._processedQuery || '').trim();
}

/** Geoapify category set implied by this query. */
export function extractCategoryPreset(searchData) {
  return resolveCategoryPreset(extractQueryText(searchData), searchData?.queryObject);
}

/** quickView 2 is the small-card layout; 3 gets full height. */
export function extractQuickView(searchData) {
  const value = Number(searchData?.quickView);
  return value === 2 ? 2 : 3;
}

export function extractIntent(searchData) {
  const intent = searchData?.intent;
  return typeof intent === 'string' && intent ? intent : null;
}

/** Everything the UI needs from searchData, in one object. */
export function readSearchData(raw) {
  const searchData = normalizeSearchData(raw);
  return {
    searchData,
    hasSearchData: Boolean(searchData),
    query: extractQueryText(searchData),
    city: extractCity(searchData),
    userLocation: extractUserLocation(searchData),
    preset: extractCategoryPreset(searchData),
    quickView: extractQuickView(searchData),
    intent: extractIntent(searchData),
    keywords: Array.isArray(searchData?.keyword)
      ? searchData.keyword.map((k) => k?.word).filter(Boolean)
      : []
  };
}
