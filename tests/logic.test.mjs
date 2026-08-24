import test from 'node:test';
import assert from 'node:assert/strict';

import { buildPlacesUrl, normalizePlaces, notabilityScore, placesCacheKey, redactUrl } from '../src/frontend/api/geoapify.js';
import { PLACES_LIMIT, SEARCH_RADIUS_M, categoryLabel, isInScope, resolveCategoryPreset } from '../src/frontend/data/categories.js';
import { findCity, nearestCity, slugify, CITIES } from '../src/frontend/data/cities.js';
import { readSearchData } from '../src/frontend/lib/searchData.js';
import * as cache from '../src/frontend/lib/cache.js';
import * as budget from '../src/frontend/lib/budget.js';

test('places URL matches the documented endpoint contract', () => {
  const url = buildPlacesUrl({ lat: 40.7128, lon: -74.006, apiKey: 'KEY' });
  const parsed = new URL(url);
  assert.equal(parsed.origin + parsed.pathname, 'https://api.geoapify.com/v2/places');
  assert.equal(parsed.searchParams.get('categories'), 'tourism.sights');
  // longitude, latitude order - Geoapify puts longitude first
  assert.equal(parsed.searchParams.get('filter'), `circle:-74.006,40.7128,${SEARCH_RADIUS_M}`);
  assert.equal(parsed.searchParams.get('limit'), String(PLACES_LIMIT));
  assert.equal(parsed.searchParams.get('apiKey'), 'KEY');
  assert.equal(parsed.searchParams.get('bias'), 'proximity:-74.006,40.7128');
});

test('limit is always 20 and radius 5000 by default', () => {
  assert.equal(PLACES_LIMIT, 20);
  assert.equal(SEARCH_RADIUS_M, 5000);
});

test('the API key never leaks into anything displayable', () => {
  const url = buildPlacesUrl({ lat: 1, lon: 2, apiKey: 'super-secret' });
  assert.ok(!redactUrl(url).includes('super-secret'));
  assert.match(redactUrl(url), /apiKey=\*\*\*/);
});

test('cache keys collapse near-identical coordinates but split on category', () => {
  const a = placesCacheKey({ lat: 40.71279, lon: -74.00601, categories: ['tourism.sights'], radius: 5000, limit: 20 });
  const b = placesCacheKey({ lat: 40.7128, lon: -74.006, categories: ['tourism.sights'], radius: 5000, limit: 20 });
  const c = placesCacheKey({ lat: 40.7128, lon: -74.006, categories: ['entertainment.museum'], radius: 5000, limit: 20 });
  assert.equal(a, b);
  assert.notEqual(a, c);
});

test('response normalisation keeps sights and drops out-of-scope places', () => {
  const payload = {
    features: [
      {
        type: 'Feature',
        properties: {
          name: 'Statue of Liberty',
          categories: ['tourism.sights.memorial.monument'],
          city: 'New York',
          formatted: 'Statue of Liberty, New York, United States',
          description: 'Colossal neoclassical sculpture.',
          place_id: 'p1',
          lon: -74.0445,
          lat: 40.6892
        },
        geometry: { type: 'Point', coordinates: [-74.0445, 40.6892] }
      },
      { type: 'Feature', properties: { name: 'Joe Pizza', categories: ['catering.restaurant'], place_id: 'p2', lon: -74, lat: 40.7 } },
      { type: 'Feature', properties: { name: 'Grand Hotel', categories: ['accommodation.hotel', 'tourism.sights.castle'], place_id: 'p3', lon: -74, lat: 40.7 } },
      { type: 'Feature', properties: { categories: ['tourism.sights'], place_id: 'p4', lon: -74, lat: 40.7 } },
      {
        type: 'Feature',
        properties: { name: 'Statue of Liberty', categories: ['tourism.sights'], place_id: 'p5', lon: -74.04452, lat: 40.68921 }
      },
      {
        type: 'Feature',
        properties: { name: 'Coordinates from geometry only', categories: ['entertainment.museum'], place_id: 'p6' },
        geometry: { type: 'Point', coordinates: [2.3376, 48.8606] }
      }
    ]
  };
  const places = normalizePlaces(payload);
  const names = places.map((p) => p.name);
  assert.deepEqual(names.sort(), ['Coordinates from geometry only', 'Statue of Liberty']);
  const liberty = places.find((p) => p.name === 'Statue of Liberty');
  assert.equal(liberty.categoryLabel, 'Monument');
  assert.equal(liberty.description, 'Colossal neoclassical sculpture.');
  const museum = places.find((p) => p.id === 'p6');
  assert.equal(museum.lat, 48.8606);
  assert.equal(museum.lon, 2.3376);
  assert.equal(museum.description, '');
});

test('ranking floats richer records above bare plaques', () => {
  const museum = { description: 'A museum.', wikidata: 'Q1', website: '', categories: ['entertainment.museum'] };
  const plaque = { description: '', wikidata: '', website: '', categories: ['tourism.sights.memorial.plaque'] };
  assert.ok(notabilityScore(museum) > notabilityScore(plaque));
});

test('restaurants and hotels are out of scope, sights are in', () => {
  assert.equal(isInScope(['catering.restaurant']), false);
  assert.equal(isInScope(['accommodation.hotel']), false);
  assert.equal(isInScope(['accommodation.hotel', 'tourism.sights.castle']), false);
  assert.equal(isInScope(['tourism.sights']), true);
  assert.equal(isInScope(['entertainment.museum']), true);
  assert.equal(isInScope(['leisure.park.garden']), true);
});

