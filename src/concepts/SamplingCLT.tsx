import { useEffect, useMemo, useRef, useState } from 'react'
import Stack from '@mui/material/Stack'
import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'
import Box from '@mui/material/Box'
import ConceptLayout from '../components/ConceptLayout'
import Chart, { XAxis, VMarker } from '../components/viz/Chart'
import LabSlider from '../components/controls/LabSlider'
import Segmented from '../components/controls/Segmented'
import FormulaBlock from '../components/FormulaBlock'
import StatReadout from '../components/StatReadout'
import { chart } from '../theme'
import { sd, fmt } from '../lib/stats'
import { gridDist } from '../lib/distributions'

type Shape = 'uniform' | 'normal' | 'skewed' | 'bimodal'

// population centre/spread for the normal shape, sized to sit inside [0,1]
const NORMAL_MU = 0.5
const NORMAL_SD = 0.14

const PDFS: Record<Shape, (x: number) => number> = {
  uniform: () => 1,
  normal: (x) => Math.exp(-((x - NORMAL_MU) ** 2) / (2 * NORMAL_SD ** 2)),
  skewed: (x) => Math.exp(-4.5 * x),
  bimodal: (x) =>
    Math.exp(-((x - 0.22) ** 2) / (2 * 0.075 ** 2)) + 0.85 * Math.exp(-((x - 0.74) ** 2) / (2 * 0.09 ** 2)),
}

// standard normal via Box–Muller
const boxMuller = () =>
  Math.sqrt(-2 * Math.log(Math.max(Math.random(), 1e-12))) * Math.cos(2 * Math.PI * Math.random())

function drawOne(shape: Shape): number {
  const u = Math.random()
  if (shape === 'uniform') return u
  if (shape === 'normal') return Math.min(1, Math.max(0, NORMAL_MU + NORMAL_SD * boxMuller()))
  if (shape === 'skewed') return -Math.log(1 - u * (1 - Math.exp(-4.5))) / 4.5
  // bimodal: pick a hump, then Box–Muller
  const hump = Math.random() < 0.55 ? [0.22, 0.075] : [0.74, 0.09]
  const z = Math.sqrt(-2 * Math.log(Math.max(Math.random(), 1e-12))) * Math.cos(2 * Math.PI * Math.random())
  return Math.min(1, Math.max(0, hump[0] + hump[1] * z))
}

const MAX_MEANS = 2000
const BINS = 60

