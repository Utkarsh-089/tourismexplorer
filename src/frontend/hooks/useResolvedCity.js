import { useEffect, useState } from 'react';
import { CITY_BY_SLUG, findCity } from '../data/cities.js';
import { geocodeCity } from '../api/geoapify.js';

/**
 * Turn a route slug into coordinates.
 *
 * Order matters for request cost: the city carried by searchData and the curated
 * globe list are both free. Geocoding is the last resort, is budgeted, and its
 * result is cached permanently - a city centre does not move.
 */
export function useResolvedCity(slug, queryCity) {
  const immediate = resolveLocally(slug, queryCity);
  const [geocoded, setGeocoded] = useState(null);
  const [resolving, setResolving] = useState(false);

  useEffect(() => {
    if (immediate || !slug) {
      setGeocoded(null);
      return undefined;
    }
    let cancelled = false;
    const controller = new AbortController();
    setResolving(true);
    geocodeCity(slug.replace(/-/g, ' '), { signal: controller.signal })
      .then((result) => {
        if (cancelled) return;
        setGeocoded(
          result
            ? { name: result.name, country: result.country, lat: result.lat, lon: result.lon, slug, source: 'geocode' }
            : null
        );
      })
      .finally(() => {
        if (!cancelled) setResolving(false);
      });
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [slug, Boolean(immediate)]);

  return { city: immediate || geocoded, resolving: resolving && !immediate };
}

function resolveLocally(slug, queryCity) {
  if (!slug) return null;
  if (queryCity && queryCity.slug === slug) return queryCity;
  const curated = CITY_BY_SLUG[slug] || findCity(slug);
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
  return null;
}
