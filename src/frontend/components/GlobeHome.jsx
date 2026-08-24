import React, { useMemo, useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import InputAdornment from '@mui/material/InputAdornment';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import MyLocationIcon from '@mui/icons-material/MyLocation';
import PublicIcon from '@mui/icons-material/Public';
import SearchIcon from '@mui/icons-material/Search';
import { useTheme } from '@mui/material/styles';
import Globe3D from './Globe3D.jsx';
import { auraPulse, chipInteractive, gradientText, popIn, riseIn } from '../animations.js';
import { REGIONS, distanceKm, slugify } from '../data/cities.js';

/**
 * Home screen: the 3D globe plus a keyboard-reachable destination list.
 *
 * `cities` is the live-verified subset of the curated list (see
 * `hooks/useVerifiedCities.js`) - every marker on the globe has already been
 * confirmed to have real Geoapify attractions behind it, not just a
 * hardcoded coordinate. Browsing itself still costs zero extra requests: the
 * verification pass runs once, in the background, up front.
 */
export default function GlobeHome({
  palette,
  cities,
  verifying = false,
  verifiedCount = 0,
  verifiedTotal = 0,
  onSelectCity,
  highlightSlug = null,
  userLocation = null,
  compact = false,
  globeHeight,
  onPlatformSearch = null
}) {
  const theme = useTheme();
  const accent = theme.palette.primary.main;
  const [region, setRegion] = useState('All');
  const [filter, setFilter] = useState('');

  const visible = useMemo(() => {
    const needle = slugify(filter);
    return cities.filter((city) => {
      if (region !== 'All' && city.region !== region) return false;
      if (!needle) return true;
      return (
        slugify(city.name).includes(needle) ||
        slugify(city.country).includes(needle) ||
        (city.aliases || []).some((a) => slugify(a).includes(needle))
      );
    });
  }, [cities, region, filter]);

  // Nearest verified city only - no point suggesting "near me" a destination
  // that turned out to have no live attractions.
  const near = useMemo(() => {
    if (!userLocation) return null;
    let best = null;
    let bestDist = Infinity;
    for (const city of cities) {
      const d = distanceKm(userLocation, city);
      if (d < bestDist) {
        bestDist = d;
        best = city;
      }
    }
    return best ? { city: best, distanceKm: bestDist } : null;
  }, [cities, userLocation]);

  // Enter opens the best match, restricted to verified cities - typing a name
  // that turned out to have no live data falls through to the platform search
  // instead of opening a destination with nothing to show.
  const bestMatch = filter.trim()
    ? cities.find((city) => {
        const needle = slugify(filter);
        return slugify(city.name) === needle || (city.aliases || []).some((a) => slugify(a) === needle);
      }) || visible[0] || null
    : null;
  const submitSearch = (event) => {
    event.preventDefault();
    const text = filter.trim();
    if (!text) return;
    if (bestMatch) {
      onSelectCity?.(bestMatch);
      return;
    }
    // Nothing local matched - hand the phrase to the platform search instead.
    onPlatformSearch?.(`things to do in ${text}`);
  };

  return (
    <Stack spacing={1.5}>
      <Box sx={riseIn(0)}>
        <Stack direction="row" spacing={0.75} alignItems="center">
          <PublicIcon fontSize="small" sx={{ color: accent }} />
          <Typography
            variant="h6"
            sx={{ fontSize: compact ? 18 : 22, ...gradientText(theme.palette.text.primary, accent) }}
          >
            Explore attractions anywhere
          </Typography>
        </Stack>
        <Typography variant="body2" color="text.secondary">
          Spin the globe and pick a destination, or search a city by name.
        </Typography>
      </Box>

      <Box
        sx={{
          position: 'relative',
          borderRadius: 4,
          border: '1px solid',
          borderColor: 'divider',
          overflow: 'hidden',
          background: `linear-gradient(140deg, ${accent}12 0%, ${theme.palette.background.paper} 40%, ${accent}0d 100%)`,
          backdropFilter: 'blur(8px)',
          boxShadow: theme.palette.mode === 'dark'
            ? '0 26px 60px -34px rgba(0,0,0,0.9)'
            : '0 26px 60px -36px rgba(15,35,70,0.45)',
          ...popIn(60),
          // Breathing aura behind the planet
          '&::before': {
            content: '""',
            position: 'absolute',
            left: '50%',
            top: '44%',
            width: '62%',
            aspectRatio: '1',
            transform: 'translate(-50%, -50%)',
            borderRadius: '50%',
            background: `radial-gradient(circle, ${accent}2b 0%, transparent 68%)`,
            filter: 'blur(18px)',
            pointerEvents: 'none',
            zIndex: 0,
            ...auraPulse
          },
          '& > *': { position: 'relative', zIndex: 1 }
        }}
      >
        <Globe3D
          cities={cities}
          palette={palette}
          highlightSlug={highlightSlug}
          onSelect={onSelectCity}
          height={globeHeight || (compact ? 210 : 320)}
        />
        <Box sx={{ px: 1.25, py: 0.75, borderTop: '1px solid', borderColor: 'divider' }}>
          <Typography variant="caption" color="text.secondary">
            Drag to spin · scroll to zoom · tap a marker to open a destination
            {verifying ? ` · confirming live data (${verifiedCount}/${verifiedTotal})` : ''}
          </Typography>
        </Box>
      </Box>

      <Stack
        component="form"
        onSubmit={submitSearch}
        direction="row"
        spacing={1}
        alignItems="center"
        sx={{ flexWrap: 'wrap', rowGap: 1, ...riseIn(140) }}
      >
        <TextField
          size="small"
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
          placeholder="Search a city, then press Enter"
          helperText={
            filter.trim()
              ? bestMatch
                ? `Enter opens ${bestMatch.name}, ${bestMatch.country}`
                : onPlatformSearch
                  ? `Enter searches hyperDart for "things to do in ${filter.trim()}"`
                  : 'No destination in the list matches that name'
              : ' '
          }
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon fontSize="small" />
                </InputAdornment>
              )
            }
          }}
          sx={{
            flex: '1 1 160px',
            minWidth: 140,
            '& .MuiOutlinedInput-root': {
              borderRadius: 999,
              bgcolor: 'background.paper',
              transition: 'box-shadow 200ms ease',
              '&.Mui-focused': { boxShadow: `0 0 0 3px ${accent}33` }
            }
          }}
        />
        {near ? (
          <Button
            size="small"
            variant="outlined"
            startIcon={<MyLocationIcon />}
            onClick={() => onSelectCity?.(near.city)}
          >
            Near me: {near.city.name}
          </Button>
        ) : null}
      </Stack>

      <ToggleButtonGroup
        size="small"
        exclusive
        value={region}
        onChange={(_event, value) => value && setRegion(value)}
        sx={{
          flexWrap: 'wrap',
          gap: 0.5,
          ...riseIn(180),
          '& .MuiToggleButton-root': {
            border: '1px solid',
            borderColor: 'divider',
            borderRadius: '999px !important',
            px: 1.5,
            py: 0.3,
            fontSize: 12,
            textTransform: 'none',
            transition: 'background-color 180ms ease, color 180ms ease, transform 180ms ease',
            '&:hover': { transform: 'translateY(-1px)' },
            '&.Mui-selected': {
              background: `linear-gradient(135deg, ${accent}, ${theme.palette.secondary?.main || accent})`,
              color: theme.palette.primary.contrastText,
              '&:hover': { background: `linear-gradient(135deg, ${accent}, ${accent})` }
            }
          }
        }}
      >
        <ToggleButton value="All">All</ToggleButton>
        {REGIONS.map((r) => (
          <ToggleButton key={r} value={r}>
            {r}
          </ToggleButton>
        ))}
      </ToggleButtonGroup>

      <Box
        sx={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 0.75
        }}
      >
        {visible.map((city, i) => (
          <Chip
            key={city.slug}
            label={city.name}
            onClick={() => onSelectCity?.(city)}
            variant={city.slug === highlightSlug ? 'filled' : 'outlined'}
            color={city.slug === highlightSlug ? 'primary' : 'default'}
            title={`${city.name}, ${city.country} - ${city.blurb}`}
            sx={{
              cursor: 'pointer',
              bgcolor: city.slug === highlightSlug ? undefined : 'background.paper',
              ...riseIn(200 + Math.min(i * 18, 380), 6),
              ...chipInteractive(accent, theme.palette.action.hover)
            }}
          />
        ))}
        {!visible.length ? (
          <Stack spacing={1} sx={{ py: 0.5 }}>
            <Typography variant="body2" color="text.secondary">
              No destination in the list matches "{filter}".
            </Typography>
            {onPlatformSearch ? (
              <Button
                size="small"
                variant="outlined"
                startIcon={<SearchIcon />}
                onClick={() => onPlatformSearch(`things to do in ${filter.trim()}`)}
                sx={{ alignSelf: 'flex-start' }}
              >
                Search hyperDart for "things to do in {filter.trim()}"
              </Button>
            ) : null}
          </Stack>
        ) : null}
      </Box>
    </Stack>
  );
}