export default function SamplingCLT() {
  const [shape, setShape] = useState<Shape>('skewed')
  const [n, setN] = useState(5)
  const [means, setMeans] = useState<number[]>([])
  const [playing, setPlaying] = useState(false)
  const stateRef = useRef({ shape, n })
  stateRef.current = { shape, n }

  const pop = useMemo(() => {
    const g = gridDist(PDFS[shape], 0, 1, 256)
    const dx = 1 / 255
    const mu = g.xs.reduce((s, x, i) => s + x * g.pdf[i], 0) / g.pdf.reduce((s, p) => s + p, 0)
    const varr =
      g.xs.reduce((s, x, i) => s + (x - mu) ** 2 * g.pdf[i], 0) / g.pdf.reduce((s, p) => s + p, 0)
    void dx
    return { grid: g, mu, sigma: Math.sqrt(varr) }
  }, [shape])

  const drawMeans = (count: number) => {
    const { shape: sh, n: nn } = stateRef.current
    const fresh: number[] = []
    for (let i = 0; i < count; i++) {
      let s = 0
      for (let j = 0; j < nn; j++) s += drawOne(sh)
      fresh.push(s / nn)
    }
    setMeans((prev) => [...prev, ...fresh].slice(-MAX_MEANS))
  }

  useEffect(() => {
    if (!playing) return
    const id = setInterval(() => drawMeans(4), 50)
    return () => clearInterval(id)
  }, [playing])

  // changing the population or n makes old means stale
  const resetSim = () => {
    setMeans([])
    setPlaying(false)
  }

  const se = pop.sigma / Math.sqrt(n)

  return (
    <ConceptLayout
      conceptId="clt"
      onReset={() => {
        setShape('skewed')
        setN(5)
        resetSim()
      }}
      formula={
        <FormulaBlock
          latex={`SE = \\frac{\\sigma}{\\sqrt{n}} = \\frac{${fmt(pop.sigma, 2)}}{\\sqrt{${n}}} = ${fmt(se, 3)}`}
        />
      }
      readouts={
        <>
          <StatReadout label="samples drawn" value={String(means.length)} />
          <StatReadout
            label="SD of means (observed)"
            value={means.length > 2 ? fmt(sd(means), 3) : '—'}
            color={chart.violet}
          />
          <StatReadout label="σ/√n (predicted)" value={fmt(se, 3)} color={chart.teal} />
        </>
      }
      controls={
        <>
          <Box>
            <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 600, mb: 1 }}>
              Population shape
            </Typography>
            <Segmented
              value={shape}
              onChange={(s) => {
                setShape(s)
                resetSim()
              }}
              options={[
                { value: 'uniform', label: 'Uniform' },
                { value: 'normal', label: 'Normal' },
                { value: 'skewed', label: 'Skewed' },
                { value: 'bimodal', label: 'Bimodal' },
              ]}
            />
          </Box>
          <LabSlider
            emphasis="primary"
            label="sample n"
            value={n}
            onChange={(v) => {
              setN(v)
              resetSim()
            }}
            min={1}
            max={100}
            step={1}
          />
          <Stack direction="row" spacing={1.5}>
            <Button variant="contained" onClick={() => setPlaying((p) => !p)}>
              {playing ? 'Pause' : 'Play'}
            </Button>
            <Button variant="outlined" onClick={() => drawMeans(1)}>
              Draw 1
            </Button>
            <Button variant="outlined" onClick={() => drawMeans(100)}>
              Draw 100
            </Button>
          </Stack>
        </>
      }
      insight="The population up top never changes shape — but the pile of sample means below always builds a bell, tighter as √n grows. That bell is why inference works."
      viz={
        <Chart ariaLabel="Population distribution above, accumulating histogram of sample means below">
          {(w, h) => {
            const mg = { l: 24, r: 24, t: 34, b: 44 }
            const pw = w - mg.l - mg.r
            const popH = (h - mg.t - mg.b) * 0.3
            const gapH = 44
            const pileH = h - mg.t - mg.b - popH - gapH
            const xs = (x: number) => mg.l + x * pw

            const maxPdf = Math.max(...pop.grid.pdf)
            const popPath = pop.grid.xs
              .map((x, i) => `${i ? 'L' : 'M'} ${xs(x)} ${mg.t + popH - (pop.grid.pdf[i] / maxPdf) * popH}`)
              .join(' ')

            const counts = new Array(BINS).fill(0)
            for (const m of means) counts[Math.min(BINS - 1, Math.floor(m * BINS))]++
            const maxC = Math.max(...counts, 1)
            const pileTop = mg.t + popH + gapH
            const baseline = pileTop + pileH
            const bw = pw / BINS

            return (
              <g>
                <text x={mg.l} y={mg.t - 12} fill={chart.label} style={{ fontSize: 12, fontWeight: 600, fontFamily: '"Figtree", sans-serif' }}>
                  POPULATION
                </text>
                <path
                  d={`${popPath} L ${xs(1)} ${mg.t + popH} L ${xs(0)} ${mg.t + popH} Z`}
                  fill={chart.goldSoft}
                />
                <path d={popPath} fill="none" stroke={chart.gold} strokeWidth={2.5} />
                <line x1={mg.l} x2={mg.l + pw} y1={mg.t + popH} y2={mg.t + popH} stroke={chart.axis} />

                <text x={mg.l} y={pileTop - 10} fill={chart.label} style={{ fontSize: 12, fontWeight: 600, fontFamily: '"Figtree", sans-serif' }}>
                  SAMPLE MEANS · x̄ of {n}
                </text>
                {counts.map((c, i) =>
                  c === 0 ? null : (
                    <rect
                      key={i}
                      x={mg.l + i * bw + 0.5}
                      y={baseline - (c / maxC) * pileH}
                      width={Math.max(1, bw - 1)}
                      height={(c / maxC) * pileH}
                      rx={2}
                      fill={chart.violet}
                      opacity={0.9}
                    />
                  ),
                )}
                <VMarker x={xs(pop.mu)} y0={baseline} y1={pileTop + 22} color={chart.teal} label={`μ = ${fmt(pop.mu, 2)}`} dash />
                <XAxis
                  ticks={[0, 0.25, 0.5, 0.75, 1]}
                  y={baseline}
                  scale={xs}
                  format={(t) => fmt(t, 2)}
                />
              </g>
            )
          }}
        </Chart>
      }
    />
  )
}
