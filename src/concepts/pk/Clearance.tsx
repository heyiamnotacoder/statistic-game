import { useState } from 'react'
import ConceptLayout from '../../components/ConceptLayout'
import ConcCurve from '../../components/viz/ConcCurve'
import LabSlider from '../../components/controls/LabSlider'
import FormulaBlock from '../../components/FormulaBlock'
import StatReadout from '../../components/StatReadout'
import { chart } from '../../theme'
import { ivBolus, kFromCLV, halfLife, linspace } from '../../lib/pk'
import { fmt } from '../../lib/stats'

const DOSE = 100
const V_MIN = 20
const V_MAX = 80
const CL_MIN = 2
const CL_MAX = 20
// stable axes from slider ranges
const C_TOP = (DOSE / V_MIN) * 1.05 // smallest bucket = tallest C0
const T_WINDOW = 60
const DEFAULTS = { clBase: 6, V: 40, crcl: 100 }

/**
 * Clearance is the tap draining the bucket. A renal covariate (CrCl) scales
 * the filtration part of CL, so kidney function bends the whole curve.
 */
export default function Clearance() {
  const [clBase, setClBase] = useState(DEFAULTS.clBase)
  const [V, setV] = useState(DEFAULTS.V)
  const [crcl, setCrcl] = useState(DEFAULTS.crcl)
  const dose = DOSE

  // half of CL is renal and scales with CrCl (normal 100 mL/min); half non-renal
  const CL = clBase * (0.5 + 0.5 * (crcl / 100))
  const k = kFromCLV(CL, V)
  const AUC = dose / CL
  const tMax = T_WINDOW
  const grid = linspace(0, tMax, 200)
  const pts = grid.map((t) => ({ t, c: ivBolus(dose, V, k, t) }))

  return (
    <ConceptLayout
      conceptId="clearance"
      onReset={() => {
        setClBase(DEFAULTS.clBase)
        setV(DEFAULTS.V)
        setCrcl(DEFAULTS.crcl)
      }}
      formula={<FormulaBlock latex={`CL = k\\cdot V = ${fmt(CL, 1)}\\,\\text{L/h}, \\quad AUC = \\frac{\\text{Dose}}{CL} = ${fmt(AUC, 1)}`} size={0.94} />}
      readouts={
        <>
          <StatReadout label="clearance" value={`${fmt(CL, 1)} L/h`} color={chart.lime} size="lg" />
          <StatReadout label="AUC" value={fmt(AUC, 1)} color={chart.teal} />
          <StatReadout label="t½" value={`${fmt(halfLife(k), 1)} h`} color={chart.coral} />
        </>
      }
      controls={
        <>
          <LabSlider emphasis="primary" label="CL (intrinsic)" value={clBase} onChange={setClBase} min={CL_MIN} max={CL_MAX} step={0.5} format={(v) => `${fmt(v, 1)} L/h`} />
          <LabSlider label="Vd" value={V} onChange={setV} min={V_MIN} max={V_MAX} step={1} format={(v) => `${v} L`} />
          <LabSlider
            label="renal fn"
            value={crcl}
            onChange={setCrcl}
            min={10}
            max={130}
            step={5}
            format={(v) => `${v} mL/min`}
            color={chart.coral}
          />
        </>
      }
      insight="Clearance is the volume scrubbed clean per hour — the tap draining the bucket. It sets total exposure (AUC = Dose/CL). Drop renal function and CL falls, the curve lifts, exposure climbs: that's why we dose-adjust in kidney disease."
      viz={
        <ConcCurve
          ariaLabel="Concentration-time curve driven by clearance"
          series={[{ points: pts, color: chart.lime, fill: true, label: 'AUC = exposure' }]}
          tMax={tMax}
          cMax={C_TOP}
        />
      }
    />
  )
}
