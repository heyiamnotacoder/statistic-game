import { createTheme, lighten } from '@mui/material/styles'

/** Chart color roles — validated for CVD separation + contrast on the dark surface. */
export const chart = {
  series: ['#9C7DF0', '#E05C45', '#2FA894', '#B5842E'] as const,
  violet: '#9C7DF0',
  coral: '#E05C45',
  teal: '#2FA894',
  gold: '#B5842E',
  /** PK/PD green curve series — deeper than the neon accent, validated on the dark surface. */
  lime: '#2FB865',
  limeSoft: 'rgba(47, 184, 101, 0.22)',
  violetSoft: 'rgba(156, 125, 240, 0.22)',
  coralSoft: 'rgba(224, 92, 69, 0.22)',
  tealSoft: 'rgba(47, 168, 148, 0.22)',
  goldSoft: 'rgba(181, 132, 46, 0.22)',
  grid: 'rgba(208, 188, 255, 0.08)',
  axis: 'rgba(208, 188, 255, 0.28)',
  label: '#A6A0AE',
  ink: '#E6E1E9',
  neutral: 'rgba(208, 188, 255, 0.16)',
}

/** m3.material.io dark surfaces: near-black page, tonal container cards. */
export const surfaces = {
  base: '#0A0A0C',
  panel: '#1D1C21',
  raised: '#28262E',
  outline: 'rgba(202, 196, 208, 0.12)',
}

/** M3 dark-baseline tonal containers — the colored bento blocks. */
export const containers = {
  primary: { bg: '#4F378B', on: '#EADDFF' },
  secondary: { bg: '#4A4458', on: '#E8DEF8' },
  tertiary: { bg: '#633B48', on: '#FFD8E4' },
  peach: { bg: '#7A4234', on: '#FFDBD1' },
  teal: { bg: '#37514A', on: '#BFEDE0' },
}

/** Dark-green tonal containers for the PK/PD domain — the neon-green identity. */
export const pkContainers = {
  foundations: { bg: '#123524', on: '#7DE8A0' },
  absorption: { bg: '#16382A', on: '#9CEAB8' },
  dosing: { bg: '#1D3A1F', on: '#C4F0A0' },
  advanced: { bg: '#123531', on: '#8FEAD0' },
  pd: { bg: '#173824', on: '#96EDAE' },
}

const TRACK = 'rgba(208, 188, 255, 0.22)'

/**
 * Build a domain theme. `primaryMain` greens (or lavenders) every MUI `primary`
 * surface — buttons, selected toggles, header pills, slider defaults — so a whole
 * domain retints without per-file edits. `primaryContrast` is the ink on filled
 * primary surfaces.
 */
