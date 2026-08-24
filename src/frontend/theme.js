import { createTheme } from '@mui/material/styles';

/**
 * UIOptions.themeName is one of light | dark | lightsOut (see the UIOptions doc).
 * The component owns its own palette so it reads correctly in all three, plus a
 * matching canvas palette for the globe.
 */

const SURFACES = {
  light: {
    mode: 'light',
    background: '#f4f7fb',
    // Layered wash behind the whole component - keeps flat cards from looking flat.
    backdrop:
      'radial-gradient(120% 90% at 8% -10%, rgba(45,212,191,0.16) 0%, rgba(244,247,251,0) 55%), radial-gradient(90% 80% at 100% 0%, rgba(56,132,255,0.14) 0%, rgba(244,247,251,0) 60%), linear-gradient(180deg, #f7fafd 0%, #eef3f9 100%)',
    paper: 'rgba(255, 255, 255, 0.86)',
    paperSolid: '#ffffff',
    border: 'rgba(16, 32, 56, 0.10)',
    borderStrong: 'rgba(16, 32, 56, 0.16)',
    text: '#0d1726',
    muted: '#586a82',
    accent: '#0d9488',
    accentAlt: '#2563eb',
    accentSoft: 'rgba(13, 148, 136, 0.10)',
    shadow: '0 18px 40px -28px rgba(15, 35, 70, 0.45)'
  },
  dark: {
    mode: 'dark',
    background: '#0c131f',
    backdrop:
      'radial-gradient(120% 90% at 6% -12%, rgba(45,212,191,0.16) 0%, rgba(12,19,31,0) 55%), radial-gradient(90% 80% at 100% 0%, rgba(59,130,246,0.18) 0%, rgba(12,19,31,0) 60%), linear-gradient(180deg, #101a29 0%, #0a111c 100%)',
    paper: 'rgba(23, 33, 48, 0.78)',
    paperSolid: '#151e2c',
    border: 'rgba(255, 255, 255, 0.10)',
    borderStrong: 'rgba(255, 255, 255, 0.18)',
    text: '#e9eef7',
    muted: '#9db0c8',
    accent: '#5eead4',
    accentAlt: '#60a5fa',
    accentSoft: 'rgba(94, 234, 212, 0.12)',
    shadow: '0 22px 46px -30px rgba(0, 0, 0, 0.85)'
  },
  lightsOut: {
    mode: 'dark',
    background: '#000000',
    backdrop:
      'radial-gradient(120% 90% at 6% -12%, rgba(125,211,252,0.14) 0%, rgba(0,0,0,0) 52%), radial-gradient(90% 80% at 100% 0%, rgba(56,189,248,0.10) 0%, rgba(0,0,0,0) 58%), #000000',
    paper: 'rgba(10, 15, 22, 0.82)',
    paperSolid: '#080c12',
    border: 'rgba(255, 255, 255, 0.14)',
    borderStrong: 'rgba(255, 255, 255, 0.24)',
    text: '#f2f5fa',
    muted: '#93a6bd',
    accent: '#7dd3fc',
    accentAlt: '#a78bfa',
    accentSoft: 'rgba(125, 211, 252, 0.12)',
    shadow: '0 22px 46px -30px rgba(0, 0, 0, 1)'
  }
};

export function surfaceFor(themeName) {
  return SURFACES[themeName] || SURFACES.light;
}

export function buildTheme(themeName) {
  const s = surfaceFor(themeName);
  return createTheme({
    palette: {
      mode: s.mode,
      primary: { main: s.accent, contrastText: s.mode === 'dark' ? '#04131b' : '#ffffff' },
      background: { default: s.background, paper: s.paper },
      text: { primary: s.text, secondary: s.muted },
      divider: s.border
    },
    shape: { borderRadius: 16 },
    typography: {
      fontFamily:
        '"Inter","Segoe UI",system-ui,-apple-system,"Helvetica Neue",Arial,sans-serif',
      h6: { fontWeight: 700, letterSpacing: -0.2 },
      subtitle2: { fontWeight: 600 },
      body2: { lineHeight: 1.5 }
    },
    components: {
      MuiButtonBase: { defaultProps: { disableRipple: false } },
      MuiChip: { styleOverrides: { root: { fontWeight: 600, letterSpacing: 0.1 } } },
      MuiButton: { styleOverrides: { root: { textTransform: 'none', fontWeight: 600, borderRadius: 999 } } },
      MuiTooltip: { defaultProps: { arrow: true } }
    }
  });
}

/** Colours the globe canvas draws with. */
export function globePalette(themeName) {
  const s = surfaceFor(themeName);
  const dark = s.mode === 'dark';
  return {
    space: 'transparent',
    oceanTop: dark ? '#1e4470' : '#d8ebff',
    oceanMid: dark ? '#123055' : '#a6cdf0',
    oceanBottom: dark ? '#050c17' : '#6d9fd4',
    land: dark ? '#2c7a63' : '#93cfa8',
    landHigh: dark ? '#3f9d7c' : '#b6e2c1',
    landEdge: dark ? '#63c2a0' : '#4a8f6b',
    graticule: dark ? 'rgba(255,255,255,0.10)' : 'rgba(12,38,68,0.12)',
    limb: dark ? 'rgba(148,226,255,0.62)' : 'rgba(24,74,124,0.42)',
    glow: dark ? 'rgba(96,190,255,0.34)' : 'rgba(72,140,206,0.30)',
    glowOuter: dark ? 'rgba(94,234,212,0.16)' : 'rgba(45,212,191,0.18)',
    star: dark ? 'rgba(255,255,255,0.75)' : 'rgba(255,255,255,0)',
    marker: dark ? '#fbbf24' : '#e0562d',
    markerCore: '#ffffff',
    markerSelected: dark ? '#5eead4' : '#0f766e',
    label: s.text,
    labelBg: dark ? 'rgba(8,15,25,0.78)' : 'rgba(255,255,255,0.86)',
    shadow: dark ? 'rgba(0,0,0,0.55)' : 'rgba(20,45,80,0.28)'
  };
}
