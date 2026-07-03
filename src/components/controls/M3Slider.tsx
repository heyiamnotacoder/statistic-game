import { useState } from 'react'
import Box from '@mui/material/Box'
import Slider from '@mui/material/Slider'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import { useSize } from '../viz/Chart'

export type Emphasis = 'primary' | 'secondary' | 'tertiary'

// Compressed from the M3 spec (XS/S/M) to fit the instrument panels while
// keeping the proportions: track height, handle height, track radius, stop dot.
const SIZES: Record<Emphasis, { track: number; handle: number; radius: number; stop: number; gap: number; row: number }> = {
  primary: { track: 22, handle: 40, radius: 11, stop: 3, gap: 11, row: 44 },
  secondary: { track: 14, handle: 30, radius: 7, stop: 2.4, gap: 9, row: 34 },
  tertiary: { track: 8, handle: 22, radius: 5, stop: 2, gap: 8, row: 26 },
}

const INACTIVE = '#49454F' // ≥3:1 on the #1D1C21 panel (M3 secondary-container role)
const STOP = '#CAC4D0'

/**
 * Straight M3-spec slider. Track thickness encodes importance (emphasis), the
 * inactive track is high-contrast with a stop-indicator dot, and a light
 * "inverse-surface" value pill appears above the handle while dragging.
 * An invisible MUI Slider underneath carries interaction + keyboard a11y.
 */
export default function M3Slider({
  value,
  onChange,
  min,
  max,
  step = 1,
  disabled = false,
  color = '#D0BCFF',
  emphasis = 'secondary',
  format = (v: number) => String(v),
  surface = '#1D1C21',
  ariaLabel,
}: {
  value: number
  onChange: (v: number) => void
  min: number
  max: number
  step?: number
  disabled?: boolean
  color?: string
  emphasis?: Emphasis
  format?: (v: number) => string
  surface?: string
  ariaLabel: string
}) {
  const [ref, size] = useSize<HTMLDivElement>()
  const reduce = useReducedMotion()
  const [active, setActive] = useState(false)

  const s = SIZES[emphasis]
  const H = s.row
  const MID = H / 2
  const W = size.width || 200
  const handleW = emphasis === 'tertiary' ? 4 : 5
  // Inset the track a few px so the handle bar stays fully on-track (and clear
  // of the value text) at the extremes instead of being clipped at x=0.
  const pad = handleW / 2 + 2
  const usableW = Math.max(1, W - pad * 2)
  const frac = Math.max(0, Math.min(1, (value - min) / (max - min)))
  const hx = pad + frac * usableW
  const activeEnd = Math.max(0, hx - s.gap)
  const inactiveStart = Math.min(hx + s.gap, W)
  const bubbleX = Math.max(26, Math.min(W - 26, hx))

  return (
    <Box
      ref={ref}
      sx={{
        position: 'relative',
        width: '100%',
        height: H,
        opacity: disabled ? 0.45 : 1,
        '&:focus-within .m3-handle': { filter: `drop-shadow(0 0 4px ${color})` },
      }}
    >
      {/* value bubble on drag */}
      <AnimatePresence>
        {active && (
          <motion.div
            initial={reduce ? { opacity: 1 } : { opacity: 0, y: 4, scale: 0.85 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: 4, scale: 0.85 }}
            transition={{ duration: 0.14 }}
            style={{
              position: 'absolute',
              left: bubbleX,
              bottom: H + 6,
              transform: 'translateX(-50%)',
              pointerEvents: 'none',
              zIndex: 5,
            }}
          >
            <Box
              sx={{
                minWidth: 44,
                px: 1.25,
                py: 0.5,
                borderRadius: 999,
                bgcolor: '#E6E1E9',
                color: '#1D1C21',
                fontFamily: '"DM Mono", monospace',
                fontSize: '0.8rem',
                fontWeight: 600,
                textAlign: 'center',
                lineHeight: 1.3,
                boxShadow: '0 4px 12px rgba(0,0,0,0.35)',
              }}
            >
              {format(value)}
            </Box>
          </motion.div>
        )}
      </AnimatePresence>

      {/* visual track */}
      <Box aria-hidden sx={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
        {W > 10 && (
          <svg width={W} height={H} style={{ display: 'block', overflow: 'visible' }}>
            {/* inactive track (high contrast) */}
            {inactiveStart < W - 2 && (
              <rect x={inactiveStart} y={MID - s.track / 2} width={W - inactiveStart} height={s.track} rx={s.radius} fill={INACTIVE} />
            )}
            {/* stop indicator at the inactive end */}
            <circle cx={W - Math.max(6, s.track / 2)} cy={MID} r={s.stop} fill={STOP} />
            {/* active track */}
            {activeEnd > 1 && (
              <rect x={0} y={MID - s.track / 2} width={activeEnd} height={s.track} rx={s.radius} fill={color} />
            )}
            {/* handle bar */}
            <rect
              className="m3-handle"
              x={hx - handleW / 2}
              y={MID - s.handle / 2}
              width={handleW}
              height={s.handle}
              rx={handleW / 2}
              fill={color}
              stroke={surface}
              strokeWidth={0}
            />
          </svg>
        )}
      </Box>

      {/* invisible interactive MUI slider */}
      <Slider
        aria-label={ariaLabel}
        value={value}
        min={min}
        max={max}
        step={step}
        disabled={disabled}
        onChange={(_, v) => {
          setActive(true)
          onChange(v as number)
        }}
        onChangeCommitted={() => setActive(false)}
        sx={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: H,
          padding: '0 !important',
          color: 'transparent',
          '& .MuiSlider-rail, & .MuiSlider-track': { opacity: 0, border: 'none' },
          '& .MuiSlider-thumb': {
            width: 22,
            height: H,
            borderRadius: 0,
            backgroundColor: 'transparent',
            border: 'none',
            boxShadow: 'none',
            '&::before': { boxShadow: 'none' },
            '&:hover, &.Mui-focusVisible, &.Mui-active': { boxShadow: 'none' },
          },
          '&:focus-visible .MuiSlider-thumb': { outline: 'none' },
        }}
      />
    </Box>
  )
}
