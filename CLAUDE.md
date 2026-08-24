# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

A **hyperDart component** (`@hyperdart/tourismexplorer`) — a self-contained React widget that a
third-party platform (hyperDart) mounts inside sidebar/mainline/fullscreen slots, feeding it
`searchData`, `UIOptions` and `messageHandlers` as props via the `withHD` HOC
(`src/frontend/index.jsx`). It is not a standalone app: there is no server, no routing outside
what `withHD` provides, and no auth — the whole surface is one React tree rendered into someone
else's page. It surfaces tourist attractions/landmarks for a city (never restaurants or lodging)
using the Geoapify Places API, plus a hand-rolled 3D globe for picking a destination.

Read `README.md` for the full brief-to-code mapping (which file implements which requirement),
the query-understanding table, and the request-frugality design. Don't duplicate that here —
this file is about how to move through the code.

## Commands

```bash
npm install
cp .env.example .env       # paste a Geoapify key into VITE_GEOAPIFY_API_KEY (optional — see below)
npm start                  # sandbox dev server, http://localhost:5173
npm test                   # node:test over tests/logic.test.mjs (pure-logic unit tests)
npm run build              # library build -> dist/frontend/index.modern.js
```

- There is no lint script and no test runner config beyond node's built-in `--test`.
- To run a single test, use node's own filter rather than a package script:
  `node --test --test-name-pattern="ranking floats" tests/logic.test.mjs`
- Tests only cover `src/frontend/{api,data,lib}` — pure functions with no React/DOM. There is no
  component-level test setup (no jsdom, no React Testing Library) in this repo.
- There is no offline/demo fallback: without `VITE_GEOAPIFY_API_KEY` set, or with the daily
  budget spent and nothing cached, every view shows an explicit "Offline" state rather than
  fabricated data (`api/geoapify.js`'s `requestPlaces` returns `source: 'error'`).

## Architecture

**Entry chain:** `src/frontend/index.jsx` (`withHD(TourismExplorer)`, provides router + platform
props) → `TourismExplorer.jsx` (theme, three `Route`s, readiness signal) → `CityView` /
`GlobeHome` / `PlaceDetail`. The sandbox (`src/sandbox/main.jsx`) mounts `HDSandbox` with
`hyperdart.config.js` + `searchData.json` + `resource.json` standing in for the real platform, so
UI changes can be checked without a live NLU service.

**`searchData` is the only input that matters**, and it is read in exactly one place:
`src/frontend/lib/searchData.js` (`readSearchData`). Everything downstream — which city, which
category preset, quickView layout — is derived from that one object, so when the UI shows the
wrong city/category the bug is almost always here or in `data/categories.js`'s
`resolveCategoryPreset`, not in the view components. Two shapes are accepted (a bare object, or
the sandbox's `[searchData]` array).

**Coordinates are (almost) always free.** The point of the whole pipeline (see README §3) is that
geocoding is a last resort: a resolved `HD_LOCATION` entity already carries
`entityInfo.geo.lat/.long` (`extractCity` in `lib/searchData.js`), and the 46-city curated list
(`data/cities.js`) covers most named destinations otherwise. `api/geoapify.js`'s `geocodeCity` —
the only function that spends a request to turn a name into coordinates — is reached only from
`hooks/useResolvedCity.js`, and only when a route slug matches neither `searchData` nor the
curated list. Keep new code on this same path: never geocode when a curated match or searchData
geo already exists.

**Request pipeline (`api/geoapify.js`, `requestPlaces`)** is layered in a specific order that
callers must not bypass: cache hit → (no API key → stale cache or explicit error) → in-flight
dedup → budget check → live fetch → normalize/cache. There is no bundled/demo fallback anywhere
in this path - a call that can't get live or cached data returns `source: 'error'` with a real
reason, never fabricated places. `hooks/useAttractions.js` is the only consumer that should call
`requestPlaces`; it also owns cancellation (`AbortController`) and a 9s watchdog independent of
the fetch's own 6s timeout. `lib/cache.js` (24h fresh / 30d stale, keyed by rounded coords +
categories + radius + limit) and `lib/budget.js` (daily cap + min-gap burst protection) both
persist through `lib/storage.js`, which degrades to an in-memory `Map` when `localStorage` is
unavailable — expected inside a cross-origin iframe host. Every result carries a `source`
(`network` | `cache` | `stale` | `empty` | `error`) that the UI surfaces directly; when adding a
new data path, extend this enum rather than inventing a parallel status field.

**Category resolution and scope filtering are separate concerns, both in `data/categories.js`.**
`resolveCategoryPreset` picks *what to request* (regex over the query text, or
`searchData.queryObject.filters/features`, else the `sights` default) — this determines the
`categories` param sent to Geoapify. `isInScope`/`BLOCKED_PREFIXES` filter *what to keep* after
the response comes back (`normalizeFeature` in `api/geoapify.js`) — catering/accommodation are
hard-dropped even if a place also carries a sights category. Don't conflate the two: a category
being requestable does not mean every returned feature with that category is in scope.

**Routing redirects, but only once per resolved query.** `TourismExplorer.jsx` tracks
`redirectedFor` (a ref, not state) keyed by `query|slug` so a resolved search jumps to
`/city/:slug` exactly once, leaving the globe (`/`) reachable afterwards via back-navigation.
The category preset a user picks on the results view (`presetOverride`) is scoped to the city it
was picked on (`presetForSlug`) — navigating to a different city falls back to the query's own
preset, not the override.

**`componentLoaded` must fire exactly once**, gated by a ref (`readyRef` in
`TourismExplorer.jsx`) with a 4s safety-net timeout so the host platform is never left waiting
even if a route's own `onReady` path never runs. Any new route/view needs to call the `onReady`
prop it's handed, the same way `HomeRoute`/`CityRoute`/`PlaceRoute`/`UnknownCity` already do.

**The globe (`components/Globe3D.jsx`) is a from-scratch orthographic-projection canvas
renderer** — no WebGL, no map tiles, no network calls. Coastlines are pre-baked into
`data/landOutlines.js` (simplified from `world-atlas`); markers are `data/cities.js`. Theming
flows from `UIOptions.themeName` through `theme.js`'s `globePalette()`/`surfaceFor()`, which also
back the MUI `ThemeProvider` — a new theme variant needs updating in both places, not just the
MUI palette.

## Conventions worth knowing before editing

- Every exported pure function in `api/`, `data/`, `lib/` is expected to have a
  `tests/logic.test.mjs` case — that file is the executable spec for URL shape, scope rules,
  category resolution and cache/budget behavior. Check it before changing any of those modules'
  observable behavior.
- The Geoapify API key is never rendered or logged unmasked — `redactUrl()` is the only way a
  request URL should reach the UI or a log line.
- `vite.config.js` and `hyperdart.config.js` are hyperDart template scaffolding (dart-frame dev
  middleware, keyword/regex triggers verbatim from the project brief) — rarely need touching for
  feature work inside `src/frontend`.
