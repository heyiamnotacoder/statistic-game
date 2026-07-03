import { useState } from 'react'
import ConceptLayout from '../../components/ConceptLayout'
import ConcCurve from '../../components/viz/ConcCurve'
import LabSlider from '../../components/controls/LabSlider'
import FormulaBlock from '../../components/FormulaBlock'
import StatReadout from '../../components/StatReadout'
import { chart } from '../../theme'
import { ivBolus, kFromHalfLife, multiDose, accumulationRatio, linspace } from '../../lib/pk'
import { fmt } from '../../lib/stats'

const V = 30
const DOSE_MIN = 50
const DOSE_MAX = 250
const TAU_MIN = 6
const TAU_MAX = 24
const THALF_MIN = 3
const THALF_MAX = 10
const N_DOSES = 10
// stable axes: worst-case steady-state peak = biggest dose, slowest elim, shortest interval
const MAX_RAC = accumulationRatio(kFromHalfLife(THALF_MAX), TAU_MIN)
const C_TOP = (DOSE_MAX / V) * MAX_RAC * 1.03
const T_WINDOW = N_DOSES * TAU_MAX
const DEFAULTS = { dose: 100, tau: 8, thalf: 8 }

/** Repeated IV boluses stack up until intake balances elimination. */
export default function MultiDoseIV() {
  const [dose, setDose] = useState(DEFAULTS.dose)
  const [tau, setTau] = useState(DEFAULTS.tau)
  const [thalf, setThalf] = useState(DEFAULTS.thalf)
  const nDoses = N_DOSES

  const k = kFromHalfLife(thalf)
  const R = accumulationRatio(k, tau)
  const single = (dt: number) => ivBolus(dose, V, k, dt)
  const tMax = T_WINDOW
  const grid = linspace(0, tMax, 400)
  const pts = grid.map((t) => ({ t, c: multiDose(single, tau, nDoses, t) }))

  // steady-state peak & trough (last interval)
  const cssPeakFirst = dose / V
  const ssPeak = cssPeakFirst * R
  const ssTrough = ssPeak * Math.exp(-k * tau)

  return (
    <ConceptLayout
      conceptId="multi-iv"
      onReset={() => {
        setDose(DEFAULTS.dose)
        setTau(DEFAULTS.tau)
        setThalf(DEFAULTS.thalf)
      }}
      formula={<FormulaBlock latex={`R_{ac} = \\frac{1}{1 - e^{-k\\tau}} = ${fmt(R, 2)}\\times`} size={1.0} />}
      readouts={
        <>
          <StatReadout label="accumulation" value={`${fmt(R, 2)}×`} color={chart.lime} size="lg" />
          <StatReadout label="ss peak" value={`${fmt(ssPeak, 2)}`} color={chart.gold} />
          <StatReadout label="ss trough" value={`${fmt(ssTrough, 2)}`} color={chart.coral} />
        </>
      }
      controls={
        <>
          <LabSlider emphasis="primary" label="dose" value={dose} onChange={setDose} min={DOSE_MIN} max={DOSE_MAX} step={10} format={(v) => `${v} mg`} />
          <LabSlider label="interval τ" value={tau} onChange={setTau} min={TAU_MIN} max={TAU_MAX} step={1} format={(v) => `${v} h`} color={chart.gold} />
          <LabSlider label="half-life" value={thalf} onChange={setThalf} min={THALF_MIN} max={THALF_MAX} step={1} format={(v) => `${v} h`} color={chart.coral} />
        </>
      }
      insight="Give the next dose before the last has gone and drug piles up — accumulating by 1/(1−e^−kτ) until each interval loses exactly what one dose adds. Dose relative to half-life (τ/t½) sets how high it stacks and how much it swings."
      viz={
        <ConcCurve
          ariaLabel="Multiple IV dose accumulation to steady state"
          series={[{ points: pts, color: chart.lime }]}
          tMax={tMax}
          cMax={C_TOP}
          band={{ lo: 4, hi: 12, label: 'target window' }}
          hlines={[{ c: ssPeak, color: chart.gold, label: 'ss peak', dash: true }]}
        />
      }
    />
  )
}