test('category is read out of the natural-language query', () => {
  assert.equal(resolveCategoryPreset('Tourist attractions in NYC').id, 'sights');
  assert.deepEqual(resolveCategoryPreset('Tourist attractions in NYC').categories, ['tourism.sights']);
  assert.equal(resolveCategoryPreset('museums in Paris').id, 'museums');
  assert.equal(resolveCategoryPreset('temples in Kyoto').id, 'religious');
  assert.equal(resolveCategoryPreset('landmarks in Rome').id, 'monuments');
  assert.equal(resolveCategoryPreset('historic sites in Athens').id, 'historic');
  assert.equal(resolveCategoryPreset('things to do with kids in London').id, 'family');
  assert.equal(resolveCategoryPreset('', undefined).id, 'sights');
});

test('queryObject filters also select the category', () => {
  const preset = resolveCategoryPreset('things to do in Rome', { type: 'list', filters: { category: 'museum' }, features: ['name'] });
  assert.equal(preset.id, 'museums');
});

test('category labels prefer the most specific match', () => {
  assert.equal(categoryLabel(['tourism.sights', 'tourism.sights.castle']), 'Castle');
  assert.equal(categoryLabel(['heritage.unesco']), 'UNESCO site');
  assert.equal(categoryLabel([]), 'Point of interest');
});

test('searchData supplies the city coordinates - no geocoding needed', () => {
  const payload = {
    component: '@hyperdart/tourismexplorer',
    query: 'Tourist attractions in NYC',
    quickView: 3,
    keyword: [{ word: 'tourist attractions' }],
    entities: [
      {
        word: 'NYC',
        collectionName: 'CITIES',
        collectionType: 'HD_LOCATION',
        entityType: 'LOCATION',
        entityInfo: { geo: { city: 'New York City', lat: 40.71427, long: -74.00597, country: 'United States', state: 'New York' } }
      }
    ],
    userLocation: { position: { coords: { latitude: 26.4631, longitude: 80.3479 }, city: 'Kanpur', country: 'India' } }
  };
  const read = readSearchData(payload);
  assert.equal(read.city.name, 'New York City');
  assert.equal(read.city.slug, 'new-york-city');
  assert.equal(read.city.lat, 40.71427);
  assert.equal(read.city.lon, -74.00597);
  assert.equal(read.city.source, 'searchData');
  assert.equal(read.quickView, 3);
  assert.equal(read.preset.id, 'sights');
  assert.equal(read.userLocation.name, 'Kanpur');
  // the array form the sandbox passes resolves identically
  assert.equal(readSearchData([payload]).city.slug, 'new-york-city');
});

test('a curated city named in the query text resolves even with no entity at all', () => {
  // Exactly the "NLU produced nothing for this city" case: no entities array
  // entry to read geo/word from, but the query plainly says "Delhi".
  const read = readSearchData({ query: 'things to do in Delhi', entities: [] });
  assert.equal(read.city.slug, 'delhi');
  assert.equal(read.city.source, 'curated');
  assert.equal(read.city.lat, 28.6139);
  // "near me" must not misfire and match some city literally named "me".
  assert.equal(readSearchData({ query: 'things to do near me', entities: [] }).city, null);
});

test('a query with no city entity falls back to the user location', () => {
  const read = readSearchData({
    query: 'things to do near me',
    entities: [],
    userLocation: { position: { coords: { latitude: 26.4631, longitude: 80.3479 }, city: 'Kanpur', country: 'India' } }
  });
  assert.equal(read.city.source, 'userLocation');
  assert.equal(read.city.lat, 26.4631);
});

test('empty searchData yields no city and no crash', () => {
  assert.equal(readSearchData({}).hasSearchData, false);
  assert.equal(readSearchData(null).city, null);
  assert.equal(readSearchData(undefined).preset.id, 'sights');
});

test('curated cities cover lookup by name, alias and proximity', () => {
  assert.equal(findCity('NYC').slug, 'new-york-city');
  assert.equal(findCity('washington dc').slug, 'washington-dc');
  assert.equal(findCity('nowhere-at-all'), null);
  assert.equal(nearestCity({ lat: 26.4631, lon: 80.3479 }).city.slug, 'agra');
  assert.equal(slugify('São Paulo'), 'sao-paulo');
  for (const city of CITIES) {
    assert.ok(Math.abs(city.lat) <= 90 && Math.abs(city.lon) <= 180, `${city.slug} coordinates`);
    assert.ok(city.region && city.country && city.name, `${city.slug} metadata`);
  }
  assert.equal(new Set(CITIES.map((c) => c.slug)).size, CITIES.length);
});

test('cache stores and reads back a fresh entry', () => {
  cache.clear();
  cache.set('k', [{ name: 'x' }]);
  const hit = cache.get('k');
  assert.equal(hit.fresh, true);
  assert.deepEqual(hit.value, [{ name: 'x' }]);
  assert.equal(cache.get('missing'), null);
});

test('budget stops spending once the daily cap is reached', () => {
  budget.reset();
  const start = budget.stats();
  assert.equal(start.used, 0);
  assert.equal(start.remaining, budget.DAILY_LIMIT);
  assert.equal(budget.canSpend(), true);
  assert.equal(budget.spend(), true);
  assert.equal(budget.stats().used, 1);
  // burst protection: a second call inside MIN_GAP_MS is refused
  assert.equal(budget.spend(), false);
  budget.reset();
});
