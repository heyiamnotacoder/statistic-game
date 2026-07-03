import { useMemo, useState } from 'react'
import Stack from '@mui/material/Stack'
import ConceptLayout from '../components/ConceptLayout'
import Chart, { XAxis } from '../components/viz/Chart'
import LabSlider from '../components/controls/LabSlider'
import Knob from '../components/controls/Knob'
import FormulaBlock from '../components/FormulaBlock'
import StatReadout from '../components/StatReadout'
import { chart } from '../theme'
import { betaPdf, gridDist, gridQuantile } from '../lib/distributions'
import { fmt, fmtPct } from '../lib/stats'

const DEFAULTS = { priorMean: 0.5, strength: 10, n: 20, k: 14 }

/** What's this drug's true response rate θ? Belief in, evidence in, belief out. */
export default function Bayesian() {
  const [priorMean, setPriorMean] = useState(DEFAULTS.priorMean)
  const [strength, setStrength] = useState(DEFAULTS.strength)
  const [n, setN] = useState(DEFAULTS.n)
  const [k, setK] = useState(DEFAULTS.k)

  const kc = Math.min(k, n)
  const a0 = Math.max(0.3, priorMean * strength)
  const b0 = Math.max(0.3, (1 - priorMean) * strength)
  const a = a0 + kc
  const b = b0 + (n - kc)

  const post = useMemo(() => gridDist((x) => betaPdf(x, a, b), 0.001, 0.999, 512), [a, b])
  const postMean = a / (a + b)
  const ci = [gridQuantile(post, 0.025), gridQuantile(post, 0.975)]

  return (
    <ConceptLayout
      conceptId="bayes"
      onReset={() => {
        setPriorMean(DEFAULTS.priorMean)
        setStrength(DEFAULTS.strength)
        setN(DEFAULTS.n)
        setK(DEFAULTS.k)
      }}
      formula={
        <FormulaBlock
          latex={`\\underbrace{\\text{Beta}(${fmt(a0, 1)},\\,${fmt(b0, 1)})}_{\\text{prior}} \\times \\underbrace{${kc}/${n}}_{\\text{data}} \\;\\Rightarrow\\; \\underbrace{\\text{Beta}(${fmt(a, 1)},\\,${fmt(b, 1)})}_{\\text{posterior}}`}
          size={0.86}
        />
      }
      readouts={
        <>
          <StatReadout label="posterior mean" value={fmtPct(postMean)} color={chart.violet} size="lg" />
          <StatReadout label="95% credible interval" value={`${fmtPct(ci[0], 0)} – ${fmtPct(ci[1], 0)}`} color={chart.teal} />
        </>
      }
      controls={
        <>
          <Stack direction="row" spacing={3} alignItems="center">
            <Knob
              label="prior belief in θ"
              value={priorMean}
              onChange={setPriorMean}
              min={0.05}
              max={0.95}
              step={0.01}
              format={(v) => fmtPct(v, 0)}
            />
            <Stack spacing={2} sx={{ flex: 1 }}>
              <LabSlider
                stacked
                label="conviction"
                value={strength}
                onChange={setStrength}
                min={2}
                max={120}
                step={1}
                format={(v) => `${v} pts`}
              />
            </Stack>
          </Stack>
          <LabSlider emphasis="primary" label="trial size n" value={n} onChange={(v) => { setN(v); setK((old) => Math.min(old, v)) }} min={0} max={200} step={1} />
          <LabSlider
            label="responders"
            value={kc}
            onChange={setK}
            min={0}
            max={n}
            step={1}
            format={(v) => `${v}/${n}`}
            color={chart.gold}
            disabled={n === 0}
          />
        </>
      }
      insight="With little data the posterior hugs your prior; pile on patients and the evidence drags it wherever the data lives. Conviction only sets how hard the prior fights."
      viz={
        <Chart ariaLabel="Prior, likelihood and posterior densities for the drug response rate">
          {(w, h) => {
            const mg = { l: 24, r: 24, t: 56, b: 44 }
            const pw = w - mg.l - mg.r
            const ph = h - mg.t - mg.b
            const xs = (v: number) => mg.l + v * pw
            const baseline = mg.t + ph

            const N = 240
            const grid = Array.from({ length: N + 1 }, (_, i) => 0.002 + (0.996 * i) / N)
            const prior = grid.map((x) => betaPdf(x, a0, b0))
            const lik = n > 0 ? grid.map((x) => betaPdf(x, kc + 1, n - kc + 1)) : grid.map(() => 0)
            const posterior = grid.map((x) => betaPdf(x, a, b))
            const maxY = Math.max(...posterior, ...prior, ...lik, 1) * 1.05
            const ys = (v: number) => baseline - (v / maxY) * ph

            const line = (vals: number[]) => grid.map((x, i) => `${i ? 'L' : 'M'} ${xs(x)} ${ys(vals[i])}`).join(' ')
            const label = (vals: number[], text: string, color: string, dy = -8) => {
              const peak = vals.indexOf(Math.max(...vals))
              return (
                <text x={xs(grid[peak])} y={ys(vals[peak]) + dy} textAnchor="middle" fill={color} style={{ fontSize: 13, fontWeight: 700, fontFamily: '"Figtree", sans-serif' }}>
                  {text}
                </text>
              )
            }

            return (
              <g>
                <defs>
                  <linearGradient id="bayes-fill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={chart.violet} stopOpacity={0.55} />
                    <stop offset="100%" stopColor={chart.violet} stopOpacity={0.08} />
                  </linearGradient>
                </defs>
                <path d={`${line(posterior)} L ${xs(0.998)} ${baseline} L ${xs(0.002)} ${baseline} Z`} fill="url(#bayes-fill)" />
                <path d={line(prior)} fill="none" stroke={chart.label} strokeWidth={2} strokeDasharray="6 5" />
                {n > 0 && <path d={line(lik)} fill="none" stroke={chart.gold} strokeWidth={2} opacity={0.9} />}
                <path d={line(posterior)} fill="none" stroke={chart.violet} strokeWidth={3} />
                {/* credible interval bracket */}
                <line x1={xs(ci[0])} x2={xs(ci[1])} y1={baseline + 20} y2={baseline + 20} stroke={chart.teal} strokeWidth={3} strokeLinecap="round" />
                <text x={xs((ci[0] + ci[1]) / 2)} y={baseline + 36} textAnchor="middle" fill={chart.teal} style={{ fontSize: 11.5, fontWeight: 600, fontFamily: '"Figtree", sans-serif' }}>
                  95% credible
                </text>
                {label(prior, 'prior', chart.label)}
                {n > 0 && label(lik, 'data', chart.gold)}
                {label(posterior, 'posterior', chart.violet)}
                <XAxis ticks={[0, 0.25, 0.5, 0.75, 1]} y={baseline} scale={xs} format={(t) => fmtPct(t, 0)} />
              </g>
            )
          }}
        </Chart>
      }
    />
  )
}
