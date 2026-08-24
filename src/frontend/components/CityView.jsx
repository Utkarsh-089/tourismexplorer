import React, { useEffect, useMemo, useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Divider from '@mui/material/Divider';
import Stack from '@mui/material/Stack';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import ExploreIcon from '@mui/icons-material/Explore';
import FullscreenIcon from '@mui/icons-material/Fullscreen';
import RefreshIcon from '@mui/icons-material/Refresh';
import ZoomOutMapIcon from '@mui/icons-material/ZoomOutMap';
import { useTheme } from '@mui/material/styles';
import AttractionCard from './AttractionCard.jsx';
import CitySearchBox from './CitySearchBox.jsx';
import Globe3D from './Globe3D.jsx';
import { CategoryIcon, Notice, SkeletonList, SourceBadge } from './common.jsx';
import { CATEGORY_PRESETS, SEARCH_RADIUS_M, WIDE_RADIUS_M } from '../data/categories.js';
import { useAttractions } from '../hooks/useAttractions.js';
import { auraPulse, chipInteractive, gradientText, popIn, riseIn } from '../animations.js';

const COMPACT_COUNT = 3;

/**
 * Results for one destination.
 *
 * Exactly one Geoapify request per (city, category preset, radius) - and none at
 * all when that combination is already cached. Switching category is a deliberate
 * user action, and the wider-radius retry is behind a button so nothing extra can
 * fire on its own.
 */
export default function CityView({
  city,
  preset,
  globeCities: verifiedCities = [],
  onPresetChange,
  onBack,
  onOpenPlace,
  onReady,
  palette,
  quickView = 3,
  format = 'mainline',
  onExpand,
  onSelectCity,
  onPlatformSearch = null,
  userLocation = null,
  showGlobe = true
}) {
  const theme = useTheme();
  const accent = theme.palette.primary.main;
  const [radius, setRadius] = useState(SEARCH_RADIUS_M);
  const compact = quickView === 2;
  const sidebar = format === 'sidebar';

  useEffect(() => {
    setRadius(SEARCH_RADIUS_M);
  }, [city?.slug, preset?.id]);

  const { places, source, reason, ageMs, budget, loading, error, reload } = useAttractions({
    city,
    categories: preset.categories,
    radius
  });

  const settled = !loading;
  useEffect(() => {
    if (settled) onReady?.();
  }, [settled, onReady]);

  const shown = compact ? places.slice(0, COMPACT_COUNT) : places;
  // The globe keeps every verified destination on it, plus the city being
  // viewed even if its own check hasn't landed yet - so another city is one
  // tap away and the current one is never missing from its own view.
  const globeCities = useMemo(() => {
    if (!city) return verifiedCities;
    return verifiedCities.some((c) => c.slug === city.slug) ? verifiedCities : [...verifiedCities, city];
  }, [verifiedCities, city?.slug]);

  return (
    <Stack spacing={1.5}>
      <Stack direction="row" spacing={1} alignItems="flex-start" justifyContent="space-between" sx={riseIn(0)}>
        <Box sx={{ minWidth: 0 }}>
          <Stack direction="row" spacing={0.75} alignItems="center" sx={{ minWidth: 0 }}>
            <CategoryIcon presetId={preset.id} categories={[]} fontSize="small" />
            <Typography
              variant="h6"
              title={city?.name}
              sx={{
                display: '-webkit-box',
                WebkitLineClamp: 2,
                WebkitBoxOrient: 'vertical',
                overflow: 'hidden',
                fontSize: sidebar ? 17 : 21,
                ...gradientText(theme.palette.text.primary, accent)
              }}
            >
              {preset.id === 'sights' ? 'Things to do in' : preset.label + ' in'} {city?.name}
            </Typography>
          </Stack>
          <Stack direction="row" spacing={0.75} alignItems="center" sx={{ mt: 0.25, flexWrap: 'wrap', rowGap: 0.5 }}>
            <Typography variant="caption" color="text.secondary">
              {[city?.state, city?.country].filter(Boolean).join(', ')}
              {places.length ? ` · ${places.length} place${places.length === 1 ? '' : 's'}` : ''}
              {radius !== SEARCH_RADIUS_M ? ` · ${Math.round(radius / 1000)} km radius` : ''}
            </Typography>
            <SourceBadge source={source} ageMs={ageMs} budget={budget} reason={reason} />
          </Stack>
        </Box>
        <Stack direction="row" spacing={0.5}>
          {onExpand ? (
            <Tooltip title="Open full screen">
              <Button
                size="small"
                onClick={onExpand}
                startIcon={<FullscreenIcon />}
                aria-label="Open full screen"
                sx={{ minWidth: 0 }}
              >
                {sidebar ? '' : 'Expand'}
              </Button>
            </Tooltip>
          ) : null}
          <Button
            size="small"
            onClick={onBack}
            startIcon={<ExploreIcon />}
            aria-label="Back to the globe"
            sx={{ minWidth: 0 }}
          >
            {sidebar ? '' : 'Globe'}
          </Button>
        </Stack>
      </Stack>

      {showGlobe && !compact && !sidebar ? (
        <Box
          sx={{
            position: 'relative',
            borderRadius: 4,
            border: '1px solid',
            borderColor: 'divider',
            overflow: 'hidden',
            // Sky wash so the space either side of the small globe reads as atmosphere
            background: `linear-gradient(120deg, ${accent}14 0%, ${theme.palette.background.paper} 45%, ${accent}0f 100%)`,
            backdropFilter: 'blur(8px)',
            ...popIn(40),
            '&::before': {
              content: '""',
              position: 'absolute',
              left: '50%',
              top: '48%',
              width: '46%',
              aspectRatio: '1',
              transform: 'translate(-50%, -50%)',
              borderRadius: '50%',
              background: `radial-gradient(circle, ${accent}26 0%, transparent 70%)`,
              filter: 'blur(16px)',
              pointerEvents: 'none',
              zIndex: 0,
              ...auraPulse
            },
            '& > *': { position: 'relative', zIndex: 1 }
          }}
        >
          <Globe3D
            cities={globeCities}
            palette={palette}
            selectedSlug={city?.slug}
            onSelect={(next) => next.slug !== city?.slug && onSelectCity?.(next)}
            height={190}
            maxLabels={1}
            interactive
            label={`Globe centred on ${city?.name}`}
          />
        </Box>
      ) : null}

      {showGlobe && !compact && !sidebar ? (
        <CitySearchBox
          cities={globeCities}
          onSelectCity={onSelectCity}
          onPlatformSearch={onPlatformSearch}
          userLocation={userLocation}
        />
      ) : null}

      <Box
        sx={{
          display: 'flex',
          gap: 0.5,
          flexWrap: 'wrap',
          ...riseIn(90)
        }}
      >
        {CATEGORY_PRESETS.map((option, i) => (
          <Chip
            key={option.id}
            size="small"
            label={option.label}
            icon={<CategoryIcon presetId={option.id} categories={[]} sx={{ fontSize: 15 }} />}
            onClick={() => onPresetChange?.(option)}
            variant={option.id === preset.id ? 'filled' : 'outlined'}
            color={option.id === preset.id ? 'primary' : 'default'}
            sx={{
              cursor: 'pointer',
              bgcolor: option.id === preset.id ? undefined : 'background.paper',
              ...riseIn(110 + i * 22, 6),
              ...chipInteractive(accent, theme.palette.action.hover),
              ...(option.id === preset.id
                ? { boxShadow: `0 8px 18px -10px ${accent}99` }
                : {})
            }}
          />
        ))}
      </Box>

      <Divider />

      {loading && !places.length ? <SkeletonList rows={compact ? 2 : 4} /> : null}

      {!loading && error && !places.length ? (
        <Notice
          title="Could not reach the Places API"
          action={
            <Button size="small" variant="outlined" startIcon={<RefreshIcon />} onClick={() => reload({ force: true })}>
              Try again
            </Button>
          }
        >
          {error}
        </Notice>
      ) : null}

      {!loading && !error && !places.length ? (
        <Notice
          title={`No ${preset.label.toLowerCase()} found within ${Math.round(radius / 1000)} km`}
          action={
            <Stack direction="row" spacing={1} justifyContent="center" sx={{ flexWrap: 'wrap', rowGap: 1 }}>
              {radius === SEARCH_RADIUS_M ? (
                <Button
                  size="small"
                  variant="outlined"
                  startIcon={<ZoomOutMapIcon />}
                  onClick={() => setRadius(WIDE_RADIUS_M)}
                >
                  Search {Math.round(WIDE_RADIUS_M / 1000)} km instead
                </Button>
              ) : null}
              {preset.id !== 'sights' ? (
                <Button size="small" onClick={() => onPresetChange?.(CATEGORY_PRESETS[CATEGORY_PRESETS.length - 1])}>
                  Show all sights
                </Button>
              ) : null}
              <Button size="small" startIcon={<ArrowBackIcon />} onClick={onBack}>
                Pick another destination
              </Button>
            </Stack>
          }
        >
          Nothing in this category is mapped around {city?.name} yet.
        </Notice>
      ) : null}

      {places.length ? (
        <Box
          sx={{
            display: 'grid',
            gap: 1,
            gridTemplateColumns: sidebar || compact ? '1fr' : { xs: '1fr', sm: '1fr 1fr' },
            '& > *': { minWidth: 0 }
          }}
        >
          {shown.map((place, index) => (
            <AttractionCard
              key={place.id}
              place={place}
              index={index}
              dense={compact || sidebar}
              onOpen={onOpenPlace}
            />
          ))}
        </Box>
      ) : null}

      {compact && places.length > COMPACT_COUNT ? (
        <Button size="small" onClick={onExpand} endIcon={<FullscreenIcon />}>
          See all {places.length} places
        </Button>
      ) : null}

      {budget ? (
        <Typography variant="caption" color="text.secondary">
          API requests used today: {budget.used}/{budget.limit}
          {source === 'cache' || source === 'stale' ? ' · this view was served from cache' : ''}
        </Typography>
      ) : null}
    </Stack>
  );
}
