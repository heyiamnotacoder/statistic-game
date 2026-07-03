import { useState } from 'react'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import ConceptLayout from '../../components/ConceptLayout'
import Chart, { XAxis } from '../../components/viz/Chart'
import LabSlider from '../../components/controls/LabSlider'
import Segmented from '../../components/controls/Segmented'
import FormulaBlock from '../../components/FormulaBlock'
import StatReadout from '../../components/StatReadout'
import { chart } from '../../theme'
import { emax as emaxFn } from '../../lib/pk'
import { fmt } from '../../lib/stats'

const CMAX = 100
const CMIN = 0.3
const EMAX_MAX = 120
const DEFAULTS = { Emax: 100, EC50: 15, hill: 1.5, E0: 5 }

/** The concentration–effect curve: effect saturates as receptors fill. */
export default function Emax() {
  const [Emax, setEmax] = useState(DEFAULTS.Emax)
  const [EC50, setEC50] = useState(DEFAULTS.EC50)
  const [hill, setHill] = useState(DEFAULTS.hill)
  const [scale, setScale] = useState<'linear' | 'log'>('log')
  const E0 = DEFAULTS.E0

  return (
    <ConceptLayout
      conceptId="emax"
      onReset={() => {
        setEmax(DEFAULTS.Emax)
        setEC50(DEFAULTS.EC50)
        setHill(DEFAULTS.hill)
        setScale('log')
      }}
      formula={<FormulaBlock latex={`E = E_0 + \\frac{E_{max}\\,C^{h}}{EC_{50}^{h} + C^{h}}`} size={0.94} />}
      readouts={
        <>
          <StatReadout label="EC50" value={`${fmt(EC50, 1)} mg/L`} color={chart.lime} size="lg" />
          <StatReadout label="Emax" value={fmt(Emax, 0)} color={chart.gold} />
          <StatReadout label="Hill" value={fmt(hill, 1)} color={chart.teal} />
        </>
      }
      controls={
        <>
          <LabSlider label="Emax" value={Emax} onChange={setEmax} min={20} max={EMAX_MAX} step={5} />
          <LabSlider emphasis="primary" label="EC50" value={EC50} onChange={setEC50} min={2} max={60} step={1} format={(v) => `${v} mg/L`} color={chart.lime} />
          <LabSlider label="Hill h" value={hill} onChange={setHill} min={0.5} max={5} step={0.1} format={(v) => fmt(v, 1)} color={chart.teal} />
          <Box>
            <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 600, mb: 1 }}>concentration axis</Typography>
            <Segmented value={scale} onChange={setScale} options={[{ value: 'linear', label: 'Linear' }, { value: 'log', label: 'Log C' }]} />
          </Box>
        </>
      }
      insight="Effect doesn't rise forever — once receptors saturate you hit Emax. EC50 is the concentration for half-maximal effect; the Hill slope sets how switch-like the response is. On a log-concentration axis the curve becomes the classic S."
      viz={
        <Chart ariaLabel="Concentration versus effect Emax curve">
          {(w, h) => {
            const mg = { l: 50, r: 20, t: 24, b: 48 }
            const pw = w - mg.l - mg.r
            const ph = h - mg.t - mg.b
            const top = E0 + EMAX_MAX * 1.05
            const xOf = (C: number) => {
              if (scale === 'log') {
                const lo = Math.log10(CMIN), hi = Math.log10(CMAX)
                return mg.l + ((Math.log10(Math.max(C, CMIN)) - lo) / (hi - lo)) * pw
              }
              return mg.l + (C / CMAX) * pw
            }
            const ys = (E: number) => mg.t + ph - (E / top) * ph
            const N = 200
            const pts: string[] = []
            for (let i = 0; i <= N; i++) {
              const C = scale === 'log' ? CMIN * Math.pow(CMAX / CMIN, i / N) : (CMAX * i) / N
              pts.push(`${i ? 'L' : 'M'} ${xOf(C)} ${ys(emaxFn(C, E0, Emax, EC50, hill))}`)
            }
            const halfMax = E0 + Emax / 2
            const xticks = scale === 'log' ? [0.3, 1, 3, 10, 30, 100] : [0, 25, 50, 75, 100]
            return (
              <g>
                {[0, top / 2, top].map((e, i) => (
                  <line key={i} x1={mg.l} x2={mg.l + pw} y1={ys(e)} y2={ys(e)} stroke={chart.grid} />
                ))}
                <line x1={mg.l} x2={mg.l + pw} y1={ys(E0 + Emax)} y2={ys(E0 + Emax)} stroke={chart.gold} strokeWidth={1.5} strokeDasharray="6 5" opacity={0.7} />
                <text x={mg.l + 6} y={ys(E0 + Emax) - 6} fill={chart.gold} style={{ fontSize: 11, fontWeight: 600, fontFamily: '"Figtree", sans-serif' }}>Emax</text>
                <line x1={xOf(EC50)} x2={xOf(EC50)} y1={mg.t + ph} y2={ys(halfMax)} stroke={chart.lime} strokeWidth={1.5} strokeDasharray="6 5" opacity={0.8} />
                <line x1={mg.l} x2={xOf(EC50)} y1={ys(halfMax)} y2={ys(halfMax)} stroke={chart.lime} strokeWidth={1.5} strokeDasharray="6 5" opacity={0.8} />
                <text x={xOf(EC50)} y={mg.t + ph + 16} textAnchor="middle" fill={chart.lime} style={{ fontSize: 11, fontWeight: 700, fontFamily: '"Figtree", sans-serif' }}>EC50</text>
                <path d={pts.join(' ')} fill="none" stroke={chart.teal} strokeWidth={3} strokeLinejoin="round" />
                <XAxis ticks={xticks} y={mg.t + ph} scale={xOf} format={(t) => (t >= 1 ? String(t) : t.toFixed(1))} />
                <text x={mg.l + pw / 2} y={h - 6} textAnchor="middle" fill={chart.label} style={{ fontSize: 12, fontWeight: 600, fontFamily: '"Figtree", sans-serif' }}>concentration (mg/L)</text>
                <text x={14} y={mg.t + ph / 2} textAnchor="middle" fill={chart.label} transform={`rotate(-90 14 ${mg.t + ph / 2})`} style={{ fontSize: 12, fontWeight: 600, fontFamily: '"Figtree", sans-serif' }}>effect</text>
              </g>
            )
          }}
        </Chart>
      }
    />
  )
}
