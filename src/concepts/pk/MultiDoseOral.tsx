import { useState } from 'react'
import ConceptLayout from '../../components/ConceptLayout'
import ConcCurve from '../../components/viz/ConcCurve'
import LabSlider from '../../components/controls/LabSlider'
import FormulaBlock from '../../components/FormulaBlock'
import StatReadout from '../../components/StatReadout'
import { chart } from '../../theme'
import { oralBateman, kFromHalfLife, multiDose, cssAvg, linspace } from '../../lib/pk'
import { fmt } from '../../lib/stats'

const V = 30
const F = 0.8
const ka = 1.0
const DOSE_MIN = 50
const DOSE_MAX = 250
const TAU_MIN = 8
const TAU_MAX = 36
const THALF_MIN = 4
const THALF_MAX = 16
const N_DOSES = 12
const T_WINDOW = N_DOSES * TAU_MAX
// Stable ceiling pinned by DOSE (height param) at the *default* cadence (τ 12 h,
// t½ 10 h) — not the worst-case accumulation corner (max dose + shortest τ +
// longest t½), which is ~2× taller and buried the everyday curve in the bottom
// sliver. Max dose now fills the frame; pushing τ/t½ into heavy accumulation
// overshoots and clips cleanly. The 2–6 target window lands in the upper-middle.
const C_TOP = (() => {
  const k = kFromHalfLife(10)
  const single = (dt: number) => oralBateman(DOSE_MAX, F, V, ka, k, dt)
  const g = linspace(0, T_WINDOW, 400)
  return Math.max(...g.map((t) => multiDose(single, 12, N_DOSES, t))) * 0.82
})()
const DEFAULTS = { dose: 100, tau: 12, thalf: 10 }

/** Repeated pills settle into a rippling steady state around Css,avg. */
export default function MultiDoseOral() {
  const [dose, setDose] = useState(DEFAULTS.dose)
  const [tau, setTau] = useState(DEFAULTS.tau)
  const [thalf, setThalf] = useState(DEFAULTS.thalf)
  const nDoses = N_DOSES

  const k = kFromHalfLife(thalf)
  const CL = k * V
  const single = (dt: number) => oralBateman(dose, F, V, ka, k, dt)
  const tMax = T_WINDOW
  const grid = linspace(0, tMax, 500)
  const pts = grid.map((t) => ({ t, c: multiDose(single, tau, nDoses, t) }))
  const cavg = cssAvg(F, dose, CL, tau)

  // fluctuation over the last interval
  const lastStart = (nDoses - 1) * tau
  const lastPts = pts.filter((p) => p.t >= lastStart)
  const peak = Math.max(...lastPts.map((p) => p.c))
  const trough = Math.min(...lastPts.map((p) => p.c))
  const fluct = ((peak - trough) / cavg) * 100

  return (
    <ConceptLayout
      conceptId="multi-oral"
      onReset={() => {
        setDose(DEFAULTS.dose)
        setTau(DEFAULTS.tau)
        setThalf(DEFAULTS.thalf)
      }}
      formula={<FormulaBlock latex={`\\overline{C}_{ss} = \\frac{F\\,D}{CL\\cdot\\tau} = ${fmt(cavg, 2)}\\,\\text{mg/L}`} size={0.98} />}
      readouts={
        <>
          <StatReadout label="avg Css" value={`${fmt(cavg, 2)} mg/L`} color={chart.lime} size="lg" />
          <StatReadout label="peak / trough" value={`${fmt(peak, 1)} / ${fmt(trough, 1)}`} color={chart.gold} />
          <StatReadout label="fluctuation" value={`${fmt(fluct, 0)}%`} color={chart.coral} />
        </>
      }
      controls={
        <>
          <LabSlider emphasis="primary" label="dose" value={dose} onChange={setDose} min={DOSE_MIN} max={DOSE_MAX} step={10} format={(v) => `${v} mg`} />
          <LabSlider label="interval τ" value={tau} onChange={setTau} min={TAU_MIN} max={TAU_MAX} step={2} format={(v) => `${v} h`} color={chart.gold} />
          <LabSlider label="half-life" value={thalf} onChange={setThalf} min={THALF_MIN} max={THALF_MAX} step={1} format={(v) => `${v} h`} color={chart.coral} />
        </>
      }
      insight="Oral doses smooth into gentle peaks and troughs around the average. Shorter intervals (or longer half-life) flatten the ripple and keep levels inside the target window; stretch τ past the half-life and the swings grow."
      viz={
        <ConcCurve
          ariaLabel="Multiple oral doses reaching a rippling steady state"
          series={[{ points: pts, color: chart.lime, fill: true }]}
          tMax={tMax}
          cMax={C_TOP}
          band={{ lo: 2, hi: 6, label: 'target window' }}
          hlines={[{ c: cavg, color: chart.teal, label: 'avg Css', dash: true }]}
        />
      }
    />
  )
}
