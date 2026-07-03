import { useId } from 'react'
import Chart, { XAxis } from './Chart'
import { chart } from '../../theme'

export type CurvePoint = { t: number; c: number }
export type Series = {
  points: CurvePoint[]
  color: string
  fill?: boolean
  dashed?: boolean
  label?: string
  width?: number
}
export type VLine = { t: number; color: string; label?: string; dash?: boolean }
export type HLine = { c: number; color: string; label?: string; dash?: boolean }
export type Band = { lo: number; hi: number; label?: string; color?: string }

/**
 * Reusable concentration–time chart for the PK concepts: multiple series,
 * optional semi-log y, a therapeutic-window band, and marker lines.
 */
export default function ConcCurve({
  series,
  tMax,
  cMax,
  cMin = 0.05,
  log = false,
  band,
  vlines = [],
  hlines = [],
  xLabel = 'time (h)',
  yLabel = 'concentration (mg/L)',
  xTicks,
  ariaLabel,
}: {
  series: Series[]
  tMax: number
  cMax?: number
  cMin?: number
  log?: boolean
  band?: Band
  vlines?: VLine[]
  hlines?: HLine[]
  xLabel?: string
  yLabel?: string
  xTicks?: number[]
  ariaLabel: string
}) {
  const autoMax = Math.max(cMax ?? 0, ...series.flatMap((s) => s.points.map((p) => p.c)), 1e-6)
  const top = cMax ?? autoMax * 1.08
  const clipId = useId()

  return (
    <Chart ariaLabel={ariaLabel}>
      {(w, h) => {
        const mg = { l: 52, r: 20, t: 22, b: 46 }
        const pw = w - mg.l - mg.r
        const ph = h - mg.t - mg.b
        const xs = (t: number) => mg.l + (t / tMax) * pw
        const ys = (c: number) => {
          if (log) {
            const lo = Math.log10(cMin)
            const hi = Math.log10(top)
            const v = Math.log10(Math.max(c, cMin))
            return mg.t + ph - ((v - lo) / (hi - lo)) * ph
          }
          return mg.t + ph - (c / top) * ph
        }
        const baseline = mg.t + ph

        const toPath = (pts: CurvePoint[]) =>
          pts.map((p, i) => `${i ? 'L' : 'M'} ${xs(p.t)} ${ys(p.c)}`).join(' ')

        const ticks = xTicks ?? Array.from({ length: 5 }, (_, i) => (tMax * i) / 4)
        const yTicks = log
          ? [cMin, cMin * 10, cMin * 100, cMin * 1000].filter((v) => v <= top)
          : [0, top / 4, top / 2, (3 * top) / 4, top]

        return (
          <g>
            {/* clip curves to the plot box so a tall spike (e.g. IV-bolus peak) can't escape the frame */}
            <defs>
              <clipPath id={clipId}>
                <rect x={mg.l} y={mg.t} width={pw} height={ph} />
              </clipPath>
            </defs>

            {/* therapeutic window band */}
            {band && (
              <g>
                <rect
                  x={mg.l}
                  y={ys(band.hi)}
                  width={pw}
                  height={Math.max(0, ys(band.lo) - ys(band.hi))}
                  fill={band.color ?? chart.teal}
                  opacity={0.12}
                />
                <line x1={mg.l} x2={mg.l + pw} y1={ys(band.hi)} y2={ys(band.hi)} stroke={band.color ?? chart.teal} strokeWidth={1} strokeDasharray="4 4" opacity={0.6} />
                <line x1={mg.l} x2={mg.l + pw} y1={ys(band.lo)} y2={ys(band.lo)} stroke={band.color ?? chart.teal} strokeWidth={1} strokeDasharray="4 4" opacity={0.6} />
                {band.label && (
                  <text x={mg.l + pw - 4} y={ys(band.hi) - 6} textAnchor="end" fill={band.color ?? chart.teal} style={{ fontSize: 11, fontWeight: 600, fontFamily: '"Figtree", sans-serif' }}>
                    {band.label}
                  </text>
                )}
              </g>
            )}

            {/* y grid + labels */}
            {yTicks.map((c, i) => (
              <g key={i}>
                <line x1={mg.l} x2={mg.l + pw} y1={ys(c)} y2={ys(c)} stroke={chart.grid} />
                <text x={mg.l - 8} y={ys(c) + 4} textAnchor="end" fill={chart.label} style={{ fontSize: 11, fontFamily: '"DM Mono", monospace' }}>
                  {c >= 100 ? c.toFixed(0) : c >= 1 ? c.toFixed(1) : c.toFixed(2)}
                </text>
              </g>
            ))}

            {/* hlines */}
            {hlines.map((hl, i) => (
              <g key={`h${i}`}>
                <line x1={mg.l} x2={mg.l + pw} y1={ys(hl.c)} y2={ys(hl.c)} stroke={hl.color} strokeWidth={1.5} strokeDasharray={hl.dash ? '6 5' : undefined} opacity={0.8} />
                {hl.label && (
                  <text x={mg.l + 6} y={ys(hl.c) - 5} fill={hl.color} style={{ fontSize: 11, fontWeight: 600, fontFamily: '"Figtree", sans-serif' }}>
                    {hl.label}
                  </text>
                )}
              </g>
            ))}

            {/* fills then lines (clipped to the plot box) */}
            <g clipPath={`url(#${clipId})`}>
              {series.map((s, i) =>
                s.fill ? (
                  <path
                    key={`f${i}`}
                    d={`${toPath(s.points)} L ${xs(s.points[s.points.length - 1].t)} ${baseline} L ${xs(s.points[0].t)} ${baseline} Z`}
                    fill={s.color}
                    opacity={0.14}
                  />
                ) : null,
              )}
              {series.map((s, i) => (
                <path
                  key={`l${i}`}
                  d={toPath(s.points)}
                  fill="none"
                  stroke={s.color}
                  strokeWidth={s.width ?? 2.5}
                  strokeDasharray={s.dashed ? '6 5' : undefined}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
              ))}
            </g>

            {/* series direct labels at the last point */}
            {series.map((s, i) =>
              s.label ? (
                <text
                  key={`sl${i}`}
                  x={xs(s.points[s.points.length - 1].t) - 4}
                  y={ys(s.points[s.points.length - 1].c) - 8}
                  textAnchor="end"
                  fill={s.color}
                  style={{ fontSize: 12, fontWeight: 700, fontFamily: '"Figtree", sans-serif' }}
                >
                  {s.label}
                </text>
              ) : null,
            )}

            {/* vlines */}
            {vlines.map((vl, i) => (
              <g key={`v${i}`}>
                <line x1={xs(vl.t)} x2={xs(vl.t)} y1={baseline} y2={mg.t} stroke={vl.color} strokeWidth={1.5} strokeDasharray={vl.dash ? '6 5' : undefined} opacity={0.8} />
                {vl.label && (
                  <text x={xs(vl.t)} y={mg.t - 6} textAnchor="middle" fill={vl.color} style={{ fontSize: 11, fontWeight: 700, fontFamily: '"Figtree", sans-serif' }}>
                    {vl.label}
                  </text>
                )}
              </g>
            ))}

            <XAxis ticks={ticks} y={baseline} scale={xs} format={(t) => (t >= 10 ? t.toFixed(0) : t.toFixed(1))} />
            <text x={mg.l + pw / 2} y={h - 6} textAnchor="middle" fill={chart.label} style={{ fontSize: 12, fontWeight: 600, fontFamily: '"Figtree", sans-serif' }}>
              {xLabel}
            </text>
            <text x={14} y={mg.t + ph / 2} textAnchor="middle" fill={chart.label} transform={`rotate(-90 14 ${mg.t + ph / 2})`} style={{ fontSize: 12, fontWeight: 600, fontFamily: '"Figtree", sans-serif' }}>
              {yLabel}
            </text>
          </g>
        )
      }}
    </Chart>
  )
}
