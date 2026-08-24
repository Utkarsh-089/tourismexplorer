import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Stack from '@mui/material/Stack';
import ThemeProvider from '@mui/material/styles/ThemeProvider';
import Typography from '@mui/material/Typography';
import ExploreIcon from '@mui/icons-material/Explore';
import CityView from './components/CityView.jsx';
import GlobeHome from './components/GlobeHome.jsx';
import PlaceDetail from './components/PlaceDetail.jsx';
import { Notice } from './components/common.jsx';
import { CATEGORY_PRESETS, DEFAULT_PRESET, PRESET_BY_ID } from './data/categories.js';
import { readSearchData } from './lib/searchData.js';
import { useResolvedCity } from './hooks/useResolvedCity.js';
import { useAttractions } from './hooks/useAttractions.js';
import { useVerifiedCities } from './hooks/useVerifiedCities.js';
import { buildTheme, globePalette, surfaceFor } from './theme.js';
import { budget, hasApiKey } from './api/geoapify.js';

/**
 * Tourism Explorer - hyperDart component.
 *
 * Routes (the withHD HOC already provides the router):
 *   /                          3D globe home screen
 *   /city/:slug                attractions for a destination
 *   /city/:slug/place/:placeId one attraction in detail
 */
export default function TourismExplorer(props) {
  const themeName = props?.UIOptions?.themeName || 'light';
  const format = props?.UIOptions?.format || 'mainline';
  const sandbox = Boolean(props?.UIOptions?.sandbox);

  const theme = useMemo(() => buildTheme(themeName), [themeName]);
  const palette = useMemo(() => globePalette(themeName), [themeName]);
  const surface = surfaceFor(themeName);

  const read = readSearchData(props?.searchData);

  // Globe markers are the curated list, but only once each is confirmed to
  // actually have live Geoapify data behind it - never a static guess.
  const verified = useVerifiedCities();

  const budgetStats = budget.stats();
  // A chip choice belongs to the city it was made on: browsing to another
  // destination goes back to the category the query implies.
  const [presetOverride, setPresetOverride] = useState(null);

  useEffect(() => {
    setPresetOverride(null);
  }, [read.query, read.city?.slug]);

  // A resolved query jumps straight to its results - once per query, so the
  // globe stays reachable from the results view afterwards.
  const navigate = useNavigate();
  const location = useLocation();
  const redirectedFor = useRef(null);
  const querySlug = read.city?.slug || '';
  useEffect(() => {
    const key = `${read.query}|${querySlug}`;
    if (redirectedFor.current === key) return;
    redirectedFor.current = key;
    if (!querySlug) return;
    if (location.pathname.startsWith(`/city/${querySlug}`)) return;
    navigate(`/city/${querySlug}`, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [read.query, querySlug]);

  const readyRef = useRef(false);
  const onReady = useCallback(() => {
    if (readyRef.current) return;
    readyRef.current = true;
    props?.messageHandlers?.componentLoaded?.();
  }, [props?.messageHandlers]);

  // Safety net: never leave the platform waiting for a readiness signal.
  // The platform's own deadline is 3000ms, so this must fire comfortably
  // before that - not after it.
  useEffect(() => {
    const timer = setTimeout(onReady, 2500);
    return () => clearTimeout(timer);
  }, [onReady]);

  const expand = useCallback(() => {
    props?.messageHandlers?.switchFullScreen?.(true);
  }, [props?.messageHandlers]);

  return (
    <ThemeProvider theme={theme}>
      <Box
        sx={{
          position: 'relative',
          background: surface.backdrop || surface.background,
          color: surface.text,
          p: format === 'sidebar' ? 1.25 : 2,
          borderRadius: 3,
          minHeight: 120,
          width: '100%',
          boxSizing: 'border-box',
          overflow: 'hidden',
          fontFamily: theme.typography.fontFamily,
          // Hairline top edge - reads as a lit surface rather than a flat panel.
          '&::before': {
            content: '""',
            position: 'absolute',
            inset: 0,
            borderRadius: 'inherit',
            border: '1px solid',
            borderColor: surface.border,
            pointerEvents: 'none'
          }
        }}
      >
        {sandbox ? (
          <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1.25 }}>
            <Typography variant="caption" color="text.secondary">
              {hasApiKey
                ? `API key loaded · ${budgetStats.used}/${budgetStats.limit} requests used today`
                : 'No VITE_GEOAPIFY_API_KEY set - no live data can load. Add it to .env and restart npm start.'}
            </Typography>
          </Stack>
        ) : null}

        <Routes>
          <Route
            path="/"
            element={
              <HomeRoute
                read={read}
                verified={verified}
                palette={palette}
                format={format}
                onReady={onReady}
                messageHandlers={props?.messageHandlers}
              />
            }
          />
          <Route
            path="/city/:slug"
            element={
              <CityRoute
                read={read}
                verified={verified}
                presetOverride={presetOverride}
                onPresetChange={(option, slug) => setPresetOverride({ slug, id: option.id })}
                palette={palette}
                format={format}
                onReady={onReady}
                onExpand={expand}
                messageHandlers={props?.messageHandlers}
              />
            }
          />
          <Route
            path="/city/:slug/place/:placeId"
            element={
              <PlaceRoute
                read={read}
                presetOverride={presetOverride}
                palette={palette}
                format={format}
                onReady={onReady}
                messageHandlers={props?.messageHandlers}
              />
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Box>
    </ThemeProvider>
  );
}

/**
 * Home. When the query already resolved a city we hand over to the city route,
 * so a real search lands straight on results; with no query the globe is the
 * entry point.
 */
function HomeRoute({ read, verified, palette, format, onReady, messageHandlers }) {
  const navigate = useNavigate();

  useEffect(() => {
    onReady();
    messageHandlers?.setWebsearchHeader?.({ primary: 'Explore tourist attractions' });
  }, [onReady, messageHandlers]);

  return (
    <GlobeHome
      palette={palette}
      cities={verified.cities}
      verifying={verified.checking}
      verifiedCount={verified.checked}
      verifiedTotal={verified.total}
      userLocation={read.userLocation}
      highlightSlug={read.city?.slug || null}
      compact={format === 'sidebar'}
      globeHeight={format === 'sidebar' ? 210 : format === 'fullscreen' ? 380 : 320}
      onSelectCity={(city) => navigate(`/city/${city.slug}`)}
      onPlatformSearch={
        messageHandlers?.searchQuery ? (text) => messageHandlers.searchQuery(text) : null
      }
    />
  );
}

function CityRoute({ read, verified, presetOverride, onPresetChange, palette, format, onReady, onExpand, messageHandlers }) {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { city, resolving } = useResolvedCity(slug, read.city);
  const preset = presetForSlug(read, presetOverride, slug);

  useEffect(() => {
    if (!city) return;
    const label = preset.id === 'sights' ? 'Things to do in' : `${preset.label} in`;
    messageHandlers?.setWebsearchHeader?.({ primary: `${label} ${city.name}` });
  }, [city?.slug, preset?.id, messageHandlers]);

  if (resolving) {
    return (
      <Stack alignItems="center" spacing={1} sx={{ py: 4 }}>
        <CircularProgress size={22} />
        <Typography variant="caption" color="text.secondary">
          Locating {String(slug || '').replace(/-/g, ' ')}
        </Typography>
      </Stack>
    );
  }

  if (!city) {
    return (
      <UnknownCity slug={slug} onBack={() => navigate('/')} onReady={onReady} />
    );
  }

  return (
    <CityView
      city={city}
      preset={preset}
      globeCities={verified.cities}
      onPresetChange={(option) => onPresetChange?.(option, slug)}
      palette={palette}
      format={format}
      quickView={read.quickView}
      onBack={() => navigate('/')}
      onOpenPlace={(place) => navigate(`/city/${city.slug}/place/${encodeURIComponent(place.id)}`)}
      onSelectCity={(next) => navigate(`/city/${next.slug}`)}
      onPlatformSearch={
        messageHandlers?.searchQuery ? (text) => messageHandlers.searchQuery(text) : null
      }
      userLocation={read.userLocation}
      onReady={onReady}
      onExpand={format === 'fullscreen' ? null : onExpand}
    />
  );
}

function PlaceRoute({ read, presetOverride, palette, format, onReady, messageHandlers }) {
  const { slug, placeId } = useParams();
  const navigate = useNavigate();
  const { city, resolving } = useResolvedCity(slug, read.city);
  const preset = presetForSlug(read, presetOverride, slug);

  // Served from the cache written by the list view - no second request.
  const { places, loading } = useAttractions({
    city,
    categories: preset.categories,
    enabled: Boolean(city)
  });

  const place = places.find((p) => p.id === decodeURIComponent(placeId || ''));

  useEffect(() => {
    if (!loading && !resolving) onReady();
  }, [loading, resolving, onReady]);

  if (resolving || loading) {
    return (
      <Stack alignItems="center" sx={{ py: 4 }}>
        <CircularProgress size={22} />
      </Stack>
    );
  }

  if (!city || !place) {
    return (
      <Notice
        title="That place is no longer in the results"
        action={
          <Button size="small" variant="outlined" onClick={() => navigate(city ? `/city/${city.slug}` : '/')}>
            Back to results
          </Button>
        }
      >
        Attraction lists change as the underlying map data changes.
      </Notice>
    );
  }

  const askAi = messageHandlers?.loadAiGeneratedResponse
    ? (query, context) => messageHandlers.loadAiGeneratedResponse(query, context)
    : null;

  return (
    <PlaceDetail
      place={place}
      city={city}
      onBack={() => navigate(`/city/${city.slug}`)}
      onAskAi={askAi}
    />
  );
}

/** The query's category applies to the query's city; elsewhere fall back to it too. */
function presetForSlug(read, presetOverride, slug) {
  if (presetOverride && presetOverride.slug === slug) {
    return PRESET_BY_ID[presetOverride.id] || read.preset;
  }
  // "landmarks in Rome" says nothing about a city the user browsed to next.
  if (read.city?.slug && read.city.slug !== slug) return DEFAULT_PRESET;
  return read.preset;
}

function UnknownCity({ slug, onBack, onReady }) {
  useEffect(() => {
    onReady();
  }, [onReady]);
  const pretty = String(slug || '').replace(/-/g, ' ');
  return (
    <Notice
      icon={<ExploreIcon />}
      title={`Could not place "${pretty}" on the map`}
      action={
        <Button size="small" variant="outlined" onClick={onBack}>
          Back to the globe
        </Button>
      }
    >
      Pick a destination from the globe, or search for a city by name.
    </Notice>
  );
}

export { CATEGORY_PRESETS };
