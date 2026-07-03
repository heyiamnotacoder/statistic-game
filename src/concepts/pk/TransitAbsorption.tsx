import { useMemo, useState } from 'react'
import ConceptLayout from '../../components/ConceptLayout'
import Chart, { XAxis } from '../../components/viz/Chart'
import LabSlider from '../../components/controls/LabSlider'
import FormulaBlock from '../../components/FormulaBlock'
import StatReadout from '../../components/StatReadout'
import { chart } from '../../theme'
import { transitConc, mttTransit, tmaxBateman, linspace } from '../../lib/pk'
import { fmt } from '../../lib/stats'

const V = 30
const k = 0.15
const TMAX = 40
const KTR_MIN = 0.3
const KTR_MAX = 3
// tallest case = no transit delay at the fastest transit rate; pin the frame to it
const C_TOP = (() => {
  const g = linspace(0.01, TMAX, 130)
  return Math.max(...g.map((t) => transitConc(100, 0.9, V, KTR_MAX, 0, k, t))) * 1.12
})()
const DEFAULTS = { n: 3, ktr: 1.2 }

/** More transit chambers = more delay and a smoother, later rise. */
export default function TransitAbsorption() {
  const [n, setN] = useState(DEFAULTS.n)
  const [ktr, setKtr] = useState(DEFAULTS.ktr)

  const MTT = mttTransit(n, ktr)
  const tMax = TMAX
  const grid = useMemo(() => linspace(0.01, tMax, 130), [])
  const cur = useMemo(() => grid.map((t) => ({ t, c: transitConc(100, 0.9, V, ktr, n, k, t) })), [grid, n, ktr])
  const ref = useMemo(() => grid.map((t) => ({ t, c: transitConc(100, 0.9, V, ktr, 0, k, t) })), [grid, ktr])
  const top = C_TOP

  return (
    <ConceptLayout
      conceptId="transit"
      onReset={() => {
        setN(DEFAULTS.n)
        setKtr(DEFAULTS.ktr)
      }}
      formula={<FormulaBlock latex={`MTT = \\frac{n+1}{k_{tr}} = \\frac{${n}+1}{${fmt(ktr, 1)}} = ${fmt(MTT, 1)}\\,\\text{h}`} size={0.98} />}
      readouts={
        <>
          <StatReadout label="mean transit time" value={`${fmt(MTT, 1)} h`} color={chart.lime} size="lg" />
          <StatReadout label="compartments" value={String(n)} color={chart.gold} />
          <StatReadout label="Tmax ≈" value={`${fmt(tmaxBateman(ktr, k), 1)}+ h`} color={chart.teal} />
        </>
      }
      controls={
        <>
          <LabSlider emphasis="primary" label="transit n" value={n} onChange={setN} min={0} max={10} step={1} color={chart.gold} />
          <LabSlider label="transit rate" value={ktr} onChange={setKtr} min={KTR_MIN} max={KTR_MAX} step={0.1} format={(v) => `${fmt(v, 1)} /h`} />
        </>
      }
      insight="A pill's contents don't teleport into the blood — they file through the gut in stages. Each transit compartment adds a little delay and rounds off the sharp corner, turning an instant spike into a smooth, later rise. Add chambers and watch the onset drift right."
      viz={
        <Chart ariaLabel="Transit-compartment chain and the resulting absorption curve">
          {(w, h) => {
            const chainH = 84
            const mg = { l: 52, r: 20, t: chainH + 16, b: 46 }
            const pw = w - mg.l - mg.r
            const ph = h - mg.t - mg.b
            const xs = (t: number) => mg.l + (t / tMax) * pw
            const ys = (c: number) => mg.t + ph - (c / top) * ph
            const baseline = mg.t + ph

            // transit chain schematic
            const nodes = n + 2 // depot + n transit + central
            const cy = chainH / 2 + 8
            const gap = Math.min(64, (w - 80) / Math.max(1, nodes - 1))
            const x0 = (w - gap * (nodes - 1)) / 2
            const chain = Array.from({ length: nodes }, (_, i) => x0 + i * gap)

            const path = (pts: { t: number; c: number }[]) => pts.map((p, i) => `${i ? 'L' : 'M'} ${xs(p.t)} ${ys(p.c)}`).join(' ')

            return (
              <g>
                {/* chain pipes */}
                {chain.slice(0, -1).map((x, i) => (
                  <line key={i} x1={x} y1={cy} x2={chain[i + 1]} y2={cy} stroke={chart.neutral} strokeWidth={5} strokeLinecap="round" />
                ))}
                {chain.map((x, i) => {
                  const isDepot = i === 0
                  const isCentral = i === nodes - 1
                  const col = isCentral ? chart.lime : isDepot ? chart.gold : chart.teal
                  return (
                    <g key={`n${i}`}>
                      <circle cx={x} cy={cy} r={isDepot || isCentral ? 11 : 8} fill={col} opacity={isDepot || isCentral ? 0.95 : 0.7} />
                      {isDepot && <text x={x} y={cy + 30} textAnchor="middle" fill={chart.label} style={{ fontSize: 10, fontFamily: '"Figtree", sans-serif' }}>gut</text>}
                      {isCentral && <text x={x} y={cy + 30} textAnchor="middle" fill={chart.label} style={{ fontSize: 10, fontFamily: '"Figtree", sans-serif' }}>blood</text>}
                    </g>
                  )
                })}
                <text x={w / 2} y={12} textAnchor="middle" fill={chart.label} style={{ fontSize: 11, fontWeight: 600, fontFamily: '"Figtree", sans-serif' }}>
                  {n} transit compartment{n === 1 ? '' : 's'}
                </text>

                {/* curves */}
                <path d={`${path(cur)} L ${xs(cur[cur.length - 1].t)} ${baseline} L ${xs(cur[0].t)} ${baseline} Z`} fill={chart.lime} opacity={0.14} />
                <path d={path(ref)} fill="none" stroke={chart.label} strokeWidth={1.8} strokeDasharray="6 5" opacity={0.6} />
                <path d={path(cur)} fill="none" stroke={chart.lime} strokeWidth={2.6} strokeLinejoin="round" />
                <line x1={xs(MTT)} x2={xs(MTT)} y1={baseline} y2={mg.t} stroke={chart.gold} strokeWidth={1.5} strokeDasharray="6 5" opacity={0.8} />
                <text x={xs(MTT)} y={mg.t - 4} textAnchor="middle" fill={chart.gold} style={{ fontSize: 11, fontWeight: 700, fontFamily: '"Figtree", sans-serif' }}>MTT</text>
                <text x={xs(cur[cur.length - 1].t) - 6} y={ys(cur[cur.length - 1].c) - 8} textAnchor="end" fill={chart.label} style={{ fontSize: 11, fontFamily: '"Figtree", sans-serif' }}>dashed = no transit</text>

                <XAxis ticks={[0, 10, 20, 30, 40]} y={baseline} scale={xs} format={(t) => String(t)} />
                <text x={mg.l + pw / 2} y={h - 6} textAnchor="middle" fill={chart.label} style={{ fontSize: 12, fontWeight: 600, fontFamily: '"Figtree", sans-serif' }}>time (h)</text>
              </g>
            )
          }}
        </Chart>
      }
    />
  )
}
