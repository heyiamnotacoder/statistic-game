import { useMemo, useState } from 'react'
import Stack from '@mui/material/Stack'
import Box from '@mui/material/Box'
import ConceptLayout from '../components/ConceptLayout'
import Chart, { XAxis, VMarker } from '../components/viz/Chart'
import LabSlider from '../components/controls/LabSlider'
import Knob from '../components/controls/Knob'
import Segmented from '../components/controls/Segmented'
import FormulaBlock from '../components/FormulaBlock'
import StatReadout from '../components/StatReadout'
import { chart } from '../theme'
import { normalPdf, normalCdf } from '../lib/distributions'
import { fmt, fmtPct } from '../lib/stats'

const LO = 60
const HI = 180
type Mode = 'below' | 'above' | 'within'
const DEFAULTS = { mu: 120, sigma: 15, x: 140, mode: 'below' as Mode }

/** Systolic blood pressure: turn the dial, watch the shaded probability. */
export default function NormalDistribution() {
  const [mu, setMu] = useState(DEFAULTS.mu)
  const [sigma, setSigma] = useState(DEFAULTS.sigma)
  const [x, setX] = useState(DEFAULTS.x)
  const [mode, setMode] = useState<Mode>(DEFAULTS.mode)

  const z = (x - mu) / sigma
  const p =
    mode === 'below'
      ? normalCdf(x, mu, sigma)
      : mode === 'above'
        ? 1 - normalCdf(x, mu, sigma)
        : normalCdf(mu + Math.abs(x - mu), mu, sigma) - normalCdf(mu - Math.abs(x - mu), mu, sigma)

  const curve = useMemo(() => {
    const pts: [number, number][] = []
    for (let i = 0; i <= 240; i++) {
      const xv = LO + ((HI - LO) * i) / 240
      pts.push([xv, normalPdf(xv, mu, sigma)])
    }
    return pts
  }, [mu, sigma])

  return (
    <ConceptLayout
      conceptId="normal"
      onReset={() => {
        setMu(DEFAULTS.mu)
        setSigma(DEFAULTS.sigma)
        setX(DEFAULTS.x)
        setMode(DEFAULTS.mode)
      }}
      formula={
        <FormulaBlock
          latex={`z = \\frac{x - \\mu}{\\sigma} = \\frac{${fmt(x, 0)} - ${fmt(mu, 0)}}{${fmt(sigma, 0)}} = ${fmt(z, 2)}`}
        />
      }
      readouts={
        <>
          <StatReadout label="z-score" value={fmt(z, 2)} color={chart.coral} />
          <StatReadout label="shaded area" value={fmtPct(p)} color={chart.violet} size="lg" />
        </>
      }
      controls={
        <>
          <LabSlider label="μ mean" value={mu} onChange={setMu} min={100} max={140} step={1} />
          <LabSlider emphasis="primary" label="σ spread" value={sigma} onChange={setSigma} min={6} max={28} step={0.5} format={(v) => fmt(v, 1)} />
          <Stack direction="row" spacing={3} alignItems="center" justifyContent="space-between">
            <Knob
              label="threshold x (mmHg)"
              value={x}
              onChange={setX}
              min={70}
              max={170}
              step={1}
              format={(v) => fmt(v, 0)}
              color={chart.coral}
            />
            <Box>
              <Segmented
                value={mode}
                onChange={setMode}
                options={[
                  { value: 'below', label: 'below x' },
                  { value: 'above', label: 'above x' },
                  { value: 'within', label: 'within ±' },
                ]}
              />
            </Box>
          </Stack>
        </>
      }
      insight="The whole bell always holds area 1. A z-score just says how many σ you are from μ — the shaded slice is the probability."
      viz={
        <Chart ariaLabel="Normal curve of systolic blood pressure with shaded probability region">
          {(w, h) => {
            const mg = { l: 24, r: 24, t: 60, b: 44 }
            const pw = w - mg.l - mg.r
            const ph = h - mg.t - mg.b
            const xs = (v: number) => mg.l + ((v - LO) / (HI - LO)) * pw
            const maxP = normalPdf(mu, mu, 6) // tallest possible curve (σ min = 6) keeps scale steady
            const ys = (v: number) => mg.t + ph - (v / maxP) * ph
            const baseline = mg.t + ph

            const linePath = curve.map(([cx, cy], i) => `${i ? 'L' : 'M'} ${xs(cx)} ${ys(cy)}`).join(' ')

            const inRegion = (v: number) =>
              mode === 'below' ? v <= x : mode === 'above' ? v >= x : Math.abs(v - mu) <= Math.abs(x - mu)
            const region = curve.filter(([cx]) => inRegion(cx))
            const areaPath =
              region.length > 1
                ? `M ${xs(region[0][0])} ${baseline} ` +
                  region.map(([cx, cy]) => `L ${xs(cx)} ${ys(cy)}`).join(' ') +
                  ` L ${xs(region[region.length - 1][0])} ${baseline} Z`
                : ''

            return (
              <g>
                <defs>
                  <linearGradient id="nd-fill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={chart.violet} stopOpacity={0.65} />
                    <stop offset="100%" stopColor={chart.violet} stopOpacity={0.12} />
                  </linearGradient>
                </defs>
                {areaPath && <path d={areaPath} fill="url(#nd-fill)" />}
                <path d={linePath} fill="none" stroke={chart.violet} strokeWidth={2.5} />
                <VMarker x={xs(mu)} y0={baseline} y1={mg.t - 8} color={chart.axis} label="μ" dash />
                {mode !== 'within' ? (
                  <VMarker x={xs(x)} y0={baseline} y1={mg.t + 16} color={chart.coral} label={`x = ${fmt(x, 0)}`} />
                ) : (
                  <>
                    <VMarker x={xs(mu - Math.abs(x - mu))} y0={baseline} y1={mg.t + 16} color={chart.coral} />
                    <VMarker x={xs(mu + Math.abs(x - mu))} y0={baseline} y1={mg.t + 16} color={chart.coral} label={`±${fmt(Math.abs(x - mu), 0)}`} />
                  </>
                )}
                <text
                  x={xs(mode === 'above' ? Math.min(x + 14, HI - 10) : mode === 'below' ? Math.max(x - 14, LO + 10) : mu)}
                  y={mg.t + ph * 0.55}
                  textAnchor="middle"
                  fill={chart.ink}
                  style={{ fontFamily: '"DM Mono", monospace', fontSize: 20, fontWeight: 500 }}
                >
                  {fmtPct(p)}
                </text>
                <XAxis ticks={[60, 90, 120, 150, 180]} y={baseline} scale={xs} format={(t) => String(t)} />
              </g>
            )
          }}
        </Chart>
      }
    />
  )
}
