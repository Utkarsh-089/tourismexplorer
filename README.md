# Tourism Explorer — hyperDart component

Surfaces tourist attractions, landmarks and points of interest for a city — name, category,
coordinates and a short description when one exists — with an interactive **3D globe** on the
home screen for jumping straight to a destination.

Scoped to **sights and attractions**: restaurants (`catering.*`) and lodging (`accommodation.*`)
are never requested and are dropped from responses even when a place carries both a sight
category and a business category.

Built on the hyperDart React + Vite template and the [Geoapify Places API](https://www.geoapify.com/).

| Globe home screen | Live results for a query |
|---|---|
| ![Globe home](docs/screenshots/02-globe-home.png) | ![Results](docs/screenshots/01-results-live.png) |

The globe follows the platform theme — `lightsOut` renders the night side:

![Dark globe](docs/screenshots/03-globe-dark.png)

---

## 1. Setup — the exact commands from the docs

Created with the command in the [Setup Guide](https://hyperdart.com/docs/docs/setup/) /
[React + Vite template](https://hyperdart.com/docs/docs/template/react-vite/):

```bash
npm create hyper-dart@latest tourismexplorer     # Framework: React → React (JavaScript + Vite)
cd tourismexplorer
npm install
npm start                                        # sandbox on http://localhost:5173
```

To run *this* project:

```bash
npm install
cp .env.example .env      # then paste your Geoapify key into VITE_GEOAPIFY_API_KEY
npm start                 # sandbox on http://localhost:5173
npm test                  # 16 unit tests over the API/query/scope logic
npm run build             # library build into dist/frontend/index.modern.js
```

### API key

Create a project at <https://www.geoapify.com/> and copy its key into `.env`:

```
VITE_GEOAPIFY_API_KEY=your_key_here
VITE_GEOAPIFY_DAILY_BUDGET=200
```

Without a key the component still renders, but every view shows an explicit "Offline" state
instead of attractions — there is no bundled/demo fallback, so live data is the only path to a
populated result.

### Testing in the sandbox

`npm start` gives you the sandbox with its search header
([Testing](https://hyperdart.com/docs/docs/Testing/)). Type any of the trigger queries
(`tourist attractions in NYC`, `things to do in Paris`, `landmarks in Rome`, …) and the platform
resolves real `searchData`, which drives a real Geoapify request — including the `quickView: 2`
layout and a "near me" query with no city entity.

---

## 2. How the brief maps onto the code

| Requirement | Where |
|---|---|
| `GET /v2/places?categories=…&filter=circle:{lon},{lat},5000&limit=20&apiKey=…` | `src/frontend/api/geoapify.js` → `buildPlacesUrl()` |
| `limit` always 20, radius 5000 | `src/frontend/data/categories.js` → `PLACES_LIMIT`, `SEARCH_RADIUS_M` |
| City → latitude/longitude | `src/frontend/lib/searchData.js` → `extractCity()` (from `entityInfo.geo`) |
| Category understood from the query | `src/frontend/data/categories.js` → `resolveCategoryPreset()` |
| Restaurants / lodging excluded | `isInScope()` + never requesting `catering.*` / `accommodation.*` |
| Fields used (name, category, coordinates, description, address) | `normalizeFeature()` → `AttractionCard.jsx` |
| Empty description must not render | `pickDescription()` returns `''`, the card renders the address instead |
| "No suitable attractions found" | `CityView.jsx` empty state, with an explicit wider-radius retry |
| Keywords + regexes | `hyperdart.config.js` (verbatim from the brief, plus a `fallBackRegex`) |
| `componentLoaded` once, after data is ready | `TourismExplorer.jsx` → `onReady()` guarded by a ref |
| quickView 2 vs 3 | `CityView.jsx` (`compact` → 3 cards + "See all") |
| Themes (`light` / `dark` / `lightsOut`) and `sidebar` / `mainline` | `theme.js`, `globePalette()` |

### Query understanding

```
"museums in Paris"        → categories=entertainment.museum
"landmarks in Rome"       → categories=tourism.sights.memorial,tourism.sights.tower,…
"temples in Kyoto"        → categories=tourism.sights.place_of_worship,tourism.sights.monastery
"historic sites in Athens"→ categories=tourism.sights.castle,…,heritage
"tourist attractions in NYC" (no category named) → categories=tourism.sights   ← documented default
```

`searchData.queryObject.filters` / `.features` are honoured first when the platform provides them,
falling back to the query text.

---

## 3. Never running out of API credits

The Geoapify free tier is a daily allowance, and a search component can be mounted hundreds of
times a day. Four layers keep live requests to the minimum, in this order:

1. **No geocoding.** A resolved `HD_LOCATION` entity already carries `entityInfo.geo.lat/.long`,
   and every city on the globe has baked-in coordinates. Geocoding is a last resort for a city
   that is in neither place — and its result is cached permanently.
2. **Fresh cache short-circuit.** `lib/cache.js` keeps responses for 24 h keyed by
   (coordinates rounded to 3 dp, categories, radius, limit). A revisited city, a back
   navigation, a theme switch, a re-render and a sandbox hot reload all cost **zero** requests.
3. **In-flight de-duplication.** Concurrent identical requests share one promise.
4. **A hard daily budget.** `lib/budget.js` caps live calls (default 200/browser/day, set by
   `VITE_GEOAPIFY_DAILY_BUDGET`) and enforces a minimum gap between calls. Once spent, the
   component serves stale cache if any exists, or says plainly that no live data is available -
   there is no bundled/demo fallback.

Nothing fetches on its own: one request per destination view, one more only when the user taps a
different category chip or the explicit "search 15 km instead" button. Every view shows which
layer answered it (`Live` / `Cached` / `Saved copy` / `Offline`) and the running
`API requests used today: n/limit`.

Verified end to end in the sandbox: first view of New York = 1 request, leaving and returning =
0 further requests, switching to Museums = 1 request.

The key is read from `import.meta.env.VITE_GEOAPIFY_API_KEY` and is masked (`apiKey=***`) in
anything the UI or a log can show.

---

## 4. The 3D globe

`src/frontend/components/Globe3D.jsx` — an orthographic projection of a unit sphere on a 2D
canvas. No WebGL library, no map tiles, **no network requests**:

- coastlines are baked into `src/frontend/data/landOutlines.js` (derived once from
  `world-atlas` land-110m — Natural Earth, public domain — simplified to 51 rings / ~1.3k points),
- markers are the 46 curated destinations in `src/frontend/data/cities.js`,
- drag to spin (with inertia), scroll to zoom, tap a marker to open a destination, arrow keys to
  rotate and Enter to pick the city nearest the centre,
- selecting a city animates the globe to centre it; `prefers-reduced-motion` disables the idle spin,
- the palette follows `UIOptions.themeName`, and the destination chip list below the globe is the
  keyboard/screen-reader path to the same navigation.

---

## 5. Routes

The `withHD` HOC already provides the router
([Routing](https://hyperdart.com/docs/docs/Routing/)), so routes are declared directly:

| Route | View |
|---|---|
| `/` | 3D globe home screen |
| `/city/:slug` | attractions for a destination |
| `/city/:slug/place/:placeId` | one attraction in detail (no extra request — served from cache) |

A query that resolves a city redirects to `/city/:slug` **once**, so the globe stays reachable
from the results view afterwards.

`messageHandlers` used: `componentLoaded`, `setWebsearchHeader`, `switchFullScreen`, and
`loadAiGeneratedResponse` for the optional "Why visit?" summary on the detail view.

---

## 6. Project layout

```
tourismexplorer/
├── hyperdart.config.js         # keywords, regexes, views, info
├── resource.json               # AI routing schema: intents, filters, features, entities
├── searchData.json             # sandbox fixtures (NYC / Kyoto / Rome)
├── vite.config.js              # template default (dart-frame plugin, CSS-in-JS, lib build)
├── tests/logic.test.mjs        # node:test suite over the pure logic
└── src/
    ├── sandbox/main.jsx        # HDSandbox entry (config + searchData + resource)
    └── frontend/
        ├── index.jsx           # withHD(TourismExplorer)
        ├── TourismExplorer.jsx # routes, theme, readiness signal, searchData plumbing
        ├── theme.js            # light / dark / lightsOut palettes + globe palette
        ├── api/geoapify.js     # URL building, normalisation, cache + budget pipeline
        ├── lib/                # searchData reader, cache, budget, safe storage
        ├── data/               # cities, categories, coastlines
        ├── hooks/              # useAttractions, useResolvedCity
        └── components/         # Globe3D, GlobeHome, CityView, AttractionCard, PlaceDetail
```

---

## 7. Publishing

Per the [Publish guide](https://hyperdart.com/docs/docs/publish/) — create the package in the
partner portal first, and rename the scope in `package.json` to `@your_user_name` unless you own
a hyperDart email:

```bash
npm version patch
npm run build
npm publish            # registry is already set in package.json
```

`files` ships `hyperdart.config.js`, `dist` and `resource.json`; `private` is already `false`.
