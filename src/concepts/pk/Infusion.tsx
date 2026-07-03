import { useState } from 'react'
import FormControlLabel from '@mui/material/FormControlLabel'
import Switch from '@mui/material/Switch'
import ConceptLayout from '../../components/ConceptLayout'
import ConcCurve from '../../components/viz/ConcCurve'
import LabSlider from '../../components/controls/LabSlider'
import FormulaBlock from '../../components/FormulaBlock'
import StatReadout from '../../components/StatReadout'
import { chart } from '../../theme'
import { infusion, ivBolus, kFromCLV, halfLife, cssInfusion, linspace } from '../../lib/pk'
import { fmt } from '../../lib/stats'

const V = 35
const R0_MIN = 8
const R0_MAX = 40
const CL_MIN = 3
const CL_MAX = 10
const TINF_MAX = 96
// stable axes from slider ranges: tallest plateau = highest rate / lowest CL
const C_TOP = (R0_MAX / CL_MIN) * 1.05
const T_WINDOW = 132
const DEFAULTS = { R0: 20, CL: 5, tInf: 48, loading: false }

/** Zero-order infusion climbs to Css = R0/CL over ~4–5 half-lives. */
export default function Infusion() {
  const [R0, setR0] = useState(DEFAULTS.R0)
  const [CL, setCL] = useState(DEFAULTS.CL)
  const [tInf, setTInf] = useState(DEFAULTS.tInf)
  const [loading, setLoading] = useState(DEFAULTS.loading)

  const k = kFromCLV(CL, V)
  const Css = cssInfusion(R0, CL)
  const t12 = halfLife(k)
  const loadDose = Css * V // bolus that lands exactly at Css
  const tMax = T_WINDOW
  const grid = linspace(0, tMax, 240)
  const pts = grid.map((t) => ({
    t,
    c: infusion(R0, CL, V, t, tInf) + (loading ? ivBolus(loadDose, V, k, t) * (t <= tInf ? 1 : 0) + (loading && t > tInf ? ivBolus(loadDose, V, k, tInf) * Math.exp(-k * (t - tInf)) : 0) : 0),
  }))

  return (
    <ConceptLayout
      conceptId="infusion"
      onReset={() => {
        setR0(DEFAULTS.R0)
        setCL(DEFAULTS.CL)
        setTInf(DEFAULTS.tInf)
        setLoading(DEFAULTS.loading)
      }}
      formula={<FormulaBlock latex={`C_{ss} = \\frac{R_0}{CL} = \\frac{${fmt(R0, 0)}}{${fmt(CL, 1)}} = ${fmt(Css, 2)}\\,\\text{mg/L}`} size={0.98} />}
      readouts={
        <>
          <StatReadout label="steady state Css" value={`${fmt(Css, 2)} mg/L`} color={chart.lime} size="lg" />
          <StatReadout label="time to 90%" value={`${fmt(3.32 * t12, 0)} h`} color={chart.gold} />
          <StatReadout label="t½" value={`${fmt(t12, 1)} h`} color={chart.coral} />
        </>
      }
      controls={
        <>
          <LabSlider emphasis="primary" label="rate R₀" value={R0} onChange={setR0} min={R0_MIN} max={R0_MAX} step={2} format={(v) => `${v} mg/h`} />
          <LabSlider label="clearance" value={CL} onChange={setCL} min={CL_MIN} max={CL_MAX} step={0.5} format={(v) => `${fmt(v, 1)} L/h`} color={chart.coral} />
          <LabSlider label="infuse for" value={tInf} onChange={setTInf} min={12} max={TINF_MAX} step={6} format={(v) => `${v} h`} />
          <FormControlLabel control={<Switch checked={loading} onChange={(e) => setLoading(e.target.checked)} />} label="loading dose" />
        </>
      }
      insight="Level climbs to Css = R0/CL and it always takes about 4–5 half-lives to get there — the rate only sets the height, not the wait. A loading dose is the shortcut: a bolus that jumps straight to the plateau."
      viz={
        <ConcCurve
          ariaLabel="Infusion concentration approaching steady state"
          series={[{ points: pts, color: chart.lime, fill: true }]}
          tMax={tMax}
          cMax={C_TOP}
          hlines={[{ c: Css, color: chart.teal, label: 'Css', dash: true }]}
          vlines={[{ t: tInf, color: chart.gold, label: 'stop', dash: true }]}
        />
      }
    />
  )
}
