/**
 * Query -> Geoapify category mapping.
 *
 * Scope rule from the problem statement: this component surfaces sights and
 * attractions. Restaurants (catering.*) and lodging (accommodation.*) are never
 * requested and are hard-dropped from responses even when a place carries both
 * a sight category and a business category.
 */

/** Sent when the query does not name a category - matches the documented endpoint. */
export const DEFAULT_CATEGORIES = ['tourism.sights'];

/** Always 20 per the API requirement table. */
export const PLACES_LIMIT = 20;

/** circle:{lon},{lat},5000 per the API requirement table. */
export const SEARCH_RADIUS_M = 5000;

/** Offered only behind an explicit user action, so it can never fire on its own. */
export const WIDE_RADIUS_M = 15000;

/**
 * Presets are ordered: the first whose `match` hits the query wins.
 * `categories` is exactly what goes into the Geoapify `categories` parameter.
 */
export const CATEGORY_PRESETS = [
  {
    id: 'museums',
    label: 'Museums',
    icon: 'museum',
    match: /\b(museum|museums|gallery of history|science centre|science center)\b/i,
    categories: ['entertainment.museum']
  },
  {
    id: 'art',
    label: 'Art & culture',
    icon: 'art',
    match: /\b(art|arts|galler(y|ies)|theatre|theater|opera|street art|mural|murals)\b/i,
    categories: ['entertainment.culture.gallery', 'entertainment.culture.theatre', 'tourism.attraction.artwork']
  },
  {
    id: 'historic',
    label: 'Historic sites',
    icon: 'historic',
    match: /\b(histor(y|ic|ical)|heritage|ruins?|archaeolog(y|ical)|castles?|forts?|palaces?|ancient|old town)\b/i,
    categories: [
      'tourism.sights.castle',
      'tourism.sights.fort',
      'tourism.sights.ruines',
      'tourism.sights.archaeological_site',
      'tourism.sights.city_gate',
      'heritage'
    ]
  },
  {
    id: 'religious',
    label: 'Temples & churches',
    icon: 'religious',
    match: /\b(temple|temples|church|churches|cathedral|mosque|mosques|synagogue|shrine|shrines|monaster(y|ies)|pagoda)\b/i,
    categories: ['tourism.sights.place_of_worship', 'tourism.sights.monastery']
  },
  {
    id: 'monuments',
    label: 'Monuments',
    icon: 'monument',
    match: /\b(monument|monuments|memorial|memorials|statue|statues|tower|towers|bridge|bridges|landmark|landmarks)\b/i,
    categories: [
      'tourism.sights.memorial',
      'tourism.sights.tower',
      'tourism.sights.bridge',
      'tourism.attraction'
    ]
  },
  {
    id: 'viewpoints',
    label: 'Viewpoints',
    icon: 'viewpoint',
    match: /\b(viewpoint|viewpoints|lookout|panorama|scenic|skyline|observation deck|peak|peaks|summit)\b/i,
    categories: ['tourism.attraction.viewpoint', 'natural.mountain.peak']
  },
  {
    id: 'parks',
    label: 'Parks & gardens',
    icon: 'park',
    match: /\b(park|parks|garden|gardens|botanical|nature reserve|green space)\b/i,
    categories: ['leisure.park', 'leisure.park.garden', 'leisure.park.nature_reserve']
  },
  {
    id: 'family',
    label: 'With kids',
    icon: 'family',
    match: /\b(kids?|children|famil(y|ies)|zoo|aquarium|theme park|amusement park|water park)\b/i,
    categories: ['entertainment.zoo', 'entertainment.aquarium', 'entertainment.theme_park']
  },
  {
    id: 'sights',
    label: 'Sights & attractions',
    icon: 'sights',
    match: null, // default
    categories: DEFAULT_CATEGORIES
  }
];

export const DEFAULT_PRESET = CATEGORY_PRESETS[CATEGORY_PRESETS.length - 1];

export const PRESET_BY_ID = CATEGORY_PRESETS.reduce((acc, preset) => {
  acc[preset.id] = preset;
  return acc;
}, {});

/**
 * Pick the Geoapify category set for a natural-language query.
 * Falls back to `tourism.sights`, which is the documented default.
 */
export function resolveCategoryPreset(query, queryObject) {
  const fromFilters = presetFromQueryObject(queryObject);
  if (fromFilters) return fromFilters;
  const text = String(query || '');
  if (!text.trim()) return DEFAULT_PRESET;
  for (const preset of CATEGORY_PRESETS) {
    if (preset.match && preset.match.test(text)) return preset;
  }
  return DEFAULT_PRESET;
}

