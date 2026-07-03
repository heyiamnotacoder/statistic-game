import { useState } from 'react'
import Stack from '@mui/material/Stack'
import Chip from '@mui/material/Chip'
import ConceptLayout from '../components/ConceptLayout'
import Chart from '../components/viz/Chart'
import LabSlider from '../components/controls/LabSlider'
import Knob from '../components/controls/Knob'
import FormulaBlock from '../components/FormulaBlock'
import StatReadout from '../components/StatReadout'
import { chart } from '../theme'
import { fmt, fmtPct } from '../lib/stats'

const DEFAULTS = { control: 20, rr: 0.6 }

/** Two wards of 100 patients: what a "40% risk reduction" actually buys. */
export default function RiskRatios() {
  const [control, setControl] = useState(DEFAULTS.control)
  const [rr, setRR] = useState(DEFAULTS.rr)

  const c = control / 100
  const t = Math.min(1, rr * c)
  const arr = c - t
  const nnt = arr > 1e-4 ? 1 / arr : Infinity
  const or = (t / (1 - t || 1e-9)) / (c / (1 - c || 1e-9))

  const cEvents = Math.round(c * 100)
  const tEvents = Math.round(t * 100)
  const saved = cEvents - tEvents

  return (
    <ConceptLayout
      conceptId="risk"
      onReset={() => {
        setControl(DEFAULTS.control)
        setRR(DEFAULTS.rr)
      }}
      formula={
        <FormulaBlock
          latex={`NNT = \\tfrac{1}{ARR} = \\tfrac{1}{${fmt(100 * c, 0)}\\% - ${fmt(100 * t, 0)}\\%} = ${Number.isFinite(nnt) ? fmt(nnt, 0) : '\\infty'}`}
          size={1.0}
        />
      }
      readouts={
        <>
          <StatReadout label="NNT — treat this many to save one" value={Number.isFinite(nnt) ? fmt(nnt, 0) : '∞'} color={chart.teal} size="lg" />
          <StatReadout label="risk ratio" value={fmt(rr, 2)} color={chart.violet} />
          <StatReadout label="odds ratio" value={fmt(or, 2)} />
          <StatReadout label="relative reduction" value={fmtPct(1 - rr, 0)} />
        </>
      }
      controls={
        <>
          <Stack direction="row" spacing={3} alignItems="center">
            <Knob
              label="risk ratio (treated ÷ control)"
              value={rr}
              onChange={setRR}
              min={0.2}
              max={2}
              step={0.05}
              format={(v) => fmt(v, 2)}
            />
            <Stack spacing={2} sx={{ flex: 1 }}>
              <LabSlider
                stacked
                emphasis="primary"
                label="control risk"
                value={control}
                onChange={setControl}
                min={1}
                max={50}
                step={1}
                format={(v) => `${v}%`}
              />
            </Stack>
          </Stack>
          <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
            <Chip size="small" label="event happened" sx={{ bgcolor: `${chart.coral}33`, color: '#F5A797' }} />
            <Chip size="small" label="event prevented by treatment" sx={{ bgcolor: `${chart.teal}33`, color: '#7BD3C4' }} />
            <Chip size="small" label="fine either way" sx={{ bgcolor: 'rgba(208,188,255,0.10)', color: 'text.secondary' }} />
          </Stack>
        </>
      }
      insight="The same 'RR 0.6' headline can mean saving 20 people per 100 — or fewer than 1 — depending on the baseline risk. Relative numbers advertise; absolute numbers treat."
      viz={
        <Chart ariaLabel="Two icon arrays of 100 patients comparing control and treated event risk">
          {(w, h) => {
            const gap = Math.max(28, w * 0.06)
            const mgT = 56
            const mgB = 40
            const cell = Math.min((w - gap - 48) / 20, (h - mgT - mgB) / 10)
            const gw = cell * 10
            const x0 = (w - (2 * gw + gap)) / 2
            const y0 = mgT + (h - mgT - mgB - cell * 10) / 2
            const grid = (ox: number, events: number, prevented: number, title: string, sub: string) => (
              <g>
                <text x={ox + gw / 2} y={y0 - 26} textAnchor="middle" fill={chart.ink} style={{ fontSize: 14, fontWeight: 700, fontFamily: '"Figtree", sans-serif' }}>
                  {title}
                </text>
                <text x={ox + gw / 2} y={y0 - 8} textAnchor="middle" fill={chart.label} style={{ fontSize: 12, fontFamily: '"Figtree", sans-serif' }}>
                  {sub}
                </text>
                {Array.from({ length: 100 }, (_, i) => {
                  const col = i % 10
                  const row = Math.floor(i / 10)
                  const fill =
                    i < events ? chart.coral : i < events + prevented ? chart.teal : 'rgba(208,188,255,0.13)'
                  return (
                    <rect
                      key={i}
                      x={ox + col * cell + 1.5}
                      y={y0 + row * cell + 1.5}
                      width={cell - 3}
                      height={cell - 3}
                      rx={Math.min(6, cell / 4)}
                      fill={fill}
                    />
                  )
                })}
              </g>
            )
            return (
              <g>
                {grid(x0, cEvents, 0, 'Without treatment', `${cEvents} of 100 have the event`)}
                {grid(
                  x0 + gw + gap,
                  tEvents,
                  Math.max(0, saved),
                  'With treatment',
                  saved >= 0 ? `${tEvents} events · ${saved} prevented` : `${tEvents} events · ${-saved} extra`,
                )}
              </g>
            )
          }}
        </Chart>
      }
    />
  )
}
