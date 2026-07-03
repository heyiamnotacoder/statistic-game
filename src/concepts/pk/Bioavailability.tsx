import { useState } from 'react'
import ConceptLayout from '../../components/ConceptLayout'
import ConcCurve from '../../components/viz/ConcCurve'
import LabSlider from '../../components/controls/LabSlider'
import FormulaBlock from '../../components/FormulaBlock'
import StatReadout from '../../components/StatReadout'
import { chart } from '../../theme'
import { ivBolus, oralBateman, linspace } from '../../lib/pk'
import { fmt, fmtPct } from '../../lib/stats'

const V = 30
const k = 0.12
const DEFAULTS = { F: 0.6, ka: 0.9, dose: 100 }

/** Bioavailability F: how much of an oral dose reaches the blood vs IV. */
export default function Bioavailability() {
  const [F, setF] = useState(DEFAULTS.F)
  const [ka, setKa] = useState(DEFAULTS.ka)
  const dose = DEFAULTS.dose

  const tMax = 40
  const grid = linspace(0, tMax, 240)
  const iv = grid.map((t) => ({ t, c: ivBolus(dose, V, k, t) }))
  const oral = grid.map((t) => ({ t, c: oralBateman(dose, F, V, ka, k, t) }))

  // AUCs by trapezoid (same dose, so AUC ratio = F)
  const trap = (pts: { t: number; c: number }[]) => {
    let a = 0
    for (let i = 1; i < pts.length; i++) a += ((pts[i - 1].c + pts[i].c) / 2) * (pts[i].t - pts[i - 1].t)
    return a
  }
  const aucIV = trap(iv)
  const aucOral = trap(oral)
  const Fobs = aucOral / aucIV

  return (
    <ConceptLayout
      conceptId="bioavailability"
      onReset={() => {
        setF(DEFAULTS.F)
        setKa(DEFAULTS.ka)
      }}
      formula={<FormulaBlock latex={`F = \\frac{AUC_{\\text{oral}}}{AUC_{\\text{IV}}} = ${fmt(Fobs, 2)}`} size={1.0} />}
      readouts={
        <>
          <StatReadout label="bioavailability F" value={fmtPct(Fobs, 0)} color={chart.lime} size="lg" />
          <StatReadout label="AUC oral" value={fmt(aucOral, 0)} color={chart.gold} />
          <StatReadout label="AUC IV" value={fmt(aucIV, 0)} color={chart.teal} />
        </>
      }
      controls={
        <>
          <LabSlider emphasis="primary" label="fraction F" value={F} onChange={setF} min={0.1} max={1} step={0.05} format={(v) => fmtPct(v, 0)} />
          <LabSlider label="abs. rate ka" value={ka} onChange={setKa} min={0.2} max={2} step={0.1} format={(v) => `${fmt(v, 1)} /h`} color={chart.gold} />
        </>
      }
      insight="Same dose, two routes. IV puts 100% in the blood instantly; the oral curve is lower and rounder because absorption takes time and first-pass metabolism skims some off. The ratio of the areas is F."
      viz={
        <ConcCurve
          ariaLabel="Oral versus IV concentration curves comparing areas"
          series={[
            { points: iv, color: chart.teal, fill: true, label: 'IV' },
            { points: oral, color: chart.gold, fill: true, label: 'oral' },
          ]}
          tMax={tMax}
          cMax={(dose / V) * 1.05}
        />
      }
    />
  )
}