/** searchData.queryObject.filters / .features can also name the category. */
function presetFromQueryObject(queryObject) {
  if (!queryObject || typeof queryObject !== 'object') return null;
  const bag = [];
  const { filters, features } = queryObject;
  if (Array.isArray(features)) bag.push(...features);
  if (filters && typeof filters === 'object') {
    for (const value of Object.values(filters)) {
      if (typeof value === 'string') bag.push(value);
      else if (Array.isArray(value)) bag.push(...value.filter((v) => typeof v === 'string'));
    }
  }
  if (!bag.length) return null;
  const text = bag.join(' ');
  for (const preset of CATEGORY_PRESETS) {
    if (preset.match && preset.match.test(text)) return preset;
  }
  return null;
}

/** Out of scope for a tourism component - never requested, always dropped. */
export const BLOCKED_PREFIXES = ['catering', 'accommodation', 'commercial', 'service', 'rental', 'office', 'healthcare', 'childcare', 'parking'];

/** Categories that make a place a legitimate tourism result. */
export const ALLOWED_PREFIXES = ['tourism', 'entertainment', 'heritage', 'leisure', 'natural', 'building.historic', 'national_park', 'religion', 'beach'];

const CATEGORY_LABELS = [
  ['tourism.sights.place_of_worship', 'Place of worship'],
  ['tourism.sights.archaeological_site', 'Archaeological site'],
  ['tourism.sights.memorial.war_memorial', 'War memorial'],
  ['tourism.sights.memorial.monument', 'Monument'],
  ['tourism.sights.memorial.statue', 'Statue'],
  ['tourism.sights.memorial', 'Memorial'],
  ['tourism.sights.monastery', 'Monastery'],
  ['tourism.sights.city_gate', 'City gate'],
  ['tourism.sights.castle', 'Castle'],
  ['tourism.sights.fort', 'Fort'],
  ['tourism.sights.ruines', 'Ruins'],
  ['tourism.sights.lighthouse', 'Lighthouse'],
  ['tourism.sights.windmill', 'Windmill'],
  ['tourism.sights.bridge', 'Historic bridge'],
  ['tourism.sights.tower', 'Tower'],
  ['tourism.sights.battlefield', 'Battlefield'],
  ['tourism.sights', 'Sight'],
  ['tourism.attraction.viewpoint', 'Viewpoint'],
  ['tourism.attraction.artwork', 'Artwork'],
  ['tourism.attraction.fountain', 'Fountain'],
  ['tourism.attraction', 'Attraction'],
  ['entertainment.museum', 'Museum'],
  ['entertainment.culture.gallery', 'Gallery'],
  ['entertainment.culture.theatre', 'Theatre'],
  ['entertainment.culture', 'Cultural venue'],
  ['entertainment.zoo', 'Zoo'],
  ['entertainment.aquarium', 'Aquarium'],
  ['entertainment.theme_park', 'Theme park'],
  ['heritage.unesco', 'UNESCO site'],
  ['heritage', 'Heritage site'],
  ['leisure.park.garden', 'Garden'],
  ['leisure.park.nature_reserve', 'Nature reserve'],
  ['leisure.park', 'Park'],
  ['natural.mountain.peak', 'Peak'],
  ['natural.water', 'Water feature'],
  ['building.historic', 'Historic building'],
  ['national_park', 'National park'],
  ['beach', 'Beach']
];

/** Human-readable label for a Geoapify category list (most specific match wins). */
export function categoryLabel(categories) {
  const list = Array.isArray(categories) ? categories : [];
  let best = null;
  for (const [prefix, label] of CATEGORY_LABELS) {
    if (list.some((c) => c === prefix || String(c).startsWith(prefix + '.'))) {
      if (!best || prefix.length > best.prefix.length) best = { prefix, label };
    }
  }
  return best ? best.label : 'Point of interest';
}

/** True when a place is a tourism result rather than a restaurant/hotel/shop. */
export function isInScope(categories) {
  const list = (Array.isArray(categories) ? categories : []).map(String);
  if (list.some((c) => c === 'catering' || c.startsWith('catering.'))) return false;
  if (list.some((c) => c === 'accommodation' || c.startsWith('accommodation.'))) return false;
  const allowed = list.some((c) => ALLOWED_PREFIXES.some((p) => c === p || c.startsWith(p + '.')));
  if (allowed) return true;
  const blocked = list.some((c) => BLOCKED_PREFIXES.some((p) => c === p || c.startsWith(p + '.')));
  return !blocked && list.length > 0;
}