export function makeTheme(primaryMain: string, primaryContrast: string) {
  const primaryHover = lighten(primaryMain, 0.14)
  return createTheme({
  palette: {
    mode: 'dark',
    background: { default: surfaces.base, paper: surfaces.panel },
    primary: { main: primaryMain, contrastText: primaryContrast },
    secondary: { main: '#FFB4A1', contrastText: '#55150B' },
    text: { primary: '#E6E1E9', secondary: '#A6A0AE' },
    divider: surfaces.outline,
  },
  shape: { borderRadius: 20 },
  typography: {
    fontFamily: '"Figtree", "Roboto", system-ui, sans-serif',
    h1: { fontWeight: 500, letterSpacing: '-0.02em' },
    h2: { fontWeight: 500, letterSpacing: '-0.015em' },
    h3: { fontWeight: 500, letterSpacing: '-0.01em' },
    h4: { fontWeight: 500, letterSpacing: '-0.01em' },
    h5: { fontWeight: 500 },
    h6: { fontWeight: 500 },
    button: { textTransform: 'none', fontWeight: 600, letterSpacing: 0 },
    overline: { letterSpacing: '0.12em', fontWeight: 600 },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: { backgroundColor: surfaces.base },
        '@media (prefers-reduced-motion: reduce)': {
          '*, *::before, *::after': {
            animationDuration: '0.01ms !important',
            animationIterationCount: '1 !important',
            transitionDuration: '0.01ms !important',
          },
        },
      },
    },
    // Pixel-style M3 buttons: pill at rest, shape-morph squish on press
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 999,
          paddingInline: 24,
          paddingBlock: 12,
          transition: 'border-radius 200ms ease, transform 150ms ease, background-color 150ms ease',
          '&:active': { borderRadius: 14, transform: 'scale(0.97)' },
        },
        contained: {
          boxShadow: 'none',
          '&:hover': { boxShadow: 'none', backgroundColor: primaryHover },
        },
        // "outlined" is repurposed as the M3 tonal button
        outlined: {
          border: 'none',
          backgroundColor: containers.secondary.bg,
          color: containers.secondary.on,
          '&:hover': { border: 'none', backgroundColor: '#5A5368' },
        },
      },
    },
    // rounded-square tonal icon buttons, like the m3.material.io search chip
    MuiIconButton: {
      styleOverrides: {
        root: {
          borderRadius: 14,
          backgroundColor: 'rgba(208, 188, 255, 0.08)',
          width: 42,
          height: 42,
          transition: 'border-radius 200ms ease, background-color 150ms ease',
          '&:hover': { backgroundColor: 'rgba(208, 188, 255, 0.16)', borderRadius: 999 },
        },
      },
    },
    MuiChip: {
      styleOverrides: { root: { fontWeight: 600 } },
    },
    // Android-16 expressive slider: thick track, thin bar handle in a track gap, end-stop dot
    MuiSlider: {
      styleOverrides: {
        root: { height: 16, padding: '16px 0' },
        rail: {
          height: 16,
          borderRadius: 8,
          backgroundColor: TRACK,
          opacity: 1,
          '&::after': {
            content: '""',
            position: 'absolute',
            right: 7,
            top: '50%',
            transform: 'translateY(-50%)',
            width: 4,
            height: 4,
            borderRadius: '50%',
            backgroundColor: primaryMain,
          },
        },
        track: { height: 16, borderRadius: 8, border: 'none' },
        thumb: {
          width: 5,
          height: 42,
          borderRadius: 3,
          backgroundColor: primaryMain,
          border: `6px solid ${surfaces.panel}`,
          boxSizing: 'content-box',
          transition: 'height 150ms ease',
          '&:hover, &.Mui-focusVisible': {
            boxShadow: 'none',
            height: 46,
          },
          '&.Mui-active': { boxShadow: 'none', height: 48 },
          '&::before': { boxShadow: 'none' },
        },
        valueLabel: {
          backgroundColor: surfaces.raised,
          borderRadius: 12,
          fontFamily: '"DM Mono", monospace',
        },
      },
    },
    // Android connected button group: gapped tonal segments, selected goes pill + filled
    MuiToggleButtonGroup: {
      styleOverrides: {
        root: {
          backgroundColor: 'transparent',
          borderRadius: 999,
          padding: 0,
          gap: 3,
        },
      },
    },
    MuiToggleButton: {
      styleOverrides: {
        root: {
          border: 'none',
          borderRadius: '12px !important',
          textTransform: 'none',
          fontWeight: 600,
          paddingInline: 18,
          paddingBlock: 10,
          color: '#CAC4D0',
          backgroundColor: 'rgba(208, 188, 255, 0.08)',
          transition: 'border-radius 250ms ease, background-color 150ms ease',
          '&:first-of-type': { borderTopLeftRadius: '999px !important', borderBottomLeftRadius: '999px !important' },
          '&:last-of-type': { borderTopRightRadius: '999px !important', borderBottomRightRadius: '999px !important' },
          '&:hover': { backgroundColor: 'rgba(208, 188, 255, 0.16)' },
          '&.Mui-selected': {
            borderRadius: '999px !important',
            backgroundColor: primaryMain,
            color: primaryContrast,
            '&:hover': { backgroundColor: primaryHover },
          },
        },
      },
    },
    MuiTooltip: {
      styleOverrides: {
        tooltip: {
          backgroundColor: surfaces.raised,
          borderRadius: 12,
          fontSize: 12,
        },
      },
    },
    MuiSwitch: {
      styleOverrides: {
        root: { padding: 8 },
        track: { borderRadius: 12, backgroundColor: TRACK, opacity: 1 },
      },
    },
  },
  })
}

/** Biostatistics — the default lavender identity. */
const theme = makeTheme('#D0BCFF', '#381E72')
/** PK/PD — the neon-green identity (bright accent for chrome, deep contrast ink). */
export const pkTheme = makeTheme('#4EF07A', '#04250F')

export default theme
