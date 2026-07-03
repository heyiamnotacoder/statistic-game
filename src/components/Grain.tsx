import Box from '@mui/material/Box'

// One tiled feTurbulence noise tile as a data URL — costs nothing at 60fps,
// unlike a live SVG filter over a large element.
const TILE = `url("data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns='http://www.w3.org/2000/svg' width='180' height='180'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='2' stitchTiles='stitch'/><feColorMatrix type='saturate' values='0'/></filter><rect width='100%' height='100%' filter='url(%23n)' opacity='1'/></svg>`.replace(
    /%23/g,
    '#',
  ),
)}")`

/**
 * The noisy-granular texture: film grain overlaying whatever it sits inside.
 * Parent needs position: relative (and border-radius is inherited).
 */
export default function Grain({
  opacity = 0.07,
  blend = 'overlay',
}: {
  opacity?: number
  blend?: 'overlay' | 'soft-light' | 'screen'
}) {
  return (
    <Box
      aria-hidden
      sx={{
        position: 'absolute',
        inset: 0,
        backgroundImage: TILE,
        backgroundRepeat: 'repeat',
        opacity,
        mixBlendMode: blend,
        pointerEvents: 'none',
        borderRadius: 'inherit',
        zIndex: 1,
      }}
    />
  )
}
