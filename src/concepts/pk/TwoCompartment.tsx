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
import { twoCompBolus, halfLife, linspace } from '../../lib/pk'
import { fmt } from '../../lib/stats'

const V1 = 10
const k10 = 0.12
const T_WINDOW = 90 // stable frame so the β slope visibly changes tilt
const DEFAULTS = { k12: 0.5, k21: 0.25, dose: 100 }

/** Biexponential: a fast distribution phase (α) then slow elimination (β). */
export default function TwoCompartment() {
  const [k12, setK12] = useState(DEFAULTS.k12)
  const [k21, setK21] = useState(DEFAULTS.k21)
  const [scale, setScale] = useState<'linear' | 'log'>('log')
  const dose = DEFAULTS.dose

  const { alpha, beta } = twoCompBolus(dose, V1, k10, k12, k21, 0)
  const tMax = T_WINDOW
  const grid = useMemo(() => linspace(0, tMax, 240), [])
  const pts = grid.map((t) => ({ t, c: twoCompBolus(dose, V1, k10, k12, k21, t).C }))
  const c0 = dose / V1

  return (
    <ConceptLayout
      conceptId="two-compartment"
      onReset={() => {
        setK12(DEFAULTS.k12)
        setK21(DEFAULTS.k21)
        setScale('log')
      }}
      formula={<FormulaBlock latex={`C(t) = A\\,e^{-\\alpha t} + B\\,e^{-\\beta t}`} size={1.0} />}
      readouts={
        <>
          <StatReadout label="t½ α (distrib.)" value={`${fmt(halfLife(alpha), 1)} h`} color={chart.gold} size="lg" />
          <StatReadout label="t½ β (elim.)" value={`${fmt(halfLife(beta), 1)} h`} color={chart.lime} />
          <StatReadout label="α / β" value={fmt(alpha / beta, 1)} color={chart.teal} />
        </>
      }
      controls={
        <>
          <LabSlider emphasis="primary" label="to tissue k12" value={k12} onChange={setK12} min={0.05} max={1.2} step={0.05} format={(v) => `${fmt(v, 2)} /h`} color={chart.gold} />
          <LabSlider label="from tissue k21" value={k21} onChange={setK21} min={0.05} max={1.2} step={0.05} format={(v) => `${fmt(v, 2)} /h`} color={chart.teal} />
          <Box>
            <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 600, mb: 1 }}>axis</Typography>
            <Segmented value={scale} onChange={setScale} options={[{ value: 'linear', label: 'Linear' }, { value: 'log', label: 'Semi-log' }]} />
          </Box>
        </>
      }
      insight="Right after an IV dose the drug pours into tissues — a steep early drop (α). Once tissue and blood equilibrate, only elimination remains: the shallow terminal slope (β). On a log axis the two straight segments are unmistakable."
      viz={
        <ConcCurve
          ariaLabel="Two-compartment biexponential concentration curve"
          series={[{ points: pts, color: chart.lime, fill: scale === 'linear' }]}
          tMax={tMax}
          cMax={c0 * 1.05}
          cMin={c0 / 100}
          log={scale === 'log'}
        />
      }
    />
  )
}
