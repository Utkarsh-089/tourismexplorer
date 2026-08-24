import React, { useMemo, useState } from 'react';
import Button from '@mui/material/Button';
import InputAdornment from '@mui/material/InputAdornment';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import MyLocationIcon from '@mui/icons-material/MyLocation';
import SearchIcon from '@mui/icons-material/Search';
import { useTheme } from '@mui/material/styles';
import { distanceKm, slugify } from '../data/cities.js';

/**
 * "Search a city, then press Enter" - our own code, entirely local (no
 * platform round trip unless nothing matches), matched only against the
 * live-verified `cities` list so it never opens a destination with nothing
 * to show. Shared everywhere a destination should be one keystroke away:
 * the home globe and a city's own view (including expanded/fullscreen).
 */
export default function CitySearchBox({
  cities,
  onSelectCity,
  onPlatformSearch = null,
  userLocation = null,
  size = 'small'
}) {
  const theme = useTheme();
  const accent = theme.palette.primary.main;
  const [filter, setFilter] = useState('');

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

  const bestMatch = useMemo(() => {
    const text = filter.trim();
    if (!text) return null;
    const needle = slugify(text);
    const exact = cities.find(
      (city) => slugify(city.name) === needle || (city.aliases || []).some((a) => slugify(a) === needle)
    );
    if (exact) return exact;
    return (
      cities.find(
        (city) =>
          slugify(city.name).includes(needle) ||
          slugify(city.country).includes(needle) ||
          (city.aliases || []).some((a) => slugify(a).includes(needle))
      ) || null
    );
  }, [cities, filter]);

  const submitSearch = (event) => {
    event.preventDefault();
    const text = filter.trim();
    if (!text) return;
    if (bestMatch) {
      onSelectCity?.(bestMatch);
      setFilter('');
      return;
    }
    // Nothing local matched - hand the phrase to the platform search instead.
    onPlatformSearch?.(`things to do in ${text}`);
  };

  return (
    <Stack
      component="form"
      onSubmit={submitSearch}
      direction="row"
      spacing={1}
      alignItems="center"
      sx={{ flexWrap: 'wrap', rowGap: 1 }}
    >
      <TextField
        size={size}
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
        <Button size={size} variant="outlined" startIcon={<MyLocationIcon />} onClick={() => onSelectCity?.(near.city)}>
          Near me: {near.city.name}
        </Button>
      ) : null}
    </Stack>
  );
}
