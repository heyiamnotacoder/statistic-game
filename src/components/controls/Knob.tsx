import { useCallback, useRef } from 'react'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'

const SWEEP = 270 // degrees of travel
const START = 135 // pointing down-left

/**
 * Rotary dial. Drag around the dial (or arrow keys) to change the value.
 * The value arc fills in the accent color; the readout sits in the center.
 */
export default function Knob({
  label,
  value,
  onChange,
  min,
  max,
  step = 0.01,
  format = (v: number) => v.toFixed(2),
  size = 108,
  color = '#D0BCFF',
}: {
  label: string
  value: number
  onChange: (v: number) => void
  min: number
  max: number
  step?: number
  format?: (v: number) => string
  size?: number
  color?: string
}) {
  const ref = useRef<SVGSVGElement>(null)
  const frac = (value - min) / (max - min)

  const r = size / 2 - 8
  const cx = size / 2
  const cy = size / 2

  const angleOf = (f: number) => ((START + f * SWEEP) * Math.PI) / 180
  const arcPoint = (f: number) => ({
    x: cx + r * Math.cos(angleOf(f)),
    y: cy + r * Math.sin(angleOf(f)),
  })

  const arcPath = (f0: number, f1: number) => {
    const p0 = arcPoint(f0)
    const p1 = arcPoint(f1)
    const large = (f1 - f0) * SWEEP > 180 ? 1 : 0
    return `M ${p0.x} ${p0.y} A ${r} ${r} 0 ${large} 1 ${p1.x} ${p1.y}`
  }

  const snap = useCallback(
    (raw: number) => {
      const stepped = Math.round((raw - min) / step) * step + min
      return Math.min(max, Math.max(min, Number(stepped.toFixed(10))))
    },
    [min, max, step],
  )

  const fromPointer = useCallback(
    (e: PointerEvent | React.PointerEvent) => {
      const el = ref.current
      if (!el) return
      const rect = el.getBoundingClientRect()
      const dx = e.clientX - (rect.left + rect.width / 2)
      const dy = e.clientY - (rect.top + rect.height / 2)
      let deg = (Math.atan2(dy, dx) * 180) / Math.PI // -180..180
      deg = (deg - START + 360 * 2) % 360 // 0 at start of sweep
      if (deg > SWEEP) deg = deg - SWEEP < (360 - SWEEP) / 2 ? SWEEP : 0
      onChange(snap(min + (deg / SWEEP) * (max - min)))
    },
    [min, max, onChange, snap],
  )

  const onPointerDown = (e: React.PointerEvent) => {
    ;(e.target as Element).setPointerCapture(e.pointerId)
    fromPointer(e)
  }

  const onKeyDown = (e: React.KeyboardEvent) => {
    const big = (max - min) / 10
    let next: number | null = null
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') next = value + step
    if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') next = value - step
    if (e.key === 'PageUp') next = value + big
    if (e.key === 'PageDown') next = value - big
    if (e.key === 'Home') next = min
    if (e.key === 'End') next = max
    if (next !== null) {
      e.preventDefault()
      onChange(snap(next))
    }
  }

  const handle = arcPoint(frac)
  const handleDeg = (START + frac * SWEEP) % 360
  const GAP = 0.05 // fraction of sweep erased around the handle, like the Pixel slider's track gap

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0.5 }}>
      <svg
        ref={ref}
        width={size}
        height={size}
        role="slider"
        aria-label={label}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        aria-valuetext={format(value)}
        tabIndex={0}
        onPointerDown={onPointerDown}
        onPointerMove={(e) => e.buttons === 1 && fromPointer(e)}
        onKeyDown={onKeyDown}
        style={{ cursor: 'grab', touchAction: 'none', outline: 'none', borderRadius: '50%' }}
        onFocus={(e) => (e.currentTarget.style.boxShadow = `0 0 0 3px ${color}55`)}
        onBlur={(e) => (e.currentTarget.style.boxShadow = 'none')}
      >
        <path d={arcPath(0, 1)} fill="none" stroke="rgba(208,188,255,0.22)" strokeWidth={13} strokeLinecap="round" />
        {frac > GAP && (
          <path d={arcPath(0, Math.max(0.001, frac - GAP))} fill="none" stroke={color} strokeWidth={13} strokeLinecap="round" />
        )}
        {/* track gap on the far side of the handle */}
        {frac < 1 - GAP / 2 && (
          <path
            d={arcPath(frac, Math.min(1, frac + GAP))}
            fill="none"
            stroke="#1D1C21"
            strokeWidth={17}
            strokeLinecap="butt"
          />
        )}
        {/* thin bar handle, radial like the Pixel slider's perpendicular handle */}
        <g transform={`translate(${handle.x} ${handle.y}) rotate(${handleDeg})`}>
          <rect x={-12} y={-2.75} width={24} height={5.5} rx={2.75} fill={color} />
        </g>
        <text
          x={cx}
          y={cy + 5}
          textAnchor="middle"
          fill="#E6E1E9"
          style={{ fontFamily: '"DM Mono", monospace', fontSize: size / 6.4, fontVariantNumeric: 'tabular-nums' }}
        >
          {format(value)}
        </text>
      </svg>
      <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>
        {label}
      </Typography>
    </Box>
  )
}
