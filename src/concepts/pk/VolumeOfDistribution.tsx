import { useState } from 'react'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import ConceptLayout from '../../components/ConceptLayout'
import Chart from '../../components/viz/Chart'
import BucketDiagram from '../../components/viz/BucketDiagram'
import LabSlider from '../../components/controls/LabSlider'
import FormulaBlock from '../../components/FormulaBlock'
import StatReadout from '../../components/StatReadout'
import { chart } from '../../theme'
import { fmt } from '../../lib/stats'

const DEFAULTS = { dose: 100, V: 30 }

/** Vd is the apparent bucket size: the same dose in a bigger bucket reads lower. */
export default function VolumeOfDistribution() {
  const [dose, setDose] = useState(DEFAULTS.dose)
  const [V, setV] = useState(DEFAULTS.V)
  const C0 = dose / V

  return (
    <ConceptLayout
      conceptId="vd"
      onReset={() => {
        setDose(DEFAULTS.dose)
        setV(DEFAULTS.V)
      }}
      formula={<FormulaBlock latex={`V_d = \\frac{\\text{Dose}}{C_0} \\;\\Rightarrow\\; C_0 = \\frac{${dose}}{${fmt(V, 0)}} = ${fmt(C0, 2)}\\,\\text{mg/L}`} size={0.98} />}
      readouts={
        <>
          <StatReadout label="C₀ measured" value={`${fmt(C0, 2)} mg/L`} color={chart.lime} size="lg" />
          <StatReadout label="Vd" value={`${fmt(V, 0)} L`} color={chart.teal} />
          <StatReadout label="dose" value={`${dose} mg`} />
        </>
      }
      controls={
        <>
          <LabSlider label="dose" value={dose} onChange={setDose} min={20} max={400} step={10} format={(v) => `${v} mg`} />
          <LabSlider emphasis="primary" label="Vd" value={V} onChange={setV} min={5} max={120} step={1} format={(v) => `${v} L`} color={chart.teal} />
          <Box>
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
              Vd isn't a real volume — it's the size the body <em>acts</em> like, linking the dose you gave to the concentration you measure.
            </Typography>
          </Box>
        </>
      }
      insight="Drop the same dose into a bigger bucket and the concentration reads lower. A drug that hides in tissues has a huge apparent Vd — sometimes larger than the whole body."
      viz={
        <Chart ariaLabel="Bucket whose size is the volume of distribution">
          {(w, h) => {
            // bucket width scales gently with Vd so the analogy is visible
            const wFrac = 0.16 + 0.42 * Math.min(1, (V - 5) / 115)
            const cScale = C0 / 6 // fill relative to a nominal high concentration
            return (
              <g>
                <BucketDiagram
                  width={w}
                  height={h * 0.82}
                  tanks={[
                    {
                      id: 'body',
                      label: `Vd = ${fmt(V, 0)} L`,
                      amount: Math.min(1, cScale),
                      max: 1,
                      x: 0.5 - wFrac / 2,
                      y: 0.28,
                      w: wFrac,
                      h: 0.5,
                      color: chart.lime,
                    },
                  ]}
                />
                <text x={w / 2} y={h * 0.2} textAnchor="middle" fill={chart.ink} style={{ fontFamily: '"DM Mono", monospace', fontSize: 22 }}>
                  C₀ = {fmt(C0, 2)} mg/L
                </text>
                <text x={w / 2} y={h * 0.2 + 22} textAnchor="middle" fill={chart.label} style={{ fontSize: 12, fontFamily: '"Figtree", sans-serif' }}>
                  fill height = concentration
                </text>
              </g>
            )
          }}
        </Chart>
      }
    />
  )
}
