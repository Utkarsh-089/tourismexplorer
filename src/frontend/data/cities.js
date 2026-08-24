/**
 * Curated destination list powering the 3D globe on the home screen.
 *
 * Coordinates are baked in on purpose: picking a city off the globe therefore
 * costs ZERO geocoding requests. The only API call any destination ever makes is
 * the single Geoapify Places call for its attractions - and that one is cached.
 */

export const REGIONS = ['Europe', 'Asia', 'Americas', 'Africa', 'Oceania'];

export const CITIES = [
  { slug: 'paris', name: 'Paris', country: 'France', region: 'Europe', lat: 48.8566, lon: 2.3522, blurb: 'Boulevards, museums and iron lattice.' },
  { slug: 'london', name: 'London', country: 'United Kingdom', region: 'Europe', lat: 51.5074, lon: -0.1278, blurb: 'Royal parks, palaces and river bridges.' },
  { slug: 'rome', name: 'Rome', country: 'Italy', region: 'Europe', lat: 41.9028, lon: 12.4964, blurb: 'Two thousand years of ruins in one walk.' },
  { slug: 'barcelona', name: 'Barcelona', country: 'Spain', region: 'Europe', lat: 41.3874, lon: 2.1686, blurb: 'Modernisme, mosaics and the shoreline.' },
  { slug: 'amsterdam', name: 'Amsterdam', country: 'Netherlands', region: 'Europe', lat: 52.3676, lon: 4.9041, blurb: 'Canal rings and gabled facades.' },
  { slug: 'berlin', name: 'Berlin', country: 'Germany', region: 'Europe', lat: 52.52, lon: 13.405, blurb: 'Memorials, museums and a wall.' },
  { slug: 'prague', name: 'Prague', country: 'Czechia', region: 'Europe', lat: 50.0755, lon: 14.4378, blurb: 'Spires, a castle and a stone bridge.' },
  { slug: 'vienna', name: 'Vienna', country: 'Austria', region: 'Europe', lat: 48.2082, lon: 16.3738, blurb: 'Imperial palaces and concert halls.' },
  { slug: 'athens', name: 'Athens', country: 'Greece', region: 'Europe', lat: 37.9838, lon: 23.7275, blurb: 'The Acropolis above a modern city.' },
  { slug: 'lisbon', name: 'Lisbon', country: 'Portugal', region: 'Europe', lat: 38.7223, lon: -9.1393, blurb: 'Tiled hills and Atlantic light.' },
  { slug: 'istanbul', name: 'Istanbul', country: 'Turkey', region: 'Europe', lat: 41.0082, lon: 28.9784, blurb: 'Two continents, one skyline of domes.' },
  { slug: 'reykjavik', name: 'Reykjavik', country: 'Iceland', region: 'Europe', lat: 64.1466, lon: -21.9426, blurb: 'Gateway to geysers and glaciers.' },
  { slug: 'moscow', name: 'Moscow', country: 'Russia', region: 'Europe', lat: 55.7558, lon: 37.6173, blurb: 'Red Square, onion domes and metro halls.' },

  { slug: 'kyoto', name: 'Kyoto', country: 'Japan', region: 'Asia', lat: 35.0116, lon: 135.7681, blurb: 'A thousand temples and quiet gardens.' },
  { slug: 'tokyo', name: 'Tokyo', country: 'Japan', region: 'Asia', lat: 35.6762, lon: 139.6503, blurb: 'Shrines wedged between towers.' },
  { slug: 'seoul', name: 'Seoul', country: 'South Korea', region: 'Asia', lat: 37.5665, lon: 126.978, blurb: 'Palace gates under glass skylines.' },
  { slug: 'beijing', name: 'Beijing', country: 'China', region: 'Asia', lat: 39.9042, lon: 116.4074, blurb: 'Forbidden City, temples and the Wall.' },
  { slug: 'hong-kong', name: 'Hong Kong', country: 'Hong Kong', region: 'Asia', lat: 22.3193, lon: 114.1694, blurb: 'Peak views over a harbour city.' },
  { slug: 'singapore', name: 'Singapore', country: 'Singapore', region: 'Asia', lat: 1.3521, lon: 103.8198, blurb: 'Gardens, temples and waterfront art.' },
  { slug: 'bangkok', name: 'Bangkok', country: 'Thailand', region: 'Asia', lat: 13.7563, lon: 100.5018, blurb: 'Gilded temples along the Chao Phraya.' },
  { slug: 'delhi', name: 'Delhi', country: 'India', region: 'Asia', lat: 28.6139, lon: 77.209, blurb: 'Mughal tombs, forts and minarets.' },
  { slug: 'jaipur', name: 'Jaipur', country: 'India', region: 'Asia', lat: 26.9124, lon: 75.7873, blurb: 'Pink palaces and hilltop forts.' },
  { slug: 'agra', name: 'Agra', country: 'India', region: 'Asia', lat: 27.1767, lon: 78.0081, blurb: 'Marble domes on the Yamuna.' },
  { slug: 'mumbai', name: 'Mumbai', country: 'India', region: 'Asia', lat: 19.076, lon: 72.8777, blurb: 'Gothic arcades and sea-facing promenades.' },
  { slug: 'dubai', name: 'Dubai', country: 'United Arab Emirates', region: 'Asia', lat: 25.2048, lon: 55.2708, blurb: 'Observation decks and old creek souks.' },
  { slug: 'jerusalem', name: 'Jerusalem', country: 'Israel', region: 'Asia', lat: 31.7683, lon: 35.2137, blurb: 'Layered holy sites inside stone walls.' },

  { slug: 'new-york-city', name: 'New York City', country: 'United States', region: 'Americas', lat: 40.7128, lon: -74.006, blurb: 'Skyline landmarks and island parks.', aliases: ['nyc', 'new york'] },
  { slug: 'washington-dc', name: 'Washington, D.C.', country: 'United States', region: 'Americas', lat: 38.9072, lon: -77.0369, blurb: 'Monuments strung along the Mall.', aliases: ['washington', 'washington dc', 'district of columbia'] },
  { slug: 'chicago', name: 'Chicago', country: 'United States', region: 'Americas', lat: 41.8781, lon: -87.6298, blurb: 'Architecture cruises and lakefront art.' },
  { slug: 'san-francisco', name: 'San Francisco', country: 'United States', region: 'Americas', lat: 37.7749, lon: -122.4194, blurb: 'Bridges, cable cars and fog.' },
  { slug: 'mexico-city', name: 'Mexico City', country: 'Mexico', region: 'Americas', lat: 19.4326, lon: -99.1332, blurb: 'Aztec ruins beside colonial squares.' },
  { slug: 'havana', name: 'Havana', country: 'Cuba', region: 'Americas', lat: 23.1136, lon: -82.3666, blurb: 'Seafront malecon and old plazas.' },
  { slug: 'rio-de-janeiro', name: 'Rio de Janeiro', country: 'Brazil', region: 'Americas', lat: -22.9068, lon: -43.1729, blurb: 'Peaks, beaches and a hilltop statue.' },
  { slug: 'buenos-aires', name: 'Buenos Aires', country: 'Argentina', region: 'Americas', lat: -34.6037, lon: -58.3816, blurb: 'Grand avenues and painted barrios.' },
  { slug: 'cusco', name: 'Cusco', country: 'Peru', region: 'Americas', lat: -13.5319, lon: -71.9675, blurb: 'Inca walls at 3,400 metres.' },
  { slug: 'toronto', name: 'Toronto', country: 'Canada', region: 'Americas', lat: 43.6532, lon: -79.3832, blurb: 'Tower views over the lake.' },
  { slug: 'vancouver', name: 'Vancouver', country: 'Canada', region: 'Americas', lat: 49.2827, lon: -123.1207, blurb: 'Seawall parks under coastal mountains.' },

  { slug: 'cairo', name: 'Cairo', country: 'Egypt', region: 'Africa', lat: 30.0444, lon: 31.2357, blurb: 'Pyramids on the desert edge.' },
  { slug: 'marrakech', name: 'Marrakech', country: 'Morocco', region: 'Africa', lat: 31.6295, lon: -7.9811, blurb: 'Medina gates, riads and gardens.' },
  { slug: 'cape-town', name: 'Cape Town', country: 'South Africa', region: 'Africa', lat: -33.9249, lon: 18.4241, blurb: 'A flat-topped mountain over two oceans.' },
  { slug: 'nairobi', name: 'Nairobi', country: 'Kenya', region: 'Africa', lat: -1.2864, lon: 36.8172, blurb: 'A national park at the city limit.' },
  { slug: 'addis-ababa', name: 'Addis Ababa', country: 'Ethiopia', region: 'Africa', lat: 9.0192, lon: 38.7525, blurb: 'Museums, cathedrals and highland air.' },

  { slug: 'sydney', name: 'Sydney', country: 'Australia', region: 'Oceania', lat: -33.8688, lon: 151.2093, blurb: 'Opera sails on a working harbour.' },
  { slug: 'melbourne', name: 'Melbourne', country: 'Australia', region: 'Oceania', lat: -37.8136, lon: 144.9631, blurb: 'Laneway art and riverside gardens.' },
  { slug: 'auckland', name: 'Auckland', country: 'New Zealand', region: 'Oceania', lat: -36.8485, lon: 174.7633, blurb: 'Volcanic cones between two harbours.' },
  { slug: 'queenstown', name: 'Queenstown', country: 'New Zealand', region: 'Oceania', lat: -45.0312, lon: 168.6626, blurb: 'Alpine lake and lookout country.' }
];

