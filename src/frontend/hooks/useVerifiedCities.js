import { useEffect, useRef, useState } from 'react';
import { CITIES } from '../data/cities.js';
import { DEFAULT_CATEGORIES } from '../data/categories.js';
import { requestPlaces } from '../api/geoapify.js';

/**
 * Confirms every curated globe destination actually has live Geoapify data
 * before it stays on the map. All 46 cities render immediately (so the globe
 * never looks empty) and one drops off only once its own check comes back
 * with zero attractions - a city is never removed on a network hiccup, a
 * spent budget or a missing key, only on a real "nothing here" answer.
 *
 * A first empty result is NOT trusted on its own - it's re-checked with
 * force:true (bypassing any cached entry) before a city is ever dropped.
 * That guards against exactly the failure mode that matters here: a stale
 * cache entry from an earlier bad request (a timeout, a spent budget, a
 * fluky empty API response) getting treated as gospel forever, hiding a
 * destination that demonstrably has live attractions right now.
 *
 * Requests are spaced out to stay clear of lib/budget.js's burst-protection
 * gap, but only after an actual live call - cache hits (the common case on
 * every visit after the first per day) move on immediately.
 */
const VERIFY_GAP_MS = 400;

async function checkCity(city) {
  let result = await requestPlaces({ lat: city.lat, lon: city.lon, categories: DEFAULT_CATEGORIES });
  let wasLiveCall = result.source === 'network';
  let empty = result.places.length === 0 && result.source !== 'error';
  if (empty) {
    // Don't take a cached/first "zero" at face value - force a fresh live
    // call before concluding this city really has nothing.
    result = await requestPlaces({ lat: city.lat, lon: city.lon, categories: DEFAULT_CATEGORIES, force: true });
    wasLiveCall = wasLiveCall || result.source === 'network';
    empty = result.places.length === 0 && result.source !== 'error';
  }
  return { empty, wasLiveCall };
}

export function useVerifiedCities() {
  const [cities, setCities] = useState(CITIES);
  const [checked, setChecked] = useState(0);
  const [checking, setChecking] = useState(true);
  const startedRef = useRef(false);

  useEffect(() => {
    if (startedRef.current) return undefined;
    startedRef.current = true;
    let cancelled = false;

    (async () => {
      for (const city of CITIES) {
        if (cancelled) break;
        let empty = false;
        let wasLiveCall = false;
        try {
          ({ empty, wasLiveCall } = await checkCity(city));
        } catch {
          empty = false;
        }
        if (cancelled) break;
        if (empty) {
          // eslint-disable-next-line no-console
          console.warn(`[tourismexplorer] "${city.name}" confirmed empty twice (once forced) - dropped from the globe.`);
          setCities((prev) => prev.filter((c) => c.slug !== city.slug));
        }
        setChecked((n) => n + 1);
        if (wasLiveCall) {
          await new Promise((resolve) => setTimeout(resolve, VERIFY_GAP_MS));
        }
      }
      if (!cancelled) setChecking(false);
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  return { cities, checking, checked, total: CITIES.length };
}
