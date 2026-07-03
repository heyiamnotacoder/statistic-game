import { useMemo, useState } from 'react'
import Stack from '@mui/material/Stack'
import Button from '@mui/material/Button'
import ConceptLayout from '../components/ConceptLayout'
import Chart, { XAxis } from '../components/viz/Chart'
import LabSlider from '../components/controls/LabSlider'
import Knob from '../components/controls/Knob'
import FormulaBlock from '../components/FormulaBlock'
import StatReadout from '../components/StatReadout'
import { chart } from '../theme'
import { simulateArm, kaplanMeier, atRiskAt, kmMedian, type Subject, type KMPoint } from '../lib/km'
import { fmt } from '../lib/stats'

const HORIZON = 36 // months
const DEFAULTS = { hr: 0.6, median: 10, n: 80, censor: 0.2 }
const RISK_TICKS = [0, 6, 12, 18, 24, 30, 36]

/** Two arms of a trial racing the clock. The knob is the hazard ratio. */
export default function Survival() {
  const [hr, setHR] = useState(DEFAULTS.hr)
  const [med, setMed] = useState(DEFAULTS.median)
  const [n, setN] = useState(DEFAULTS.n)
  const [censor, setCensor] = useState(DEFAULTS.censor)
  const [seed, setSeed] = useState(1)

  const arms = useMemo(() => {
    const control = simulateArm(seed * 13 + 5, n, med, censor, HORIZON)
    const treated = simulateArm(seed * 13 + 6, n, med / hr, censor, HORIZON)
    return {
      control: { subjects: control, km: kaplanMeier(control) },
      treated: { subjects: treated, km: kaplanMeier(treated) },
    }
  }, [seed, n, med, censor, hr])

  const medC = kmMedian(arms.control.km)
  const medT = kmMedian(arms.treated.km)
  const events = (s: Subject[]) => s.filter((x) => x.event).length

  return (
    <ConceptLayout
      conceptId="survival"
      onReset={() => {
        setHR(DEFAULTS.hr)
        setMed(DEFAULTS.median)
        setN(DEFAULTS.n)
        setCensor(DEFAULTS.censor)
      }}
      formula={
        <FormulaBlock
          latex={`HR = \\frac{\\lambda_{\\text{treated}}}{\\lambda_{\\text{control}}} = ${fmt(hr, 2)}`}
        />
      }
      readouts={
        <>
          <StatReadout label="median · treated" value={medT ? `${fmt(medT, 1)} mo` : `> ${HORIZON} mo`} color={chart.violet} />
          <StatReadout label="median · control" value={medC ? `${fmt(medC, 1)} mo` : `> ${HORIZON} mo`} color={chart.coral} />
          <StatReadout label="events" value={`${events(arms.treated.subjects)} vs ${events(arms.control.subjects)}`} />
        </>
      }
      controls={
        <>
          <Stack direction="row" spacing={3} alignItems="center">
            <Knob
              label="hazard ratio"
              value={hr}
              onChange={setHR}
              min={0.3}
              max={2}
              step={0.05}
              format={(v) => fmt(v, 2)}
            />
            <Stack spacing={2} sx={{ flex: 1 }}>
              <LabSlider
                stacked
                emphasis="primary"
                label="control median"
                value={med}
                onChange={setMed}
                min={4}
                max={24}
                step={1}
                format={(v) => `${v} mo`}
              />
              <LabSlider stacked label="n per arm" value={n} onChange={setN} min={20} max={200} step={10} />
            </Stack>
          </Stack>
          <LabSlider
            label="censoring"
            value={censor}
            onChange={setCensor}
            min={0}
            max={0.5}
            step={0.05}
            format={(v) => `${Math.round(v * 100)}%`}
          />
          <Button variant="outlined" size="small" onClick={() => setSeed((s) => s + 1)} sx={{ alignSelf: 'flex-start' }}>
            Rerun the trial
          </Button>
        </>
      }
      insight="HR 0.6 means that at every single moment, treated patients face 60% of the control group's risk. Ticks are censored patients — alive when we lost sight of them, not failures."
      viz={
        <Chart ariaLabel="Kaplan-Meier survival curves for treated and control arms with at-risk table">
          {(w, h) => {
            const mg = { l: 46, r: 24, t: 34, b: 108 }
            const pw = w - mg.l - mg.r
            const ph = h - mg.t - mg.b
            const xs = (t: number) => mg.l + (t / HORIZON) * pw
            const ys = (s: number) => mg.t + (1 - s) * ph
            const baseline = mg.t + ph

            const stepPath = (pts: KMPoint[]) => {
              let d = `M ${xs(0)} ${ys(1)}`
              for (let i = 1; i < pts.length; i++) {
                d += ` L ${xs(pts[i].t)} ${ys(pts[i - 1].s)} L ${xs(pts[i].t)} ${ys(pts[i].s)}`
              }
              const last = pts[pts.length - 1]
              d += ` L ${xs(HORIZON)} ${ys(last.s)}`
              return d
            }

            const survAt = (pts: KMPoint[], t: number) => {
              let s = 1
              for (const p of pts) {
                if (p.t <= t) s = p.s
                else break
              }
              return s
            }

            const censorTicks = (subjects: Subject[], pts: KMPoint[], color: string) =>
              subjects
                .filter((s) => !s.event && s.time < HORIZON)
                .map((s, i) => (
                  <line
                    key={i}
                    x1={xs(s.time)}
                    x2={xs(s.time)}
                    y1={ys(survAt(pts, s.time)) - 5}
                    y2={ys(survAt(pts, s.time)) + 5}
                    stroke={color}
                    strokeWidth={1.6}
                    opacity={0.8}
                  />
                ))

            const medianMark = (m: number | null, color: string) =>
              m !== null && (
                <path
                  d={`M ${xs(m)} ${baseline} L ${xs(m)} ${ys(0.5)} L ${mg.l} ${ys(0.5)}`}
                  fill="none"
                  stroke={color}
                  strokeWidth={1.4}
                  strokeDasharray="5 5"
                  opacity={0.7}
                />
              )

            const lastT = arms.treated.km[arms.treated.km.length - 1]
            const lastC = arms.control.km[arms.control.km.length - 1]

            return (
              <g>
                {[0.25, 0.5, 0.75, 1].map((t) => (
                  <g key={t}>
                    <line x1={mg.l} x2={mg.l + pw} y1={ys(t)} y2={ys(t)} stroke={chart.grid} />
                    <text x={mg.l - 8} y={ys(t) + 4} textAnchor="end" fill={chart.label} style={{ fontSize: 11, fontFamily: '"DM Mono", monospace' }}>
                      {Math.round(t * 100)}%
                    </text>
                  </g>
                ))}
                {medianMark(medC, chart.coral)}
                {medianMark(medT, chart.violet)}
                <path d={stepPath(arms.control.km)} fill="none" stroke={chart.coral} strokeWidth={2.5} strokeLinejoin="round" />
                <path d={stepPath(arms.treated.km)} fill="none" stroke={chart.violet} strokeWidth={2.5} strokeLinejoin="round" />
                {censorTicks(arms.control.subjects, arms.control.km, chart.coral)}
                {censorTicks(arms.treated.subjects, arms.treated.km, chart.violet)}

                <text x={xs(HORIZON) - 4} y={ys(lastT.s) - 8} textAnchor="end" fill={chart.violet} style={{ fontSize: 13, fontWeight: 700, fontFamily: '"Figtree", sans-serif' }}>
                  treated
                </text>
                <text x={xs(HORIZON) - 4} y={Math.min(ys(lastC.s) + 18, baseline - 6)} textAnchor="end" fill={chart.coral} style={{ fontSize: 13, fontWeight: 700, fontFamily: '"Figtree", sans-serif' }}>
                  control
                </text>

                <XAxis ticks={RISK_TICKS} y={baseline} scale={xs} format={(t) => `${t}`} />
                <text x={mg.l + pw / 2} y={baseline + 34} textAnchor="middle" fill={chart.label} style={{ fontSize: 12, fontWeight: 600, fontFamily: '"Figtree", sans-serif' }}>
                  months since randomization
                </text>

                {/* at-risk table */}
                <text x={mg.l - 8} y={baseline + 58} textAnchor="end" fill={chart.violet} style={{ fontSize: 11, fontWeight: 700, fontFamily: '"Figtree", sans-serif' }}>
                  at risk
                </text>
                {RISK_TICKS.map((t) => (
                  <text key={`t${t}`} x={xs(t)} y={baseline + 58} textAnchor="middle" fill={chart.violet} style={{ fontSize: 11, fontFamily: '"DM Mono", monospace' }}>
                    {atRiskAt(arms.treated.subjects, t)}
                  </text>
                ))}
                {RISK_TICKS.map((t) => (
                  <text key={`c${t}`} x={xs(t)} y={baseline + 74} textAnchor="middle" fill={chart.coral} style={{ fontSize: 11, fontFamily: '"DM Mono", monospace' }}>
                    {atRiskAt(arms.control.subjects, t)}
                  </text>
                ))}
              </g>
            )
          }}
        </Chart>
      }
    />
  )
}
