import { useMemo, useState } from 'react'
import Box from '@mui/material/Box'
import Chip from '@mui/material/Chip'
import ConceptLayout from '../../components/ConceptLayout'
import ConcCurve from '../../components/viz/ConcCurve'
import LabSlider from '../../components/controls/LabSlider'
import Segmented from '../../components/controls/Segmented'
import Typography from '@mui/material/Typography'
import FormulaBlock from '../../components/FormulaBlock'
import StatReadout from '../../components/StatReadout'
import { chart } from '../../theme'
import { michaelisMentenCurve, ivBolus, linspace } from '../../lib/pk'
import { fmt } from '../../lib/stats'

const V = 40
const DOSE_MIN = 100
const DOSE_MAX = 600
const C_TOP = (DOSE_MAX / V) * 1.05 // stable frame; bigger dose fills more of it
const DEFAULTS = { dose: 300, Vmax: 8, Km: 4 }

/** When the eliminating enzyme saturates, doubling the dose more than doubles exposure. */
export default function MichaelisMenten() {
  const [dose, setDose] = useState(DEFAULTS.dose)
  const [Vmax, setVmax] = useState(DEFAULTS.Vmax)
  const [Km, setKm] = useState(DEFAULTS.Km)
  const [scale, setScale] = useState<'linear' | 'log'>('linear')

  const tMax = 48
  const grid = useMemo(() => linspace(0, tMax, 240), [])
  const C0 = dose / V
  const mm = michaelisMentenCurve(dose, V, Vmax, Km, grid)
  const mmPts = grid.map((t, i) => ({ t, c: Math.max(0, mm[i]) }))
  // linear reference at low-concentration clearance CL = Vmax*V/Km
  const kLin = Vmax / Km
  const linPts = grid.map((t) => ({ t, c: ivBolus(dose, V, kLin, t) }))

  const saturated = C0 > Km

  return (
    <ConceptLayout
      conceptId="michaelis-menten"
      onReset={() => {
        setDose(DEFAULTS.dose)
        setVmax(DEFAULTS.Vmax)
        setKm(DEFAULTS.Km)
        setScale('linear')
      }}
      formula={<FormulaBlock latex={`\\frac{dC}{dt} = -\\frac{V_{max}\\,C}{K_m + C}`} size={1.0} />}
      readouts={
        <>
          <StatReadout label="C₀ vs Km" value={`${fmt(C0, 1)} / ${fmt(Km, 1)}`} color={chart.lime} size="lg" />
          <StatReadout label="Vmax" value={`${fmt(Vmax, 1)}`} color={chart.gold} />
          <StatReadout label="linear CL" value={`${fmt(kLin * V, 1)} L/h`} color={chart.teal} />
        </>
      }
      controls={
        <>
          <LabSlider emphasis="primary" label="dose" value={dose} onChange={setDose} min={DOSE_MIN} max={DOSE_MAX} step={25} format={(v) => `${v} mg`} />
          <LabSlider label="Vmax" value={Vmax} onChange={setVmax} min={2} max={20} step={0.5} format={(v) => `${fmt(v, 1)}`} color={chart.gold} />
          <LabSlider label="Km" value={Km} onChange={setKm} min={1} max={20} step={0.5} format={(v) => `${fmt(v, 1)}`} />
          <Box>
            <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 600, mb: 1 }}>axis</Typography>
            <Segmented value={scale} onChange={setScale} options={[{ value: 'linear', label: 'Linear' }, { value: 'log', label: 'Semi-log' }]} />
          </Box>
          <Chip label={saturated ? 'saturated: C₀ > Km — nonlinear' : 'first-order region: C₀ < Km'} sx={{ alignSelf: 'flex-start', bgcolor: saturated ? chart.coralSoft : 'rgba(208,188,255,0.10)', color: saturated ? '#F5A797' : 'text.secondary', fontWeight: 700 }} />
        </>
      }
      insight="At low levels the enzyme keeps up and elimination looks first-order (dashed line). Push the concentration above Km and the enzyme saturates — clearance falls, the top of the curve goes almost straight, and a small dose bump sends exposure soaring. This is why phenytoin is dangerous to titrate."
      viz={
        <ConcCurve
          ariaLabel="Michaelis-Menten nonlinear elimination curve"
          series={[
            { points: linPts, color: chart.label, dashed: true, width: 1.8 },
            { points: mmPts, color: saturated ? chart.coral : chart.lime, fill: scale === 'linear' },
          ]}
          tMax={tMax}
          cMax={scale === 'log' ? C0 * 1.05 : C_TOP}
          cMin={C_TOP / 200}
          log={scale === 'log'}
        />
      }
    />
  )
}
