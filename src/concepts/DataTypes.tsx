import { useMemo, useState } from 'react'
import Box from '@mui/material/Box'
import Stack from '@mui/material/Stack'
import Chip from '@mui/material/Chip'
import Typography from '@mui/material/Typography'
import { motion } from 'framer-motion'
import ConceptLayout from '../components/ConceptLayout'
import Chart, { XAxis, VMarker } from '../components/viz/Chart'
import Segmented from '../components/controls/Segmented'
import LabSlider from '../components/controls/LabSlider'
import { chart } from '../theme'
import { mulberry32, normals } from '../lib/random'
import { histogram, mean, fmt } from '../lib/stats'

type Kind = 'nominal' | 'ordinal' | 'continuous'

type VarDef = {
  id: string
  label: string
  kind: Kind
  unit?: string
  categories?: { label: string; p: number }[]
  gen?: (seed: number, n: number) => number[]
}

const VARS: VarDef[] = [
  {
    id: 'blood',
    label: 'Blood type',
    kind: 'nominal',
    categories: [
      { label: 'O', p: 0.44 },
      { label: 'A', p: 0.34 },
      { label: 'B', p: 0.15 },
      { label: 'AB', p: 0.07 },
    ],
  },
  {
    id: 'stage',
    label: 'Tumor stage',
    kind: 'ordinal',
    categories: [
      { label: 'I', p: 0.32 },
      { label: 'II', p: 0.3 },
      { label: 'III', p: 0.24 },
      { label: 'IV', p: 0.14 },
    ],
  },
  {
    id: 'pain',
    label: 'Pain score',
    kind: 'ordinal',
    categories: Array.from({ length: 11 }, (_, i) => ({
      label: String(i),
      // hump around 3–5
      p: Math.exp(-((i - 4) ** 2) / 8),
    })),
  },
  {
    id: 'age',
    label: 'Age',
    kind: 'continuous',
    unit: 'years',
    gen: (seed, n) => normals(seed, n).map((z) => Math.min(92, Math.max(18, 52 + 16 * z))),
  },
  {
    id: 'sbp',
    label: 'Systolic BP',
    kind: 'continuous',
    unit: 'mmHg',
    gen: (seed, n) => normals(seed + 7, n).map((z) => 124 + 15 * z),
  },
]

const KIND_META: Record<Kind, { color: string; chart: string; stats: string[] }> = {
  nominal: { color: '#D0BCFF', chart: 'bar chart — order is arbitrary', stats: ['mode'] },
  ordinal: { color: '#F8B4D4', chart: 'ordered bars — order matters, gaps don’t', stats: ['mode', 'median'] },
  continuous: { color: '#FFB4A1', chart: 'histogram — every value in between exists', stats: ['mode', 'median', 'mean'] },
}

const ALL_STATS = ['mode', 'median', 'mean']

