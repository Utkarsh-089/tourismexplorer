import React from 'react';
import Box from '@mui/material/Box';
import ButtonBase from '@mui/material/ButtonBase';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useTheme } from '@mui/material/styles';
import { CategoryIcon, formatCoords } from './common.jsx';
import { hoverLift, riseIn } from '../animations.js';

/**
 * One attraction: name, category, coordinates and - only when present - a short
 * description. An empty description renders nothing, per the response notes.
 */
export default function AttractionCard({ place, onOpen, dense = false, index }) {
  const theme = useTheme();
  const accent = theme.palette.primary.main;
  return (
    <ButtonBase
      onClick={() => onOpen?.(place)}
      focusRipple
      sx={{
        display: 'block',
        width: '100%',
        // Grid/flex children need this or long names and addresses overflow the card.
        minWidth: 0,
        maxWidth: '100%',
        overflow: 'hidden',
        textAlign: 'left',
        borderRadius: 2.5,
        border: '1px solid',
        borderColor: 'divider',
        bgcolor: 'background.paper',
        backdropFilter: 'blur(6px)',
        p: dense ? 1.25 : 1.6,
        ...riseIn(Math.min((index || 0) * 45, 400)),
        ...hoverLift(accent),
        // Accent rail that grows in on hover
        '&::after': {
          content: '""',
          position: 'absolute',
          left: 0,
          top: '18%',
          width: 3,
          height: 0,
          borderRadius: 3,
          background: `linear-gradient(180deg, ${accent}, ${theme.palette.primary.main}00)`,
          transition: 'height 240ms cubic-bezier(0.22, 1, 0.36, 1)'
        },
        '&:hover::after': { height: '64%' },
        position: 'relative'
      }}
    >
      <Stack direction="row" spacing={1.25} alignItems="flex-start">
        <Box
          sx={{
            mt: 0.25,
            width: 30,
            height: 30,
            flex: '0 0 auto',
            borderRadius: '50%',
            display: 'grid',
            placeItems: 'center',
            background: `linear-gradient(140deg, ${accent}2e, ${accent}0d)`,
            border: '1px solid',
            borderColor: `${accent}33`,
            color: 'primary.main'
          }}
        >
          <CategoryIcon categories={place.categories} />
        </Box>
        <Box sx={{ minWidth: 0, flex: 1 }}>
          <Stack direction="row" spacing={0.75} alignItems="baseline" sx={{ minWidth: 0 }}>
            {Number.isFinite(index) ? (
              <Typography variant="caption" color="text.secondary" sx={{ fontVariantNumeric: 'tabular-nums' }}>
                {index + 1}.
              </Typography>
            ) : null}
            <Typography
              variant="subtitle2"
              sx={{
                minWidth: 0,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap'
              }}
              title={place.name}
            >
              {place.name}
            </Typography>
          </Stack>

          <Stack direction="row" spacing={0.75} alignItems="center" sx={{ mt: 0.4, flexWrap: 'wrap', rowGap: 0.5 }}>
            <Chip
              size="small"
              label={place.categoryLabel || 'Point of interest'}
              sx={{ height: 20, '& .MuiChip-label': { px: 0.75, fontSize: 11 } }}
            />
            <Typography variant="caption" color="text.secondary" sx={{ fontVariantNumeric: 'tabular-nums' }}>
              {formatCoords(place.lat, place.lon)}
            </Typography>
          </Stack>

          {place.description ? (
            <Typography
              variant="body2"
              color="text.secondary"
              sx={{
                mt: 0.6,
                display: '-webkit-box',
                WebkitLineClamp: dense ? 2 : 3,
                WebkitBoxOrient: 'vertical',
                overflow: 'hidden'
              }}
            >
              {place.description}
            </Typography>
          ) : place.address ? (
            <Typography
              variant="caption"
              color="text.secondary"
              sx={{ mt: 0.6, display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
            >
              {place.address}
            </Typography>
          ) : null}
        </Box>
      </Stack>
    </ButtonBase>
  );
}
