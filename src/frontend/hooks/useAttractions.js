import { useCallback, useEffect, useRef, useState } from 'react';
import { requestPlaces } from '../api/geoapify.js';
import { SEARCH_RADIUS_M } from '../data/categories.js';

/** Hard ceiling on any loading state, a little above the request timeout. */
const WATCHDOG_MS = 9000;

/**
 * Loads attractions for one destination.
 *
 * One request per (coordinates, categories, radius) tuple, cancelled on
 * unmount/navigation, deduped and cached inside the client. Re-renders,
 * theme switches and back-navigation never trigger a new request.
 */
export function useAttractions({ city, categories, radius = SEARCH_RADIUS_M, enabled = true }) {
  const [state, setState] = useState({
    places: [],
    source: null,
    reason: null,
    ageMs: 0,
    budget: null,
    loading: Boolean(enabled && city),
    error: null
  });

  const nonce = useRef(0);
  const categoryKey = Array.isArray(categories) ? categories.join(',') : String(categories || '');

  const run = useCallback(
    async ({ force = false, radius: overrideRadius } = {}) => {
      if (!enabled || !city) return;
      const id = ++nonce.current;
      const controller = new AbortController();
      setState((prev) => ({ ...prev, loading: true, error: null }));
      try {
        const result = await requestPlaces({
          lat: city.lat,
          lon: city.lon,
          citySlug: city.slug,
          categories,
          radius: overrideRadius ?? radius,
          signal: controller.signal,
          force
        });
        if (id !== nonce.current) return;
        setState({
          places: result.places,
          source: result.source,
          reason: result.reason || null,
          ageMs: result.ageMs || 0,
          budget: result.budget || null,
          loading: false,
          error: result.source === 'error' ? result.error || 'Request failed' : null
        });
      } catch (error) {
        if (error?.name === 'AbortError' || id !== nonce.current) return;
        setState((prev) => ({ ...prev, loading: false, error: String(error?.message || error) }));
      }
    },
    [enabled, city?.lat, city?.lon, city?.slug, categoryKey, radius]
  );

  useEffect(() => {
    if (!enabled || !city) {
      setState({ places: [], source: null, reason: null, ageMs: 0, budget: null, loading: false, error: null });
      return undefined;
    }
    let cancelled = false;
    const controller = new AbortController();
    const id = ++nonce.current;
    setState((prev) => ({ ...prev, loading: true, error: null }));
    // Last-resort watchdog: whatever happens to the request, the UI stops
    // showing a loading state and says something actionable instead.
    const watchdog = setTimeout(() => {
      if (cancelled || id !== nonce.current) return;
      setState((prev) =>
        prev.loading
          ? {
              ...prev,
              loading: false,
              error: prev.error || 'The Places API is not responding. Check the network or the API key, then retry.'
            }
          : prev
      );
    }, WATCHDOG_MS);
    requestPlaces({
      lat: city.lat,
      lon: city.lon,
      citySlug: city.slug,
      categories,
      radius,
      signal: controller.signal
    })
      .then((result) => {
        if (cancelled || id !== nonce.current) return;
        clearTimeout(watchdog);
        setState({
          places: result.places,
          source: result.source,
          reason: result.reason || null,
          ageMs: result.ageMs || 0,
          budget: result.budget || null,
          loading: false,
          error: result.source === 'error' ? result.error || 'Request failed' : null
        });
      })
      .catch((error) => {
        clearTimeout(watchdog);
        if (cancelled || error?.name === 'AbortError') return;
        setState((prev) => ({ ...prev, loading: false, error: String(error?.message || error) }));
      });
    return () => {
      cancelled = true;
      clearTimeout(watchdog);
      controller.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, city?.lat, city?.lon, city?.slug, categoryKey, radius]);

  return { ...state, reload: run };
}
