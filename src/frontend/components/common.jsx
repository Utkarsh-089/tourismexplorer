import React from 'react';
import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Skeleton from '@mui/material/Skeleton';
import Stack from '@mui/material/Stack';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import AttractionsIcon from '@mui/icons-material/Attractions';
import CastleIcon from '@mui/icons-material/Castle';
import ChurchIcon from '@mui/icons-material/Church';
import CloudOffIcon from '@mui/icons-material/CloudOff';
import LandscapeIcon from '@mui/icons-material/Landscape';
import LocalActivityIcon from '@mui/icons-material/LocalActivity';
import MuseumIcon from '@mui/icons-material/Museum';
import ParkIcon from '@mui/icons-material/Park';
import PhotoCameraIcon from '@mui/icons-material/PhotoCamera';
import PlaceIcon from '@mui/icons-material/Place';
import TheatersIcon from '@mui/icons-material/Theaters';
import BoltIcon from '@mui/icons-material/Bolt';
import LayersIcon from '@mui/icons-material/Layers';
import { riseIn } from '../animations.js';

/** Icon per category preset / per place category. */
export function CategoryIcon({ categories = [], presetId, fontSize = 'small', ...rest }) {
  const list = categories.map(String);
  const has = (prefix) => list.some((c) => c === prefix || c.startsWith(prefix + '.'));
  const props = { fontSize, ...rest };
  if (presetId === 'museums' || has('entertainment.museum')) return <MuseumIcon {...props} />;
  if (presetId === 'art' || has('entertainment.culture')) return <TheatersIcon {...props} />;
  if (presetId === 'religious' || has('tourism.sights.place_of_worship') || has('tourism.sights.monastery'))
    return <ChurchIcon {...props} />;
  if (presetId === 'historic' || has('tourism.sights.castle') || has('tourism.sights.fort') || has('heritage'))
    return <CastleIcon {...props} />;
  if (presetId === 'parks' || has('leisure.park')) return <ParkIcon {...props} />;
  if (presetId === 'viewpoints' || has('tourism.attraction.viewpoint') || has('natural'))
    return <LandscapeIcon {...props} />;
  if (presetId === 'family' || has('entertainment.zoo') || has('entertainment.theme_park'))
    return <LocalActivityIcon {...props} />;
  if (presetId === 'monuments' || has('tourism.sights.memorial') || has('tourism.sights.tower'))
    return <PhotoCameraIcon {...props} />;
  if (has('tourism')) return <AttractionsIcon {...props} />;
  return <PlaceIcon {...props} />;
}

const SOURCE_COPY = {
  network: { label: 'Live', help: 'Fetched from the Geoapify Places API just now.' },
  cache: { label: 'Cached', help: 'Served from this browser cache - no API request was made.' },
  stale: { label: 'Saved copy', help: 'Served from an older cached response to protect the daily API budget.' },
  empty: { label: 'No results', help: 'The API returned no attractions for this area.' },
  error: { label: 'Offline', help: 'No live data could be fetched, and nothing was cached for this view.' }
};

/** Tiny provenance badge: says whether a request was actually spent. */
export function SourceBadge({ source, ageMs, budget, reason }) {
  if (!source) return null;
  const copy = SOURCE_COPY[source] || SOURCE_COPY.network;
  const age = ageMs ? formatAge(ageMs) : null;
  const parts = [copy.help];
  if (age) parts.push(`Stored ${age} ago.`);
  if (reason === 'no-api-key') parts.push('No VITE_GEOAPIFY_API_KEY configured.');
  if (reason === 'budget-exhausted') parts.push('Daily request budget reached.');
  if (budget) parts.push(`Requests used today: ${budget.used}/${budget.limit}.`);
  const icon =
    source === 'network' ? <BoltIcon sx={{ fontSize: 14 }} /> :
    source === 'error' ? <CloudOffIcon sx={{ fontSize: 14 }} /> :
    <LayersIcon sx={{ fontSize: 14 }} />;
  return (
    <Tooltip title={parts.join(' ')}>
      <Chip
        size="small"
        icon={icon}
        label={copy.label}
        variant="outlined"
        sx={{ height: 22, '& .MuiChip-label': { px: 0.75, fontSize: 11 } }}
      />
    </Tooltip>
  );
}

export function formatAge(ms) {
  const minutes = Math.round(ms / 60000);
  if (minutes < 1) return 'moments';
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h`;
  return `${Math.round(hours / 24)} d`;
}

export function SkeletonList({ rows = 4 }) {
  return (
    <Stack spacing={1.25} aria-busy="true" aria-live="polite">
      {Array.from({ length: rows }).map((_, i) => (
        <Box
          key={i}
          sx={{
            p: 1.5,
            borderRadius: 2.5,
            border: '1px solid',
            borderColor: 'divider',
            bgcolor: 'background.paper',
            ...riseIn(i * 70, 6)
          }}
        >
          <Skeleton width="55%" height={20} />
          <Skeleton width="30%" height={16} />
          <Skeleton width="90%" height={14} />
        </Box>
      ))}
    </Stack>
  );
}

export function Notice({ icon, title, children, action }) {
  return (
    <Box
      sx={{
        p: 2.5,
        borderRadius: 3,
        border: '1px dashed',
        borderColor: 'divider',
        bgcolor: 'background.paper',
        textAlign: 'center',
        ...riseIn(0)
      }}
    >
      {icon ? <Box sx={{ mb: 0.5, color: 'text.secondary' }}>{icon}</Box> : null}
      <Typography variant="subtitle2" sx={{ mb: 0.5 }}>
        {title}
      </Typography>
      {children ? (
        <Typography variant="body2" color="text.secondary" sx={{ mb: action ? 1.5 : 0 }}>
          {children}
        </Typography>
      ) : null}
      {action}
    </Box>
  );
}

/** "40.7128, -74.0060" - the coordinate pair the brief asks to display. */
export function formatCoords(lat, lon, digits = 4) {
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return '';
  return `${lat.toFixed(digits)}, ${lon.toFixed(digits)}`;
}

export function osmLink(lat, lon) {
  return `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=17/${lat}/${lon}`;
}
