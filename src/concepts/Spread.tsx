import { useMemo, useState } from 'react'
import ConceptLayout from '../components/ConceptLayout'
import Chart, { XAxis } from '../components/viz/Chart'
import LabSlider from '../components/controls/LabSlider'
import FormulaBlock from '../components/FormulaBlock'
import StatReadout from '../components/StatReadout'
import { chart } from '../theme'
import { normals } from '../lib/random'
import { mean, sd, quantile, histogram, fmt } from '../lib/stats'

const MU = 100
const LO = 20
const HI = 180
const DEFAULTS = { sigma: 12, n: 220 }

/** Fasting glucose: one slider controls how far the data wanders from its center. */
export default function Spread() {
  const [sigma, setSigma] = useState(DEFAULTS.sigma)
  const [n, setN] = useState(DEFAULTS.n)

  const data = useMemo(() => normals(21, n).map((z) => MU + sigma * z), [n, sigma])

  const s = sd(data)
  const m = mean(data)
  const q1 = quantile(data, 0.25)
  const q3 = quantile(data, 0.75)
  const bins = useMemo(() => histogram(data, 52, LO, HI), [data])

  return (
    <ConceptLayout
      conceptId="spread"
      onReset={() => {
        setSigma(DEFAULTS.sigma)
        setN(DEFAULTS.n)
      }}
      formula={
        <FormulaBlock
          latex={`s = \\sqrt{\\tfrac{\\sum (x_i - \\bar{x})^2}{n-1}} = ${fmt(s, 1)}\\;\\text{mg/dL}`}
        />
      }
      readouts={
        <>
          <StatReadout label="SD" value={fmt(s, 1)} color={chart.violet} />
          <StatReadout label="variance" value={fmt(s * s, 0)} />
          <StatReadout label="IQR" value={fmt(q3 - q1, 1)} color={chart.teal} />
          <StatReadout label="range" value={fmt(Math.max(...data) - Math.min(...data), 0)} />
        </>
      }
      controls={
        <>
          <LabSlider
            emphasis="primary"
            label="σ spread"
            value={sigma}
            onChange={setSigma}
            min={3}
            max={25}
            step={0.5}
            format={(v) => fmt(v, 1)}
          />
          <LabSlider label="patients" value={n} onChange={setN} min={40} max={600} step={20} />
        </>
      }
      insight="±1 SD holds ~68% of patients, ±2 SD ~95%. The box below tracks the quartiles — same center, very different wandering."
      viz={
        <Chart ariaLabel="Histogram of glucose values with standard-deviation bands and a linked box plot">
          {(w, h) => {
            const mg = { l: 24, r: 24, t: 48, b: 40 }
            const pw = w - mg.l - mg.r
            const boxH = 54
            const ph = h - mg.t - mg.b - boxH - 26
            const xs = (x: number) => mg.l + ((x - LO) / (HI - LO)) * pw
            const maxC = Math.max(...bins.map((b) => b.count), 1)
            const baseline = mg.t + ph
            const clampX = (x: number) => Math.max(LO, Math.min(HI, x))
            const boxY = baseline + 46

            const lo1 = xs(clampX(m - s))
            const hi1 = xs(clampX(m + s))
            const lo2 = xs(clampX(m - 2 * s))
            const hi2 = xs(clampX(m + 2 * s))
            const wLo = Math.max(Math.min(...data), q1 - 1.5 * (q3 - q1))
            const wHi = Math.min(Math.max(...data), q3 + 1.5 * (q3 - q1))
            const med = quantile(data, 0.5)

            return (
              <g>
                {/* σ bands */}
                <rect x={lo2} y={mg.t - 10} width={hi2 - lo2} height={ph + 10} fill={chart.violet} opacity={0.08} rx={8} />
                <rect x={lo1} y={mg.t - 10} width={hi1 - lo1} height={ph + 10} fill={chart.violet} opacity={0.13} rx={8} />
                <text x={(lo1 + hi1) / 2} y={mg.t - 18} textAnchor="middle" fill={chart.ink} style={{ fontSize: 12, fontWeight: 700, fontFamily: '"Figtree", sans-serif' }}>
                  ±1σ · 68%
                </text>
                <text x={hi2 - 6} y={mg.t - 18} textAnchor="end" fill={chart.label} style={{ fontSize: 12, fontWeight: 600, fontFamily: '"Figtree", sans-serif' }}>
                  ±2σ · 95%
                </text>

                {bins.map((b, i) => {
                  const bh = (b.count / maxC) * ph
                  return (
                    <rect
                      key={i}
                      x={xs(b.x0) + 0.5}
                      y={baseline - bh}
                      width={Math.max(1, xs(b.x1) - xs(b.x0) - 1)}
                      height={bh}
                      rx={2.5}
                      fill={chart.violet}
                      opacity={0.85}
                    />
                  )
                })}
                <XAxis
                  ticks={[20, 60, 100, 140, 180]}
                  y={baseline}
                  scale={xs}
                  format={(t) => String(t)}
                />

                {/* linked box plot */}
                <line x1={xs(wLo)} x2={xs(q1)} y1={boxY + boxH / 2} y2={boxY + boxH / 2} stroke={chart.teal} strokeWidth={2} />
                <line x1={xs(q3)} x2={xs(wHi)} y1={boxY + boxH / 2} y2={boxY + boxH / 2} stroke={chart.teal} strokeWidth={2} />
                <line x1={xs(wLo)} x2={xs(wLo)} y1={boxY + boxH / 2 - 8} y2={boxY + boxH / 2 + 8} stroke={chart.teal} strokeWidth={2} />
                <line x1={xs(wHi)} x2={xs(wHi)} y1={boxY + boxH / 2 - 8} y2={boxY + boxH / 2 + 8} stroke={chart.teal} strokeWidth={2} />
                <rect
                  x={xs(q1)}
                  y={boxY}
                  width={Math.max(2, xs(q3) - xs(q1))}
                  height={boxH}
                  rx={10}
                  fill={chart.tealSoft}
                  stroke={chart.teal}
                  strokeWidth={2}
                />
                <line x1={xs(med)} x2={xs(med)} y1={boxY} y2={boxY + boxH} stroke={chart.teal} strokeWidth={3} />
                <text x={xs(q1)} y={boxY + boxH + 16} textAnchor="middle" fill={chart.label} style={{ fontSize: 11, fontFamily: '"DM Mono", monospace' }}>
                  Q1
                </text>
                <text x={xs(q3)} y={boxY + boxH + 16} textAnchor="middle" fill={chart.label} style={{ fontSize: 11, fontFamily: '"DM Mono", monospace' }}>
                  Q3
                </text>
              </g>
            )
          }}
        </Chart>
      }
    />
  )
}
