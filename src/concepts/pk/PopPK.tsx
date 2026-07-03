import { useMemo, useState } from 'react'
import Button from '@mui/material/Button'
import Stack from '@mui/material/Stack'
import ConceptLayout from '../../components/ConceptLayout'
import Chart, { XAxis } from '../../components/viz/Chart'
import LabSlider from '../../components/controls/LabSlider'
import FormulaBlock from '../../components/FormulaBlock'
import StatReadout from '../../components/StatReadout'
import { chart } from '../../theme'
import { ivBolus, kFromCLV, logNormalFromCV, linspace } from '../../lib/pk'
import { normals } from '../../lib/random'
import { quantile } from '../../lib/stats'

const V_MED = 35
const CL_MED = 5
const DOSE = 100
// stable frame: ~2.5× the typical C0 — enough headroom for the 5–95% band to fan
// out as CV widens, without leaving the top third of the plot empty at defaults.
// Rare small-V outlier strands overshoot and are clipped to the plot box.
const C_TOP = (DOSE / V_MED) * 2.5
const CV_MAX = 60
const DEFAULTS = { cvCL: 40, cvV: 25, n: 40 }

/** Every patient a different curve: variability in CL and V spreads the band. */
export default function PopPK() {
  const [cvCL, setCvCL] = useState(DEFAULTS.cvCL)
  const [cvV, setCvV] = useState(DEFAULTS.cvV)
  const [n, setN] = useState(DEFAULTS.n)
  const [seed, setSeed] = useState(1)

  const tMax = 48
  const grid = useMemo(() => linspace(0, tMax, 120), [])

  const patients = useMemo(() => {
    const zCL = normals(seed * 101, n)
    const zV = normals(seed * 101 + 1, n)
    return Array.from({ length: n }, (_, i) => {
      const CL = logNormalFromCV(CL_MED, cvCL, zCL[i])
      const V = logNormalFromCV(V_MED, cvV, zV[i])
      const k = kFromCLV(CL, V)
      return grid.map((t) => ivBolus(DOSE, V, k, t))
    })
  }, [grid, cvCL, cvV, n, seed])

  // percentile band across patients at each time
  const band = grid.map((_, ti) => {
    const col = patients.map((p) => p[ti])
    return { lo: quantile(col, 0.05), med: quantile(col, 0.5), hi: quantile(col, 0.95) }
  })

  return (
    <ConceptLayout
      conceptId="pop-pk"
      onReset={() => {
        setCvCL(DEFAULTS.cvCL)
        setCvV(DEFAULTS.cvV)
        setN(DEFAULTS.n)
      }}
      formula={<FormulaBlock latex={`CL_i = CL_{pop}\\cdot e^{\\eta_i}, \\quad \\eta_i \\sim \\mathcal{N}(0, \\omega^2)`} size={0.86} />}
      readouts={
        <>
          <StatReadout label="patients" value={String(n)} color={chart.lime} size="lg" />
          <StatReadout label="CL variability" value={`${cvCL}% CV`} color={chart.gold} />
          <StatReadout label="V variability" value={`${cvV}% CV`} color={chart.teal} />
        </>
      }
      controls={
        <>
          <LabSlider emphasis="primary" label="CL CV%" value={cvCL} onChange={setCvCL} min={0} max={CV_MAX} step={5} format={(v) => `${v}%`} color={chart.gold} />
          <LabSlider label="V CV%" value={cvV} onChange={setCvV} min={0} max={CV_MAX} step={5} format={(v) => `${v}%`} color={chart.teal} />
          <LabSlider label="patients" value={n} onChange={setN} min={5} max={120} step={5} />
          <Stack direction="row">
            <Button variant="outlined" size="small" onClick={() => setSeed((s) => s + 1)}>
              New population
            </Button>
          </Stack>
        </>
      }
      insight="The population model says one drug isn't one curve — it's a cloud. A typical patient sits in the middle; random effects (η) scatter everyone around them. The shaded 5–95% band is what dosing has to keep inside the window for."
      viz={
        <Chart ariaLabel="Population PK spaghetti plot with concentration band">
          {(w, h) => {
            const mg = { l: 50, r: 20, t: 22, b: 46 }
            const pw = w - mg.l - mg.r
            const ph = h - mg.t - mg.b
            const xs = (t: number) => mg.l + (t / tMax) * pw
            const top = C_TOP
            const ys = (c: number) => mg.t + ph - (c / top) * ph
            const path = (arr: number[]) => grid.map((t, i) => `${i ? 'L' : 'M'} ${xs(t)} ${ys(arr[i])}`).join(' ')
            const bandTop = band.map((b) => b.hi)
            const bandLo = band.map((b) => b.lo)
            const areaPath =
              grid.map((t, i) => `${i ? 'L' : 'M'} ${xs(t)} ${ys(bandTop[i])}`).join(' ') +
              ' ' +
              [...grid].reverse().map((t, i) => `L ${xs(t)} ${ys(bandLo[grid.length - 1 - i])}`).join(' ') +
              ' Z'
            return (
              <g>
                <defs>
                  <clipPath id="poppk-plot">
                    <rect x={mg.l} y={mg.t} width={pw} height={ph} />
                  </clipPath>
                </defs>
                {[0, top / 4, top / 2, (3 * top) / 4, top].map((c, i) => (
                  <g key={i}>
                    <line x1={mg.l} x2={mg.l + pw} y1={ys(c)} y2={ys(c)} stroke={chart.grid} />
                    <text x={mg.l - 8} y={ys(c) + 4} textAnchor="end" fill={chart.label} style={{ fontSize: 11, fontFamily: '"DM Mono", monospace' }}>{c >= 1 ? c.toFixed(1) : c.toFixed(2)}</text>
                  </g>
                ))}
                <g clipPath="url(#poppk-plot)">
                  {patients.map((p, i) => (
                    <path key={i} d={path(p)} fill="none" stroke={chart.lime} strokeWidth={1} opacity={0.18} />
                  ))}
                  <path d={areaPath} fill={chart.teal} opacity={0.16} />
                  <path d={path(band.map((b) => b.med))} fill="none" stroke={chart.teal} strokeWidth={2.8} />
                </g>
                <text x={xs(tMax) - 6} y={ys(band[band.length - 1].med) - 8} textAnchor="end" fill={chart.teal} style={{ fontSize: 12, fontWeight: 700, fontFamily: '"Figtree", sans-serif' }}>median · 5–95%</text>
                <XAxis ticks={[0, 12, 24, 36, 48]} y={mg.t + ph} scale={xs} format={(t) => String(t)} />
                <text x={mg.l + pw / 2} y={h - 6} textAnchor="middle" fill={chart.label} style={{ fontSize: 12, fontWeight: 600, fontFamily: '"Figtree", sans-serif' }}>time (h)</text>
              </g>
            )
          }}
        </Chart>
      }
    />
  )
}
