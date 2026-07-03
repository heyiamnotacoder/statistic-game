import { useState } from 'react'
import ConceptLayout from '../../components/ConceptLayout'
import ConcCurve from '../../components/viz/ConcCurve'
import LabSlider from '../../components/controls/LabSlider'
import FormulaBlock from '../../components/FormulaBlock'
import StatReadout from '../../components/StatReadout'
import { chart } from '../../theme'
import { oralBateman, tmaxBateman, linspace } from '../../lib/pk'
import { fmt } from '../../lib/stats'

const V = 30
const DOSE = 100
const KA_MIN = 0.1
const KA_MAX = 2.5
const K_MIN = 0.03
const K_MAX = 0.6
const T_WINDOW = 48
// tallest peak: fast absorption, slow elimination, full F
const C_TOP = oralBateman(DOSE, 1, V, KA_MAX, K_MIN, tmaxBateman(KA_MAX, K_MIN)) * 1.12
const DEFAULTS = { ka: 1.0, k: 0.15, F: 0.8 }

/** The Bateman curve: absorption fills the blood while elimination drains it. */
export default function OralAbsorption() {
  const [ka, setKa] = useState(DEFAULTS.ka)
  const [k, setK] = useState(DEFAULTS.k)
  const [F, setF] = useState(DEFAULTS.F)
  const dose = DOSE

  const tmax = tmaxBateman(ka, k)
  const cmax = oralBateman(dose, F, V, ka, k, tmax)
  const tMax = T_WINDOW
  const grid = linspace(0, tMax, 240)
  const pts = grid.map((t) => ({ t, c: oralBateman(dose, F, V, ka, k, t) }))

  return (
    <ConceptLayout
      conceptId="oral-absorption"
      onReset={() => {
        setKa(DEFAULTS.ka)
        setK(DEFAULTS.k)
        setF(DEFAULTS.F)
      }}
      formula={<FormulaBlock latex={`C(t) = \\frac{F D\\,k_a}{V(k_a-k)}\\left(e^{-kt} - e^{-k_a t}\\right)`} size={0.9} />}
      readouts={
        <>
          <StatReadout label="Cmax" value={`${fmt(cmax, 2)} mg/L`} color={chart.lime} size="lg" />
          <StatReadout label="Tmax" value={`${fmt(tmax, 1)} h`} color={chart.gold} />
          <StatReadout label="ka / k" value={fmt(ka / k, 1)} color={chart.teal} />
        </>
      }
      controls={
        <>
          <LabSlider emphasis="primary" label="abs. ka" value={ka} onChange={setKa} min={KA_MIN} max={KA_MAX} step={0.1} format={(v) => `${fmt(v, 1)} /h`} color={chart.gold} />
          <LabSlider label="elim. k" value={k} onChange={setK} min={K_MIN} max={K_MAX} step={0.01} format={(v) => `${fmt(v, 2)} /h`} color={chart.coral} />
          <LabSlider label="fraction F" value={F} onChange={setF} min={0.1} max={1} step={0.05} format={(v) => `${Math.round(v * 100)}%`} />
        </>
      }
      insight="Two opposing rates: absorption (ka) lifts the curve, elimination (k) drops it. They balance at Tmax. Faster absorption gives an earlier, higher peak — but the same total exposure if F is unchanged."
      viz={
        <ConcCurve
          ariaLabel="Oral absorption Bateman curve with Cmax and Tmax"
          series={[{ points: pts, color: chart.lime, fill: true }]}
          tMax={tMax}
          cMax={C_TOP}
          vlines={[{ t: tmax, color: chart.gold, label: `Tmax ${fmt(tmax, 1)}h`, dash: true }]}
          hlines={[{ c: cmax, color: chart.lime, label: 'Cmax', dash: true }]}
        />
      }
    />
  )
}
