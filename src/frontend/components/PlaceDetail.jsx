import React, { useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Divider from '@mui/material/Divider';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import { CategoryIcon, formatCoords, osmLink } from './common.jsx';

/** Detail route for a single attraction - reached from the list, no extra request. */
export default function PlaceDetail({ place, city, onBack, onAskAi }) {
  const [copied, setCopied] = useState(false);
  const [ai, setAi] = useState({ state: 'idle', text: '' });

  const askAi = async () => {
    if (!onAskAi) return;
    setAi({ state: 'loading', text: '' });
    try {
      const context = [
        `Attraction: ${place.name}`,
        `Category: ${place.categoryLabel}`,
        city?.name ? `City: ${city.name}${city.country ? ', ' + city.country : ''}` : '',
        `Coordinates: ${formatCoords(place.lat, place.lon, 5)}`,
        place.address ? `Address: ${place.address}` : '',
        place.description ? `Known description: ${place.description}` : ''
      ]
        .filter(Boolean)
        .join('\n');
      const result = await onAskAi(`Why is ${place.name} worth visiting? Answer in two sentences.`, context);
      const text = String(result?.answer || result || '').trim();
      setAi(text ? { state: 'done', text } : { state: 'error', text: '' });
    } catch {
      setAi({ state: 'error', text: '' });
    }
  };

  const copyCoords = async () => {
    const text = formatCoords(place.lat, place.lon, 6);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  return (
    <Stack spacing={1.5}>
      <Button onClick={onBack} startIcon={<ArrowBackIcon />} size="small" sx={{ alignSelf: 'flex-start' }}>
        {city?.name ? `Back to ${city.name}` : 'Back'}
      </Button>

      <Stack direction="row" spacing={1.25} alignItems="flex-start">
        <Box
          sx={{
            width: 42,
            height: 42,
            flex: '0 0 auto',
            borderRadius: '50%',
            display: 'grid',
            placeItems: 'center',
            bgcolor: 'action.hover',
            color: 'primary.main'
          }}
        >
          <CategoryIcon categories={place.categories} fontSize="medium" />
        </Box>
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="h6" sx={{ lineHeight: 1.25 }}>
            {place.name}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {place.categoryLabel}
            {city?.name ? ` · ${city.name}` : ''}
          </Typography>
        </Box>
      </Stack>

      {place.description ? <Typography variant="body2">{place.description}</Typography> : null}

      {onAskAi ? (
        <Box>
          {ai.state === 'done' ? (
            <Box sx={{ p: 1.25, borderRadius: 2, bgcolor: 'action.hover' }}>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>
                hyperDart AI
              </Typography>
              <Typography variant="body2">{ai.text}</Typography>
            </Box>
          ) : (
            <Button
              size="small"
              variant="text"
              startIcon={<AutoAwesomeIcon />}
              onClick={askAi}
              disabled={ai.state === 'loading'}
            >
              {ai.state === 'loading' ? 'Asking…' : ai.state === 'error' ? 'AI summary unavailable' : 'Why visit?'}
            </Button>
          )}
        </Box>
      ) : null}

      <Divider />

      <Stack spacing={0.75}>
        <Row label="Coordinates">
          <Stack direction="row" spacing={0.5} alignItems="center">
            <Typography variant="body2" sx={{ fontVariantNumeric: 'tabular-nums' }}>
              {formatCoords(place.lat, place.lon, 5)}
            </Typography>
            <Tooltip title={copied ? 'Copied' : 'Copy coordinates'}>
              <IconButton size="small" onClick={copyCoords} aria-label="Copy coordinates">
                <ContentCopyIcon sx={{ fontSize: 15 }} />
              </IconButton>
            </Tooltip>
          </Stack>
        </Row>
        {place.address ? <Row label="Address">{place.address}</Row> : null}
        <Row label="Categories">
          <Stack direction="row" spacing={0.5} sx={{ flexWrap: 'wrap', rowGap: 0.5 }}>
            {place.categories.slice(0, 6).map((c) => (
              <Chip key={c} size="small" label={c} sx={{ height: 20, '& .MuiChip-label': { px: 0.75, fontSize: 10.5 } }} />
            ))}
          </Stack>
        </Row>
      </Stack>

      <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', rowGap: 1 }}>
        <Button
          size="small"
          variant="outlined"
          endIcon={<OpenInNewIcon />}
          href={osmLink(place.lat, place.lon)}
          target="_blank"
          rel="noreferrer noopener"
        >
          Open map
        </Button>
        {place.website ? (
          <Button
            size="small"
            variant="text"
            endIcon={<OpenInNewIcon />}
            href={place.website}
            target="_blank"
            rel="noreferrer noopener"
          >
            Website
          </Button>
        ) : null}
      </Stack>
    </Stack>
  );
}

function Row({ label, children }) {
  return (
    <Stack direction="row" spacing={1} alignItems="flex-start">
      <Typography variant="caption" color="text.secondary" sx={{ width: 84, flex: '0 0 auto', pt: 0.25 }}>
        {label}
      </Typography>
      <Box sx={{ minWidth: 0, flex: 1 }}>
        {typeof children === 'string' ? <Typography variant="body2">{children}</Typography> : children}
      </Box>
    </Stack>
  );
}