export const CITY_BY_SLUG = CITIES.reduce((acc, city) => {
  acc[city.slug] = city;
  return acc;
}, {});

/** URL/lookup-safe slug for any place name, so searchData cities share the city routes. */
export function slugify(value) {
  return String(value || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** Match a free-text city name (or alias) against the curated list. */
export function findCity(name) {
  if (!name) return null;
  const slug = slugify(name);
  if (CITY_BY_SLUG[slug]) return CITY_BY_SLUG[slug];
  return (
    CITIES.find(
      (city) => slugify(city.name) === slug || (city.aliases || []).some((alias) => slugify(alias) === slug)
    ) || null
  );
}

/** Great-circle distance in km - used to suggest the nearest curated city. */
export function distanceKm(a, b) {
  const toRad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * toRad;
  const dLon = (b.lon - a.lon) * toRad;
  const lat1 = a.lat * toRad;
  const lat2 = b.lat * toRad;
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function nearestCity(point) {
  if (!point || !Number.isFinite(point.lat) || !Number.isFinite(point.lon)) return null;
  let best = null;
  let bestDist = Infinity;
  for (const city of CITIES) {
    const d = distanceKm(point, city);
    if (d < bestDist) {
      bestDist = d;
      best = city;
    }
  }
  return best ? { city: best, distanceKm: bestDist } : null;
}
