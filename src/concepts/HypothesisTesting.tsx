import { useMemo, useState } from 'react'
import Box from '@mui/material/Box'
import Chip from '@mui/material/Chip'
import Typography from '@mui/material/Typography'
import ConceptLayout from '../components/ConceptLayout'
import Chart, { XAxis, VMarker } from '../components/viz/Chart'
import LabSlider from '../components/controls/LabSlider'
import Segmented from '../components/controls/Segmented'
import FormulaBlock from '../components/FormulaBlock'
import StatReadout from '../components/StatReadout'
import { chart } from '../theme'
import { normalPdf, normalCdf, normalQuantile } from '../lib/distributions'
import { fmt } from '../lib/stats'

const DEFAULTS = { d: 0.5, n: 40, alpha: '0.05', dObs: 0.35 }

/**
 * Everything on the z axis: H₀ lives at 0, the true effect shifts H₁ to d·√n,
 * and your observed result is a draggable line with a live p-value.
 */
export default function HypothesisTesting() {
  const [d, setD] = useState(DEFAULTS.d)
  const [n, setN] = useState(DEFAULTS.n)
  const [alpha, setAlpha] = useState(DEFAULTS.alpha)
  const [dObs, setDObs] = useState(DEFAULTS.dObs)

  const a = Number(alpha)
  const zCrit = normalQuantile(1 - a / 2)
  const delta = d * Math.sqrt(n)
  const zObs = dObs * Math.sqrt(n)
  const p = 2 * (1 - normalCdf(Math.abs(zObs)))
  const power = 1 - normalCdf(zCrit - delta) + normalCdf(-zCrit - delta)
  const reject = Math.abs(zObs) > zCrit

  const LO = -4
  const HI = Math.max(6, delta + 3.5)

  const grids = useMemo(() => {
    const xs: number[] = []
    for (let i = 0; i <= 280; i++) xs.push(LO + ((HI - LO) * i) / 280)
    return {
      xs,
      h0: xs.map((x) => normalPdf(x)),
      h1: xs.map((x) => normalPdf(x, delta)),
    }
  }, [delta, HI])

  return (
    <ConceptLayout
      conceptId="p-values"
      onReset={() => {
        setD(DEFAULTS.d)
        setN(DEFAULTS.n)
        setAlpha(DEFAULTS.alpha)
        setDObs(DEFAULTS.dObs)
      }}
      formula={
        <FormulaBlock
          latex={`p = 2\\,(1 - \\Phi(|z|)) = ${p < 0.001 ? p.toExponential(1) : fmt(p, 3)}`}
        />
      }
      readouts={
        <>
          <StatReadout label="p-value" value={p < 0.001 ? p.toExponential(1) : fmt(p, 3)} color={chart.coral} size="lg" />
          <StatReadout label="critical |z|" value={fmt(zCrit, 2)} />
          <StatReadout label="power" value={fmt(power, 2)} color={chart.teal} />
        </>
      }
      controls={
        <>
          <LabSlider
            emphasis="primary"
            label="observed d"
            value={dObs}
            onChange={setDObs}
            min={0}
            max={1.2}
            step={0.01}
            format={(v) => fmt(v, 2)}
            color={chart.coral}
          />
          <LabSlider
            label="true effect d"
            value={d}
            onChange={setD}
            min={0}
            max={1.2}
            step={0.05}
            format={(v) => fmt(v, 2)}
          />
          <LabSlider label="n" value={n} onChange={setN} min={5} max={200} step={5} />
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
          <Chip
            label={reject ? 'reject H₀ — “statistically significant”' : 'cannot reject H₀'}
            sx={{
              alignSelf: 'flex-start',
              bgcolor: reject ? chart.coralSoft : 'rgba(208,188,255,0.10)',
              color: reject ? '#FFB4A1' : 'text.secondary',
              fontWeight: 700,
            }}
          />
        </>
      }
      insight="The p-value lives entirely under the “drug does nothing” curve: it's the area beyond your result. Drag the observed effect and feel p collapse."
      viz={
        <Chart ariaLabel="Null and alternative distributions with rejection region and observed z">
          {(w, h) => {
            const mg = { l: 24, r: 24, t: 58, b: 44 }
            const pw = w - mg.l - mg.r
            const ph = h - mg.t - mg.b
            const xs = (x: number) => mg.l + ((x - LO) / (HI - LO)) * pw
            const maxP = normalPdf(0)
            const ys = (v: number) => mg.t + ph - (v / maxP) * ph * 0.92
            const baseline = mg.t + ph

            const path = (pdf: number[]) =>
              grids.xs.map((x, i) => `${i ? 'L' : 'M'} ${xs(x)} ${ys(pdf[i])}`).join(' ')

            const area = (pdf: number[], from: number, to: number) => {
              const seg = grids.xs
                .map((x, i) => [x, pdf[i]] as const)
                .filter(([x]) => x >= from && x <= to)
              if (seg.length < 2) return ''
              return (
                `M ${xs(seg[0][0])} ${baseline} ` +
                seg.map(([x, v]) => `L ${xs(x)} ${ys(v)}`).join(' ') +
                ` L ${xs(seg[seg.length - 1][0])} ${baseline} Z`
              )
            }

            return (
              <g>
                {/* rejection regions under H0 */}
                <path d={area(grids.h0, LO, -zCrit)} fill={chart.coral} opacity={0.35} />
                <path d={area(grids.h0, zCrit, HI)} fill={chart.coral} opacity={0.35} />
                {/* power region under H1 */}
                <path d={area(grids.h1, zCrit, HI)} fill={chart.teal} opacity={0.25} />
                <path d={path(grids.h0)} fill="none" stroke={chart.violet} strokeWidth={2.5} />
                <path d={path(grids.h1)} fill="none" stroke={chart.teal} strokeWidth={2.5} strokeDasharray="1 0" opacity={0.9} />

                <text x={xs(0)} y={ys(maxP) - 10} textAnchor="middle" fill={chart.violet} style={{ fontSize: 13, fontWeight: 700, fontFamily: '"Figtree", sans-serif' }}>
                  H₀ · no effect
                </text>
                <text x={xs(delta)} y={ys(normalPdf(0)) - 26} textAnchor="middle" fill={chart.teal} style={{ fontSize: 13, fontWeight: 700, fontFamily: '"Figtree", sans-serif' }}>
                  H₁ · true effect
                </text>

                <VMarker x={xs(zCrit)} y0={baseline} y1={mg.t + 26} color={chart.axis} label={`±z* ${fmt(zCrit, 2)}`} dash />
                <VMarker x={xs(-zCrit)} y0={baseline} y1={mg.t + 26} color={chart.axis} dash />
                <VMarker x={xs(zObs)} y0={baseline} y1={mg.t - 6} color={chart.coral} label={`your z = ${fmt(zObs, 2)}`} />

                <XAxis
                  ticks={[-4, -2, 0, 2, 4, ...(HI > 6.5 ? [Math.round(HI - 2)] : [6])]}
                  y={baseline}
                  scale={xs}
                  format={(t) => String(t)}
                />
              </g>
            )
          }}
        </Chart>
      }
    />
  )
}
