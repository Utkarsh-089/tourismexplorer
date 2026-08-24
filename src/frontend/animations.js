/**
 * Motion + surface primitives.
 *
 * Pure CSS (emotion keyframes inside `sx`), so there is no animation library in
 * the bundle and nothing runs on the JS thread. Every entrance and hover here is
 * disabled under `prefers-reduced-motion`.
 */

const REDUCE = '@media (prefers-reduced-motion: reduce)';

/** Fade + rise entrance, optionally staggered by list index. */
export const riseIn = (delayMs = 0, distance = 10) => ({
  '@keyframes hdRiseIn': {
    from: { opacity: 0, transform: `translate3d(0, ${distance}px, 0)` },
    to: { opacity: 1, transform: 'translate3d(0, 0, 0)' }
  },
  opacity: 0,
  animation: `hdRiseIn 460ms cubic-bezier(0.22, 1, 0.36, 1) ${delayMs}ms forwards`,
  [REDUCE]: { animation: 'none', opacity: 1, transform: 'none' }
});

/** Soft scale-in for hero elements. */
export const popIn = (delayMs = 0) => ({
  '@keyframes hdPopIn': {
    from: { opacity: 0, transform: 'scale(0.965)' },
    to: { opacity: 1, transform: 'scale(1)' }
  },
  opacity: 0,
  animation: `hdPopIn 520ms cubic-bezier(0.22, 1, 0.36, 1) ${delayMs}ms forwards`,
  [REDUCE]: { animation: 'none', opacity: 1, transform: 'none' }
});

/** Slow breathing glow behind the globe. */
export const auraPulse = {
  '@keyframes hdAura': {
    '0%, 100%': { opacity: 0.55, transform: 'scale(1)' },
    '50%': { opacity: 0.9, transform: 'scale(1.06)' }
  },
  animation: 'hdAura 7s ease-in-out infinite',
  [REDUCE]: { animation: 'none' }
};

/** Sweeping sheen, used on the loading skeletons. */
export const shimmer = {
  '@keyframes hdShimmer': {
    from: { backgroundPosition: '-160% 0' },
    to: { backgroundPosition: '260% 0' }
  },
  animation: 'hdShimmer 1.5s linear infinite',
  [REDUCE]: { animation: 'none' }
};

/** Animated gradient for the hero wordmark. */
export const gradientText = (from, to) => ({
  '@keyframes hdShift': {
    '0%, 100%': { backgroundPosition: '0% 50%' },
    '50%': { backgroundPosition: '100% 50%' }
  },
  background: `linear-gradient(100deg, ${from}, ${to}, ${from})`,
  backgroundSize: '220% 100%',
  WebkitBackgroundClip: 'text',
  backgroundClip: 'text',
  color: 'transparent',
  animation: 'hdShift 9s ease-in-out infinite',
  [REDUCE]: { animation: 'none' }
});

/** Card hover: lift, brighten border, deepen shadow. */
export const hoverLift = (accent) => ({
  transition:
    'transform 220ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 220ms ease, border-color 220ms ease, background-color 220ms ease',
  '&:hover': {
    transform: 'translateY(-3px)',
    borderColor: accent,
    boxShadow: `0 12px 28px -14px ${accent}66, 0 2px 10px -6px rgba(0,0,0,0.35)`
  },
  '&:active': { transform: 'translateY(-1px)' },
  '&:focus-visible': { outline: `2px solid ${accent}`, outlineOffset: 2 },
  [REDUCE]: { transition: 'none', '&:hover': { transform: 'none' } }
});

/** Pill that grows slightly and tints on hover. */
export const chipInteractive = (accent, soft) => ({
  transition: 'transform 180ms ease, background-color 180ms ease, border-color 180ms ease',
  '&:hover': { transform: 'translateY(-1px)', backgroundColor: soft, borderColor: accent },
  [REDUCE]: { transition: 'none', '&:hover': { transform: 'none' } }
});
