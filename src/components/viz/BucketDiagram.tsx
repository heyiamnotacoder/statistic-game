import { motion } from 'framer-motion'
import { chart } from '../../theme'

export type Tank = {
  id: string
  label: string
  /** current amount (drives fill height) */
  amount: number
  /** capacity for the fill scale */
  max: number
  x: number // 0..1 within the diagram
  y: number // 0..1
  w?: number // 0..1 width, default 0.16
  h?: number // 0..1 height, default 0.34
  color?: string
}

export type Pipe = {
  from: string
  to: string
  /** relative flow, sets pipe thickness */
  flow: number
}

export type Drain = {
  from: string
  flow: number
  label?: string
}

/**
 * The connected-tank analogy: compartments as tanks whose fill ∝ amount,
 * pipes whose width ∝ rate/flow, and a drain (∝ clearance). Reused across
 * Vd, Clearance, transit absorption, two-compartment and PBPK.
 */
export default function BucketDiagram({
  width,
  height,
  tanks,
  pipes = [],
  drains = [],
}: {
  width: number
  height: number
  tanks: Tank[]
  pipes?: Pipe[]
  drains?: Drain[]
}) {
  const px = (t: Tank) => t.x * width
  const py = (t: Tank) => t.y * height
  const pw = (t: Tank) => (t.w ?? 0.16) * width
  const ph = (t: Tank) => (t.h ?? 0.34) * height
  const byId = (id: string) => tanks.find((t) => t.id === id)!
  const maxFlow = Math.max(...pipes.map((p) => p.flow), ...drains.map((d) => d.flow), 1)
  const thick = (flow: number) => 3 + 16 * Math.sqrt(Math.min(1, flow / maxFlow))

  const center = (t: Tank) => ({ cx: px(t) + pw(t) / 2, cy: py(t) + ph(t) / 2 })

  return (
    <g>
      {/* pipes behind tanks */}
      {pipes.map((p, i) => {
        const a = center(byId(p.from))
        const b = center(byId(p.to))
        return (
          <line
            key={`pipe-${i}`}
            x1={a.cx}
            y1={a.cy}
            x2={b.cx}
            y2={b.cy}
            stroke={chart.neutral}
            strokeWidth={thick(p.flow)}
            strokeLinecap="round"
          />
        )
      })}

      {/* drains */}
      {drains.map((d, i) => {
        const t = byId(d.from)
        const x = px(t) + pw(t) / 2
        const yTop = py(t) + ph(t)
        return (
          <g key={`drain-${i}`}>
            <line x1={x} y1={yTop} x2={x} y2={yTop + 26} stroke={chart.coral} strokeWidth={thick(d.flow)} strokeLinecap="round" />
            <path d={`M ${x - 5} ${yTop + 26} L ${x + 5} ${yTop + 26} L ${x} ${yTop + 36} Z`} fill={chart.coral} />
            {d.label && (
              <text x={x + 12} y={yTop + 30} fill={chart.label} style={{ fontSize: 12, fontFamily: '"DM Mono", monospace' }}>
                {d.label}
              </text>
            )}
          </g>
        )
      })}

      {/* tanks */}
      {tanks.map((t) => {
        const x = px(t)
        const y = py(t)
        const w = pw(t)
        const h = ph(t)
        const frac = Math.max(0, Math.min(1, t.amount / (t.max || 1)))
        const fillH = frac * (h - 6)
        const col = t.color ?? chart.violet
        return (
          <g key={t.id}>
            <rect x={x} y={y} width={w} height={h} rx={12} fill="rgba(208,188,255,0.06)" stroke={chart.axis} strokeWidth={1.5} />
            <defs>
              <clipPath id={`clip-${t.id}`}>
                <rect x={x} y={y} width={w} height={h} rx={12} />
              </clipPath>
            </defs>
            <g clipPath={`url(#clip-${t.id})`}>
              <motion.rect
                x={x}
                width={w}
                fill={col}
                opacity={0.85}
                initial={false}
                animate={{ y: y + h - fillH - 3, height: fillH }}
                transition={{ type: 'spring', stiffness: 200, damping: 26 }}
              />
            </g>
            <text x={x + w / 2} y={y + h + 18} textAnchor="middle" fill={chart.ink} style={{ fontSize: 12, fontWeight: 600, fontFamily: '"Figtree", sans-serif' }}>
              {t.label}
            </text>
          </g>
        )
      })}
    </g>
  )
}
