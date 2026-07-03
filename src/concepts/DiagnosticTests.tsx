import { useState } from 'react'
import Stack from '@mui/material/Stack'
import Chip from '@mui/material/Chip'
import ConceptLayout from '../components/ConceptLayout'
import Chart from '../components/viz/Chart'
import LabSlider from '../components/controls/LabSlider'
import FormulaBlock from '../components/FormulaBlock'
import StatReadout from '../components/StatReadout'
import { chart } from '../theme'
import { fmt, fmtPct } from '../lib/stats'

const POP = 1000
const COLS = 40
const ROWS = POP / COLS
const DEFAULTS = { prev: 10, sens: 90, spec: 90 }

const CELL_COLORS = {
  TP: chart.violet,
  FN: chart.coral,
  FP: chart.gold,
  TN: 'rgba(208,188,255,0.13)',
} as const

/** 1,000 people, one test. Slide the prevalence and watch PPV collapse. */
export default function DiagnosticTests() {
  const [prev, setPrev] = useState(DEFAULTS.prev)
  const [sens, setSens] = useState(DEFAULTS.sens)
  const [spec, setSpec] = useState(DEFAULTS.spec)

  const p = prev / 100
  const se = sens / 100
  const sp = spec / 100

  const D = Math.round(p * POP)
  const TP = Math.round(se * D)
  const FN = D - TP
  const TN = Math.round(sp * (POP - D))
  const FP = POP - D - TN

  const ppv = (se * p) / (se * p + (1 - sp) * (1 - p) || 1)
  const npv = (sp * (1 - p)) / (sp * (1 - p) + (1 - se) * p || 1)

  // grid layout: diseased block first (TP then FN), then healthy (FP then TN)
  const kindOf = (i: number): keyof typeof CELL_COLORS =>
    i < TP ? 'TP' : i < TP + FN ? 'FN' : i < TP + FN + FP ? 'FP' : 'TN'

  return (
    <ConceptLayout
      conceptId="diagnostic"
      onReset={() => {
        setPrev(DEFAULTS.prev)
        setSens(DEFAULTS.sens)
        setSpec(DEFAULTS.spec)
      }}
      formula={
        <FormulaBlock
          latex={`PPV = \\frac{TP}{TP + FP} = \\frac{${TP}}{${TP} + ${FP}} = ${fmt(ppv, 2)}`}
          size={1.02}
        />
      }
      readouts={
        <>
          <StatReadout label="PPV — a positive is real" value={fmtPct(ppv)} color={chart.violet} size="lg" />
          <StatReadout label="NPV — a negative is real" value={fmtPct(npv)} color={chart.teal} />
        </>
      }
      controls={
        <>
          <LabSlider
            emphasis="primary"
            label="prevalence"
            value={prev}
            onChange={setPrev}
            min={0.5}
            max={50}
            step={0.5}
            format={(v) => `${fmt(v, 1)}%`}
          />
          <LabSlider
            label="sensitivity"
            value={sens}
            onChange={setSens}
            min={50}
            max={100}
            step={1}
            format={(v) => `${v}%`}
          />
          <LabSlider
            label="specificity"
            value={spec}
            onChange={setSpec}
            min={50}
            max={100}
            step={1}
            format={(v) => `${v}%`}
          />
          <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
            <Chip size="small" label={`true positive · ${TP}`} sx={{ bgcolor: `${chart.violet}33`, color: '#CBB7FA' }} />
            <Chip size="small" label={`missed case · ${FN}`} sx={{ bgcolor: `${chart.coral}33`, color: '#F5A797' }} />
            <Chip size="small" label={`false alarm · ${FP}`} sx={{ bgcolor: `${chart.gold}33`, color: '#E3BC7A' }} />
            <Chip size="small" label={`true negative · ${TN}`} sx={{ bgcolor: 'rgba(208,188,255,0.10)', color: 'text.secondary' }} />
          </Stack>
        </>
      }
      insight="Drop prevalence to 1% with this same 'good' test: false alarms swamp the true positives. A test result means nothing without the base rate."
      viz={
        <Chart ariaLabel={`Icon array of ${POP} people showing test outcomes`}>
          {(w, h) => {
            const mg = 26
            const cell = Math.min((w - 2 * mg) / COLS, (h - 2 * mg - 30) / ROWS)
            const gw = cell * COLS
            const gh = cell * ROWS
            const x0 = (w - gw) / 2
            const y0 = (h - gh) / 2
            return (
              <g>
                {Array.from({ length: POP }, (_, i) => {
                  const kind = kindOf(i)
                  const col = i % COLS
                  const row = Math.floor(i / COLS)
                  return (
                    <rect
                      key={i}
                      x={x0 + col * cell + 1}
                      y={y0 + row * cell + 1}
                      width={cell - 2}
                      height={cell - 2}
                      rx={Math.min(5, cell / 4)}
                      fill={CELL_COLORS[kind]}
                    >
                      <title>{{ TP: 'true positive', FN: 'sick but missed', FP: 'healthy, false alarm', TN: 'true negative' }[kind]}</title>
                    </rect>
                  )
                })}
                <text
                  x={w / 2}
                  y={y0 + gh + 24}
                  textAnchor="middle"
                  fill={chart.label}
                  style={{ fontSize: 12.5, fontFamily: '"Figtree", sans-serif', fontWeight: 600 }}
                >
                  1,000 people · {D} actually have the disease · {TP + FP} test positive
                </text>
              </g>
            )
          }}
        </Chart>
      }
    />
  )
}