export default function DataTypes() {
  const [varId, setVarId] = useState('blood')
  const [n, setN] = useState(240)
  const v = VARS.find((x) => x.id === varId)!
  const meta = KIND_META[v.kind]

  // categorical: draw n subjects so the bars breathe with the n slider
  const counts = useMemo(() => {
    if (!v.categories) return []
    const total = v.categories.reduce((s, c) => s + c.p, 0)
    const cum: number[] = []
    let acc = 0
    for (const c of v.categories) {
      acc += c.p / total
      cum.push(acc)
    }
    const rand = mulberry32(42)
    const out = new Array(v.categories.length).fill(0)
    for (let i = 0; i < n; i++) {
      const u = rand()
      out[cum.findIndex((c) => u <= c)]++
    }
    return out
  }, [v, n])

  const sample = useMemo(() => (v.gen ? v.gen(11, n) : []), [v, n])
  const bins = useMemo(() => {
    if (!v.gen) return []
    const lo = Math.min(...sample)
    const hi = Math.max(...sample)
    return histogram(sample, 26, lo, hi)
  }, [sample, v])

  return (
    <ConceptLayout
      conceptId="data-types"
      formula={
        <Stack spacing={1}>
          <Stack direction="row" spacing={1} alignItems="center">
            <Chip
              label={v.kind}
              size="small"
              sx={{ bgcolor: `${meta.color}22`, color: meta.color, textTransform: 'capitalize' }}
            />
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
              {meta.chart}
            </Typography>
          </Stack>
          <Stack direction="row" spacing={1}>
            {ALL_STATS.map((s) => {
              const ok = meta.stats.includes(s)
              return (
                <Chip
                  key={s}
                  label={s}
                  size="small"
                  variant={ok ? 'filled' : 'outlined'}
                  sx={{
                    bgcolor: ok ? 'rgba(208,188,255,0.16)' : 'transparent',
                    color: ok ? 'text.primary' : 'text.secondary',
                    opacity: ok ? 1 : 0.4,
                    textDecoration: ok ? 'none' : 'line-through',
                  }}
                />
              )
            })}
            <Typography variant="caption" sx={{ color: 'text.secondary', alignSelf: 'center' }}>
              ← summaries that make sense
            </Typography>
          </Stack>
        </Stack>
      }
      controls={
        <>
          <Box>
            <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 600, mb: 1 }}>
              Measure a patient's…
            </Typography>
            <Segmented
              value={varId}
              onChange={setVarId}
              options={VARS.map((x) => ({ value: x.id, label: x.label }))}
            />
          </Box>
          <LabSlider emphasis="primary" label="patients" value={n} onChange={setN} min={30} max={1000} step={10} />
        </>
      }
      insight="You can't average blood types. The kind of data decides the chart — and which summary is even allowed."
      viz={
        <Chart ariaLabel={`${v.label} distribution across ${n} patients`}>
          {(w, h) => {
            const m = { l: 20, r: 20, t: 40, b: 44 }
            const pw = w - m.l - m.r
            const ph = h - m.t - m.b
            if (v.categories) {
              const k = v.categories.length
              const gap = k > 6 ? 4 : 14
              const bw = (pw - gap * (k - 1)) / k
              const max = Math.max(...counts, 1)
              return (
                <g>
                  {v.categories.map((c, i) => {
                    const bh = (counts[i] / max) * ph
                    const x = m.l + i * (bw + gap)
                    const y = m.t + ph - bh
                    return (
                      <g key={c.label}>
                        <motion.rect
                          animate={{ y, height: bh }}
                          initial={false}
                          transition={{ type: 'spring', stiffness: 250, damping: 28 }}
                          x={x}
                          width={bw}
                          rx={Math.min(8, bw / 3)}
                          fill={v.kind === 'ordinal' ? chart.violet : chart.violet}
                          opacity={v.kind === 'ordinal' ? 0.45 + 0.55 * (i / (k - 1)) : 0.9}
                        />
                        <motion.text
                          animate={{ y: y - 8 }}
                          initial={false}
                          x={x + bw / 2}
                          textAnchor="middle"
                          fill={chart.ink}
                          style={{ fontFamily: '"DM Mono", monospace', fontSize: 12 }}
                        >
                          {counts[i]}
                        </motion.text>
                        <text
                          x={x + bw / 2}
                          y={m.t + ph + 22}
                          textAnchor="middle"
                          fill={chart.label}
                          style={{ fontFamily: '"Figtree", sans-serif', fontSize: 12, fontWeight: 600 }}
                        >
                          {c.label}
                        </text>
                      </g>
                    )
                  })}
                  <line
                    x1={m.l}
                    x2={m.l + pw}
                    y1={m.t + ph}
                    y2={m.t + ph}
                    stroke={chart.axis}
                  />
                </g>
              )
            }
            // continuous → histogram
            const lo = bins[0].x0
            const hi = bins[bins.length - 1].x1
            const xs = (x: number) => m.l + ((x - lo) / (hi - lo)) * pw
            const max = Math.max(...bins.map((b) => b.count), 1)
            const mu = mean(sample)
            const ticks = Array.from({ length: 5 }, (_, i) => lo + ((hi - lo) * i) / 4)
            return (
              <g>
                {bins.map((b, i) => {
                  const bh = (b.count / max) * ph
                  return (
                    <motion.rect
                      key={i}
                      animate={{ y: m.t + ph - bh, height: bh }}
                      initial={false}
                      transition={{ type: 'spring', stiffness: 250, damping: 28 }}
                      x={xs(b.x0) + 1}
                      width={Math.max(1, xs(b.x1) - xs(b.x0) - 2)}
                      rx={3}
                      fill={chart.violet}
                      opacity={0.85}
                    />
                  )
                })}
                <VMarker
                  x={xs(mu)}
                  y0={m.t + ph}
                  y1={m.t - 6}
                  color={chart.coral}
                  label={`mean ${fmt(mu, 0)} ${v.unit ?? ''}`}
                />
                <XAxis ticks={ticks} y={m.t + ph} scale={xs} format={(t) => fmt(t, 0)} />
              </g>
            )
          }}
        </Chart>
      }
    />
  )
}
