import { useMemo, useState } from 'react'
import Stack from '@mui/material/Stack'
import Button from '@mui/material/Button'
import ConceptLayout from '../components/ConceptLayout'
import Chart, { XAxis, VMarker } from '../components/viz/Chart'
import LabSlider from '../components/controls/LabSlider'
import Knob from '../components/controls/Knob'
import FormulaBlock from '../components/FormulaBlock'
import StatReadout from '../components/StatReadout'
import { chart } from '../theme'
import { normals } from '../lib/random'
import { normalQuantile } from '../lib/distributions'
import { fmt } from '../lib/stats'

const MU = 50
const SIGMA = 10
const EXPERIMENTS = 50
const DEFAULTS = { conf: 95, n: 20 }

/**
 * 50 repeated studies of the same population. The same experiments persist
 * while you turn the knobs, so you can watch every interval stretch or shrink.
 */
export default function ConfidenceIntervals() {
  const [conf, setConf] = useState(DEFAULTS.conf)
  const [n, setN] = useState(DEFAULTS.n)
  const [seed, setSeed] = useState(1)

  const zStar = normalQuantile(1 - (1 - conf / 100) / 2)
  const halfWidth = (zStar * SIGMA) / Math.sqrt(n)

  // each experiment's standardized luck is fixed by the seed — knobs only rescale it
  const zs = useMemo(() => normals(seed * 991, EXPERIMENTS), [seed])
  const intervals = zs.map((z) => {
    const xbar = MU + (SIGMA / Math.sqrt(n)) * z
    return { xbar, lo: xbar - halfWidth, hi: xbar + halfWidth, hit: Math.abs(z) <= zStar }
  })
  const hits = intervals.filter((i) => i.hit).length

  return (
    <ConceptLayout
      conceptId="confidence"
      onReset={() => {
        setConf(DEFAULTS.conf)
        setN(DEFAULTS.n)
      }}
      formula={
        <FormulaBlock
          size={0.95}
          latex={`\\bar{x} \\pm z^{*}\\tfrac{\\sigma}{\\sqrt{n}} = \\bar{x} \\pm ${fmt(zStar, 2)} \\cdot \\tfrac{${SIGMA}}{\\sqrt{${n}}} = \\bar{x} \\pm ${fmt(halfWidth, 1)}`}
        />
      }
      readouts={
        <>
          <StatReadout label="caught the true μ" value={`${hits} / ${EXPERIMENTS}`} color={chart.violet} size="lg" />
          <StatReadout label="missed" value={String(EXPERIMENTS - hits)} color={chart.coral} />
        </>
      }
      controls={
        <>
          <Stack direction="row" spacing={3} alignItems="center">
            <Knob
              label="confidence"
              value={conf}
              onChange={setConf}
              min={80}
              max={99}
              step={1}
              format={(v) => `${v}%`}
            />
            <Stack spacing={2} sx={{ flex: 1 }}>
              <LabSlider stacked emphasis="primary" label="n per study" value={n} onChange={setN} min={5} max={100} step={1} />
              <Button variant="outlined" onClick={() => setSeed((s) => s + 1)} sx={{ alignSelf: 'flex-start' }}>
                Rerun all 50 studies
              </Button>
            </Stack>
          </Stack>
        </>
      }
      insight="The confidence level describes the net-making procedure, not one net. Crank it to 99% and the nets widen; grow n and they tighten around the truth."
      viz={
        <Chart ariaLabel={`Forest of ${EXPERIMENTS} confidence intervals around the true mean`}>
          {(w, h) => {
            const mg = { l: 24, r: 24, t: 30, b: 44 }
            const pw = w - mg.l - mg.r
            const ph = h - mg.t - mg.b
            const LO = MU - 14
            const HI = MU + 14
            const xs = (x: number) => mg.l + ((x - LO) / (HI - LO)) * pw
            const rowH = ph / EXPERIMENTS
            return (
              <g>
                <VMarker x={xs(MU)} y0={mg.t + ph} y1={mg.t - 8} color={chart.teal} label={`true μ = ${MU}`} dash />
                {intervals.map((iv, i) => {
                  const y = mg.t + i * rowH + rowH / 2
                  const c = iv.hit ? chart.violet : chart.coral
                  return (
                    <g key={i}>
                      <line
                        x1={xs(Math.max(iv.lo, LO))}
                        x2={xs(Math.min(iv.hi, HI))}
                        y1={y}
                        y2={y}
                        stroke={c}
                        strokeWidth={iv.hit ? 2 : 3}
                        opacity={iv.hit ? 0.65 : 1}
                        strokeLinecap="round"
                      />
                      <circle cx={xs(iv.xbar)} cy={y} r={iv.hit ? 2.4 : 3.2} fill={c} />
                    </g>
                  )
                })}
                <XAxis
                  ticks={[MU - 12, MU - 6, MU, MU + 6, MU + 12]}
                  y={mg.t + ph}
                  scale={xs}
                  format={(t) => String(t)}
                />
              </g>
            )
          }}
        </Chart>
      }
    />
  )
}
