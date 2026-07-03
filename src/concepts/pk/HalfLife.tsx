import { useState } from 'react'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import ConceptLayout from '../../components/ConceptLayout'
import ConcCurve from '../../components/viz/ConcCurve'
import LabSlider from '../../components/controls/LabSlider'
import Segmented from '../../components/controls/Segmented'
import FormulaBlock from '../../components/FormulaBlock'
import StatReadout from '../../components/StatReadout'
import { chart } from '../../theme'
import { ivBolus, kFromHalfLife, linspace } from '../../lib/pk'
import { fmt } from '../../lib/stats'

const V = 30
const DOSE_MIN = 50
const DOSE_MAX = 250
const THALF_MIN = 2
const THALF_MAX = 20
// stable axes derived from slider ranges (not current values)
const T_WINDOW = 4 * THALF_MAX // covers the slowest decay we allow
const C_TOP = (DOSE_MAX / V) * 1.05
const DEFAULTS = { thalf: 6, dose: 100 }

/** IV bolus decay: every half-life the level halves, straight on a log axis. */
export default function HalfLife() {
  const [thalf, setThalf] = useState(DEFAULTS.thalf)
  const [dose, setDose] = useState(DEFAULTS.dose)
  const [scale, setScale] = useState<'linear' | 'log'>('linear')

  const k = kFromHalfLife(thalf)
  const C0 = dose / V
  const tMax = T_WINDOW
  const grid = linspace(0, tMax, 200)
  const pts = grid.map((t) => ({ t, c: ivBolus(dose, V, k, t) }))

  // half-life gridlines — only label them when they're spaced enough not to collide
  const spaced = thalf / T_WINDOW > 0.06
  const vlines = [1, 2, 3].map((n) => ({ t: n * thalf, color: chart.axis, label: spaced ? `${n}·t½` : undefined, dash: true }))
  const hlines = [
    { c: C0 / 2, color: chart.gold, label: 'C₀/2', dash: true },
    { c: C0 / 4, color: chart.gold, label: 'C₀/4', dash: true },
  ]

  return (
    <ConceptLayout
      conceptId="half-life"
      onReset={() => {
        setThalf(DEFAULTS.thalf)
        setDose(DEFAULTS.dose)
        setScale('linear')
      }}
      formula={<FormulaBlock latex={`C(t) = C_0\\,e^{-kt}, \\quad t_{1/2} = \\frac{\\ln 2}{k} = ${fmt(thalf, 1)}\\,\\text{h}`} size={0.98} />}
      readouts={
        <>
          <StatReadout label="t½" value={`${fmt(thalf, 1)} h`} color={chart.lime} size="lg" />
          <StatReadout label="k" value={`${fmt(k, 3)} /h`} color={chart.coral} />
          <StatReadout label="C₀" value={`${fmt(C0, 2)} mg/L`} />
        </>
      }
      controls={
        <>
          <LabSlider emphasis="primary" label="half-life" value={thalf} onChange={setThalf} min={THALF_MIN} max={THALF_MAX} step={0.5} format={(v) => `${fmt(v, 1)} h`} />
          <LabSlider label="dose" value={dose} onChange={setDose} min={DOSE_MIN} max={DOSE_MAX} step={10} format={(v) => `${v} mg`} />
          <Box>
            <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 600, mb: 1 }}>
              concentration axis
            </Typography>
            <Segmented
              value={scale}
              onChange={setScale}
              options={[
                { value: 'linear', label: 'Linear' },
                { value: 'log', label: 'Semi-log' },
              ]}
            />
          </Box>
        </>
      }
      insight="After each half-life the level halves — 4–5 half-lives and the drug is essentially gone. On a log axis that decay becomes a straight line whose slope is −k."
      viz={
        <ConcCurve
          ariaLabel="Concentration-time curve of an IV bolus"
          series={[{ points: pts, color: chart.lime, fill: !(scale === 'log') }]}
          tMax={tMax}
          cMax={scale === 'log' ? C0 * 1.05 : C_TOP}
          cMin={C_TOP / 200}
          log={scale === 'log'}
          vlines={vlines}
          hlines={scale === 'linear' ? hlines : []}
        />
      }
    />
  )
}
