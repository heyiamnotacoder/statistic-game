import { useEffect, useRef, useState, type ReactNode } from 'react'
import Box from '@mui/material/Box'
import { chart } from '../../theme'

export function useSize<T extends HTMLElement>(): [React.RefObject<T | null>, { width: number; height: number }] {
  const ref = useRef<T>(null)
  const [size, setSize] = useState({ width: 0, height: 0 })
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      setSize({ width, height })
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return [ref, size]
}

/**
 * Fills its parent and hands the measured pixel size to `children`.
 * All concept visuals render through this so they stay responsive.
 */
export default function Chart({
  height,
  children,
  ariaLabel,
}: {
  height?: number | string
  children: (w: number, h: number) => ReactNode
  ariaLabel: string
}) {
  const [ref, size] = useSize<HTMLDivElement>()
  return (
    <Box ref={ref} sx={{ width: '100%', height: height ?? '100%', minHeight: 0 }}>
      {size.width > 10 && size.height > 10 && (
        <svg
          width={size.width}
          height={size.height}
          role="img"
          aria-label={ariaLabel}
          style={{ display: 'block', overflow: 'visible' }}
        >
          {children(size.width, size.height)}
        </svg>
      )}
    </Box>
  )
}

/** Recessive horizontal baseline + tick labels. */
export function XAxis({
  ticks,
  y,
  format = (v: number) => String(v),
  scale,
}: {
  ticks: number[]
  y: number
  format?: (v: number) => string
  scale: (v: number) => number
}) {
  return (
    <g>
      <line
        x1={scale(ticks[0])}
        x2={scale(ticks[ticks.length - 1])}
        y1={y}
        y2={y}
        stroke={chart.axis}
        strokeWidth={1}
      />
      {ticks.map((t) => (
        <g key={t}>
          <line x1={scale(t)} x2={scale(t)} y1={y} y2={y + 5} stroke={chart.axis} strokeWidth={1} />
          <text
            x={scale(t)}
            y={y + 20}
            textAnchor="middle"
            fill={chart.label}
            style={{ fontFamily: '"DM Mono", monospace', fontSize: 11 }}
          >
            {format(t)}
          </text>
        </g>
      ))}
    </g>
  )
}

/** Marker line with a small label — for means, medians, critical values. */
export function VMarker({
  x,
  y0,
  y1,
  color,
  label,
  dash = false,
  anchor = 'middle',
}: {
  x: number
  y0: number
  y1: number
  color: string
  label?: string
  dash?: boolean
  anchor?: 'start' | 'middle' | 'end'
}) {
  return (
    <g>
      <line
        x1={x}
        x2={x}
        y1={y0}
        y2={y1}
        stroke={color}
        strokeWidth={2}
        strokeDasharray={dash ? '5 5' : undefined}
        strokeLinecap="round"
      />
      {label && (
        <text
          x={x}
          y={y1 - 7}
          textAnchor={anchor}
          fill={color}
          style={{ fontFamily: '"Figtree", sans-serif', fontSize: 12, fontWeight: 700 }}
        >
          {label}
        </text>
      )}
    </g>
  )
}
