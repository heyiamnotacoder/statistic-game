import { useMemo, useState } from 'react'
import Stack from '@mui/material/Stack'
import Button from '@mui/material/Button'
import FormControlLabel from '@mui/material/FormControlLabel'
import Switch from '@mui/material/Switch'
import ConceptLayout from '../components/ConceptLayout'
import Chart, { XAxis, VMarker } from '../components/viz/Chart'
import LabSlider from '../components/controls/LabSlider'
import FormulaBlock from '../components/FormulaBlock'
import StatReadout from '../components/StatReadout'
import { chart } from '../theme'
import { normals } from '../lib/random'
import { pearsonR, olsFit, fmt } from '../lib/stats'

const DEFAULTS = { r: 0.7, n: 80 }
const X_LO = 15
const X_HI = 45
const Y_LO = 80
const Y_HI = 175

/** BMI vs systolic BP: dial the cloud's tightness, then throw in one outlier. */
export default function Correlation() {
  const [r, setR] = useState(DEFAULTS.r)
  const [n, setN] = useState(DEFAULTS.n)
  const [outlier, setOutlier] = useState(false)
  const [residuals, setResiduals] = useState(false)
  const [seed, setSeed] = useState(3)
  const [hover, setHover] = useState<number | null>(null)

  const pts = useMemo(() => {
    const zx = normals(seed * 17, n)
    const ze = normals(seed * 17 + 1, n)
    const out = zx.map((x, i) => {
      const y = r * x + Math.sqrt(Math.max(0, 1 - r * r)) * ze[i]
      return { x: 29 + 4.2 * x, y: 125 + 13 * y }
    })
    if (outlier) out.push({ x: 43, y: 92 })
    return out
  }, [r, n, seed, outlier])

  const xsArr = pts.map((p) => p.x)
  const ysArr = pts.map((p) => p.y)
  const rObs = pearsonR(xsArr, ysArr)
  const { slope, intercept } = olsFit(xsArr, ysArr)

  return (
    <ConceptLayout
      conceptId="correlation"
      onReset={() => {
        setR(DEFAULTS.r)
        setN(DEFAULTS.n)
        setOutlier(false)
        setResiduals(false)
      }}
      formula={
        <FormulaBlock
          latex={`r = ${fmt(rObs, 2)} \\qquad \\hat{y} = ${fmt(intercept, 0)} + ${fmt(slope, 1)}\\,x`}
        />
      }
      readouts={
        <>
          <StatReadout label="r observed" value={fmt(rObs, 2)} color={chart.violet} size="lg" />
          <StatReadout label="r² explained" value={fmt(rObs * rObs, 2)} />
          <StatReadout label="slope" value={`${fmt(slope, 1)} mmHg/unit`} color={chart.coral} />
        </>
      }
      controls={
        <>
          <LabSlider
            emphasis="primary"
            label="true r"
            value={r}
            onChange={setR}
            min={-1}
            max={1}
            step={0.02}
            format={(v) => fmt(v, 2)}
          />
          <LabSlider label="patients" value={n} onChange={setN} min={10} max={300} step={5} />
          <Stack direction="row" spacing={2} alignItems="center" flexWrap="wrap">
            <FormControlLabel
              control={<Switch checked={outlier} onChange={(e) => setOutlier(e.target.checked)} />}
              label="one outlier"
            />
            <FormControlLabel
              control={<Switch checked={residuals} onChange={(e) => setResiduals(e.target.checked)} />}
              label="residuals"
            />
            <Button variant="outlined" size="small" onClick={() => setSeed((s) => s + 1)}>
              New cloud
            </Button>
          </Stack>
        </>
      }
      insight="r measures how tightly the cloud hugs the line, not how steep the line is. Flip the outlier on and watch one patient strangle the correlation."
      viz={
        <Chart ariaLabel="Scatter plot of BMI versus systolic blood pressure with fitted regression line">
          {(w, h) => {
            const mg = { l: 46, r: 24, t: 30, b: 46 }
            const pw = w - mg.l - mg.r
            const ph = h - mg.t - mg.b
            const sx = (v: number) => mg.l + ((v - X_LO) / (X_HI - X_LO)) * pw
            const sy = (v: number) => mg.t + ph - ((v - Y_LO) / (Y_HI - Y_LO)) * ph
            const clip = (p: { x: number; y: number }) =>
              p.x >= X_LO && p.x <= X_HI && p.y >= Y_LO && p.y <= Y_HI
            const lineY = (x: number) => intercept + slope * x
            const outlierIdx = outlier ? pts.length - 1 : -1
            return (
              <g>
                {residuals &&
                  pts.filter(clip).map((p, i) => (
                    <line
                      key={`r${i}`}
                      x1={sx(p.x)}
                      y1={sy(p.y)}
                      x2={sx(p.x)}
                      y2={sy(Math.max(Y_LO, Math.min(Y_HI, lineY(p.x))))}
                      stroke={chart.gold}
                      strokeWidth={1.2}
                      opacity={0.5}
                    />
                  ))}
                <line
                  x1={sx(X_LO)}
                  y1={sy(Math.max(Y_LO, Math.min(Y_HI, lineY(X_LO))))}
                  x2={sx(X_HI)}
                  y2={sy(Math.max(Y_LO, Math.min(Y_HI, lineY(X_HI))))}
                  stroke={chart.coral}
                  strokeWidth={2.5}
                  strokeLinecap="round"
                />
                {pts.map((p, i) =>
                  clip(p) ? (
                    <circle
                      key={i}
                      cx={sx(p.x)}
                      cy={sy(p.y)}
                      r={i === outlierIdx ? 8 : hover === i ? 7 : 4.5}
                      fill={i === outlierIdx ? chart.gold : chart.violet}
                      stroke="#0E0D13"
                      strokeWidth={1.5}
                      opacity={i === outlierIdx ? 1 : 0.85}
                      onMouseEnter={() => setHover(i)}
                      onMouseLeave={() => setHover(null)}
                    />
                  ) : null,
                )}
                {hover !== null && pts[hover] && clip(pts[hover]) && (
                  <g pointerEvents="none">
                    <rect
                      x={Math.min(sx(pts[hover].x) + 10, w - 150)}
                      y={sy(pts[hover].y) - 34}
                      width={138}
                      height={26}
                      rx={8}
                      fill="#2E2740"
                    />
                    <text
                      x={Math.min(sx(pts[hover].x) + 10, w - 150) + 69}
                      y={sy(pts[hover].y) - 16}
                      textAnchor="middle"
                      fill={chart.ink}
                      style={{ fontFamily: '"DM Mono", monospace', fontSize: 11.5 }}
                    >
                      BMI {fmt(pts[hover].x, 1)} · {fmt(pts[hover].y, 0)} mmHg
                    </text>
                  </g>
                )}
                {outlier && (
                  <VMarker x={sx(43)} y0={sy(92) + 14} y1={sy(92) + 15} color={chart.gold} label="the outlier" anchor="end" />
                )}
                <XAxis ticks={[15, 25, 35, 45]} y={mg.t + ph} scale={sx} format={(t) => String(t)} />
                <text x={mg.l + pw / 2} y={h - 6} textAnchor="middle" fill={chart.label} style={{ fontSize: 12, fontWeight: 600, fontFamily: '"Figtree", sans-serif' }}>
                  body-mass index
                </text>
                {[100, 140].map((t) => (
                  <g key={t}>
                    <line x1={mg.l} x2={mg.l + pw} y1={sy(t)} y2={sy(t)} stroke={chart.grid} />
                    <text x={mg.l - 8} y={sy(t) + 4} textAnchor="end" fill={chart.label} style={{ fontSize: 11, fontFamily: '"DM Mono", monospace' }}>
                      {t}
                    </text>
                  </g>
                ))}
                <text
                  x={14}
                  y={mg.t + ph / 2}
                  textAnchor="middle"
                  fill={chart.label}
                  transform={`rotate(-90 14 ${mg.t + ph / 2})`}
                  style={{ fontSize: 12, fontWeight: 600, fontFamily: '"Figtree", sans-serif' }}
                >
                  systolic BP (mmHg)
                </text>
              </g>
            )
          }}
        </Chart>
      }
    />
  )
}
