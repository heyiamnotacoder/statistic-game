import { useMemo, useState } from 'react'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import ConceptLayout from '../../components/ConceptLayout'
import ConcCurve from '../../components/viz/ConcCurve'
import LabSlider from '../../components/controls/LabSlider'
import Segmented from '../../components/controls/Segmented'
import FormulaBlock from '../../components/FormulaBlock'
import StatReadout from '../../components/StatReadout'
import { chart } from '../../theme'
import { rk4Vector, linspace } from '../../lib/pk'
import { fmt } from '../../lib/stats'

const V1 = 20
const k10 = 0.15
const TMAX = 36
const KA_MIN = 0.2
const KA_MAX = 2.5
const K12_MIN = 0.05
const K12_MAX = 1
const K21_MIN = 0.05
const K21_MAX = 1
// tallest central peak: fast absorption, least tissue uptake
const C_TOP = (() => {
  const g = linspace(0, TMAX, 220)
  const deriv = (_t: number, y: number[]) => {
    const [Ad, A1, A2] = y
    return [-KA_MAX * Ad, KA_MAX * Ad - (k10 + K12_MIN) * A1 + K21_MAX * A2, K12_MIN * A1 - K21_MAX * A2]
  }
  const s = rk4Vector(deriv, [100 * 0.9, 0, 0], g)
  return (Math.max(...s.map((y) => y[1])) / V1) * 1.1
})()
const DEFAULTS = { ka: 1.0, k12: 0.4, k21: 0.2 }

/** Oral input into a two-compartment body: absorption, distribution, elimination overlap. */
export default function AbsorptionDistribution() {
  const [ka, setKa] = useState(DEFAULTS.ka)
  const [k12, setK12] = useState(DEFAULTS.k12)
  const [k21, setK21] = useState(DEFAULTS.k21)
  const [scale, setScale] = useState<'linear' | 'log'>('log')

  const tMax = TMAX
  const grid = useMemo(() => linspace(0, tMax, 220), [])
  const sol = useMemo(() => {
    // state = [Adepot, A1 central, A2 peripheral]
    const deriv = (_t: number, y: number[]) => {
      const [Ad, A1, A2] = y
      return [
        -ka * Ad,
        ka * Ad - (k10 + k12) * A1 + k21 * A2,
        k12 * A1 - k21 * A2,
      ]
    }
    return rk4Vector(deriv, [100 * 0.9, 0, 0], grid)
  }, [grid, ka, k12, k21])
  const pts = sol.map((y, i) => ({ t: grid[i], c: y[1] / V1 }))
  const cmax = Math.max(...pts.map((p) => p.c), 0.01)

  return (
    <ConceptLayout
      conceptId="abs-dist"
      onReset={() => {
        setKa(DEFAULTS.ka)
        setK12(DEFAULTS.k12)
        setK21(DEFAULTS.k21)
        setScale('log')
      }}
      formula={
        <FormulaBlock
          latex={`\\begin{array}{ccc} & \\text{tissue} & \\\\ & \\Big\\updownarrow{\\scriptstyle\\,k_{12}/k_{21}} & \\\\ \\text{depot} \\xrightarrow{k_a} & \\text{central} & \\xrightarrow{k_{10}} \\end{array}`}
          size={0.82}
        />
      }
      readouts={
        <>
          <StatReadout label="Cmax" value={`${fmt(cmax, 2)} mg/L`} color={chart.lime} size="lg" />
          <StatReadout label="ka" value={`${fmt(ka, 1)} /h`} color={chart.gold} />
          <StatReadout label="k12 / k21" value={`${fmt(k12, 1)} / ${fmt(k21, 1)}`} color={chart.teal} />
        </>
      }
      controls={
        <>
          <LabSlider emphasis="primary" label="abs. ka" value={ka} onChange={setKa} min={KA_MIN} max={KA_MAX} step={0.1} format={(v) => `${fmt(v, 1)} /h`} color={chart.gold} />
          <LabSlider label="to tissue k12" value={k12} onChange={setK12} min={K12_MIN} max={K12_MAX} step={0.05} format={(v) => `${fmt(v, 2)} /h`} color={chart.teal} />
          <LabSlider label="from tissue k21" value={k21} onChange={setK21} min={K21_MIN} max={K21_MAX} step={0.05} format={(v) => `${fmt(v, 2)} /h`} />
          <Box>
            <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 600, mb: 1 }}>axis</Typography>
            <Segmented value={scale} onChange={setScale} options={[{ value: 'linear', label: 'Linear' }, { value: 'log', label: 'Semi-log' }]} />
          </Box>
        </>
      }
      insight="A real oral curve stacks three processes: absorption on the way up, a fast distribution drop as drug floods into tissue, then slow terminal elimination. On the log axis you can see the curve bend through all three phases."
      viz={
        <ConcCurve
          ariaLabel="Oral two-compartment concentration curve"
          series={[{ points: pts, color: chart.lime, fill: scale === 'linear' }]}
          tMax={tMax}
          cMax={scale === 'log' ? undefined : C_TOP}
          cMin={0.02}
          log={scale === 'log'}
        />
      }
    />
  )
}
