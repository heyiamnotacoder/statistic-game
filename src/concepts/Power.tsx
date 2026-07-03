import { useMemo, useState } from 'react'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import Stack from '@mui/material/Stack'
import ConceptLayout from '../components/ConceptLayout'
import Chart, { XAxis, VMarker } from '../components/viz/Chart'
import LabSlider from '../components/controls/LabSlider'
import Knob from '../components/controls/Knob'
import Segmented from '../components/controls/Segmented'
import FormulaBlock from '../components/FormulaBlock'
import StatReadout from '../components/StatReadout'
import { chart } from '../theme'
import { normalCdf, normalQuantile } from '../lib/distributions'
import { fmt, fmtPct } from '../lib/stats'

const DEFAULTS = { d: 0.4, n: 60, alpha: '0.05' }
const N_MAX = 400

const powerOf = (d: number, n: number, zCrit: number) =>
  1 - normalCdf(zCrit - d * Math.sqrt(n)) + normalCdf(-zCrit - d * Math.sqrt(n))

const nNeeded = (d: number, zCrit: number, target: number) =>
  Math.ceil(((zCrit + normalQuantile(target)) / d) ** 2)

/** A study's eyesight: the gauge shows the chance it spots a real effect. */
export default function Power() {
  const [d, setD] = useState(DEFAULTS.d)
  const [n, setN] = useState(DEFAULTS.n)
  const [alpha, setAlpha] = useState(DEFAULTS.alpha)

  const zCrit = normalQuantile(1 - Number(alpha) / 2)
  const power = powerOf(d, n, zCrit)
  const n80 = nNeeded(d, zCrit, 0.8)
  const n90 = nNeeded(d, zCrit, 0.9)

  const curve = useMemo(() => {
    const pts: [number, number][] = []
    for (let i = 2; i <= N_MAX; i += 2) pts.push([i, powerOf(d, i, zCrit)])
    return pts
  }, [d, zCrit])

  const gaugeColor = power >= 0.8 ? chart.teal : power >= 0.5 ? chart.gold : chart.coral

  return (
    <ConceptLayout
      conceptId="power"
      onReset={() => {
        setD(DEFAULTS.d)
        setN(DEFAULTS.n)
        setAlpha(DEFAULTS.alpha)
      }}
      formula={
        <FormulaBlock
          latex={`1 - \\beta = \\Phi\\!\\left(d\\sqrt{n} - z_{1-\\alpha/2}\\right) = ${fmt(power, 2)}`}
        />
      }
      readouts={
        <>
          <StatReadout label="power" value={fmtPct(power, 0)} color={gaugeColor} size="lg" />
          <StatReadout label="n for 80%" value={String(n80)} color={chart.teal} />
          <StatReadout label="n for 90%" value={String(n90)} />
        </>
      }
      controls={
        <>
          <Stack direction="row" spacing={3} alignItems="center">
            <Knob
              label="effect size d"
              value={d}
              onChange={setD}
              min={0.1}
              max={1.2}
              step={0.05}
              format={(v) => fmt(v, 2)}
            />
            <Box sx={{ flex: 1 }}>
              <LabSlider stacked emphasis="primary" label="n enrolled" value={n} onChange={setN} min={4} max={N_MAX} step={4} />
            </Box>
          </Stack>
          <Box>
            <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 600, mb: 1 }}>
              significance level α
            </Typography>
            <Segmented
              value={alpha}
              onChange={setAlpha}
              options={[
                { value: '0.01', label: 'α = .01' },
                { value: '0.05', label: 'α = .05' },
                { value: '0.10', label: 'α = .10' },
              ]}
            />
          </Box>
        </>
      }
      insight="Halve the effect size and you need four times the patients. An underpowered study isn't cautious — it's a coin flip dressed as science."
      viz={
        <Chart ariaLabel="Power gauge and power versus sample size curve">
          {(w, h) => {
            const gaugeH = Math.min(h * 0.48, 300)
            const cx = w / 2
            const R = Math.min(gaugeH * 0.78, w * 0.28)
            const cy = gaugeH * 0.92
            const start = Math.PI
            const pt = (frac: number, r: number) => {
              const ang = start + frac * Math.PI
              return [cx + r * Math.cos(ang), cy + r * Math.sin(ang)]
            }
            const arc = (f0: number, f1: number, r: number) => {
              const [x0, y0] = pt(f0, r)
              const [x1, y1] = pt(f1, r)
              // the gauge spans a semicircle, so the clockwise arc is never > 180°:
              // large-arc must stay 0 or the browser inflates the radius to fit
              return `M ${x0} ${y0} A ${r} ${r} 0 0 1 ${x1} ${y1}`
            }
            const needle = pt(power, R - 26)

            // curve panel
            const mg = { l: 44, r: 24, b: 44 }
            const top = gaugeH + 48
            const ph = h - top - mg.b
            const pw = w - mg.l - mg.r
            const xs = (v: number) => mg.l + (v / N_MAX) * pw
            const ys = (v: number) => top + ph - v * ph
            const linePath = curve.map(([nx, py], i) => `${i ? 'L' : 'M'} ${xs(nx)} ${ys(py)}`).join(' ')

            return (
              <g>
                {/* gauge */}
                <path d={arc(0, 1, R)} fill="none" stroke="rgba(208,188,255,0.14)" strokeWidth={20} strokeLinecap="round" />
                <path d={arc(0, Math.max(power, 0.02), R)} fill="none" stroke={gaugeColor} strokeWidth={20} strokeLinecap="round" />
                {[0.8, 0.9].map((t) => {
                  const [x0, y0] = pt(t, R - 16)
                  const [x1, y1] = pt(t, R + 16)
                  return <line key={t} x1={x0} y1={y0} x2={x1} y2={y1} stroke={chart.ink} strokeWidth={2} opacity={0.6} />
                })}
                <line x1={cx} y1={cy} x2={needle[0]} y2={needle[1]} stroke={chart.ink} strokeWidth={3} strokeLinecap="round" />
                <circle cx={cx} cy={cy} r={7} fill={chart.ink} />
                <text x={cx} y={cy - R * 0.38} textAnchor="middle" fill={chart.ink} style={{ fontFamily: '"DM Mono", monospace', fontSize: 34 }}>
                  {fmtPct(power, 0)}
                </text>
                <text x={cx} y={cy - R * 0.38 + 22} textAnchor="middle" fill={chart.label} style={{ fontSize: 12, fontWeight: 600, fontFamily: '"Figtree", sans-serif' }}>
                  chance of detecting the effect
                </text>

                {/* power vs n */}
                <line x1={mg.l} x2={mg.l + pw} y1={ys(0.8)} y2={ys(0.8)} stroke={chart.teal} strokeWidth={1.5} strokeDasharray="6 6" opacity={0.7} />
                <text x={mg.l + pw} y={ys(0.8) - 6} textAnchor="end" fill={chart.teal} style={{ fontSize: 11, fontWeight: 600, fontFamily: '"Figtree", sans-serif' }}>
                  80%
                </text>
                <path d={linePath} fill="none" stroke={chart.violet} strokeWidth={2.5} />
                <circle cx={xs(n)} cy={ys(power)} r={7} fill={gaugeColor} stroke="#0E0D13" strokeWidth={2.5} />
                <VMarker x={xs(Math.min(n80, N_MAX))} y0={top + ph} y1={ys(0.8)} color={chart.teal} label={n80 <= N_MAX ? `n=${n80}` : ''} dash />
                <XAxis
                  ticks={[0, 100, 200, 300, 400]}
                  y={top + ph}
                  scale={xs}
                  format={(t) => String(t)}
                />
                <text x={mg.l - 8} y={top + 4} textAnchor="end" fill={chart.label} style={{ fontSize: 11, fontFamily: '"DM Mono", monospace' }}>
                  1.0
                </text>
                <text x={mg.l - 8} y={top + ph} textAnchor="end" fill={chart.label} style={{ fontSize: 11, fontFamily: '"DM Mono", monospace' }}>
                  0
                </text>
              </g>
            )
          }}
        </Chart>
      }
    />
  )
}
