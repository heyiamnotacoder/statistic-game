import { useMemo, useState } from 'react'
import ConceptLayout from '../../components/ConceptLayout'
import Chart, { XAxis } from '../../components/viz/Chart'
import LabSlider from '../../components/controls/LabSlider'
import FormulaBlock from '../../components/FormulaBlock'
import StatReadout from '../../components/StatReadout'
import { chart } from '../../theme'
import { oralBateman, emax as emaxFn, halfLife, linspace } from '../../lib/pk'
import { fmt } from '../../lib/stats'

const V = 30
const ka = 1.2
const k = 0.2
const E0 = 0
const EMAX = 100
const EC50 = 1.4
const DEFAULTS = { ke0: 0.4 }

/** Effect lags concentration through a hypothetical effect compartment → hysteresis. */
export default function EffectCompartment() {
  const [ke0, setKe0] = useState(DEFAULTS.ke0)

  const tMax = 36
  const grid = useMemo(() => linspace(0, tMax, 300), [])
  const C = grid.map((t) => oralBateman(100, 0.9, V, ka, k, t))
  // integrate dCe/dt = ke0·(C − Ce) with RK4, sampling plasma C on the grid
  const Ce = useMemo(() => {
    const f = (cc: number, y: number) => ke0 * (cc - y)
    const out = [0]
    let ce = 0
    for (let j = 1; j < grid.length; j++) {
      const h = grid[j] - grid[j - 1]
      const c0 = C[j - 1]
      const c1 = C[j]
      const cm = (c0 + c1) / 2
      const k1 = f(c0, ce)
      const k2 = f(cm, ce + (h / 2) * k1)
      const k3 = f(cm, ce + (h / 2) * k2)
      const k4 = f(c1, ce + h * k3)
      ce = ce + (h / 6) * (k1 + 2 * k2 + 2 * k3 + k4)
      out.push(ce)
    }
    return out
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [grid, ke0])
  const E = Ce.map((ce) => emaxFn(ce, E0, EMAX, EC50, 1.4))
  const cmax = Math.max(...C, 0.01)
  const t12eq = halfLife(ke0)

  return (
    <ConceptLayout
      conceptId="hysteresis"
      onReset={() => setKe0(DEFAULTS.ke0)}
      formula={<FormulaBlock latex={`\\frac{dC_e}{dt} = k_{e0}\\,(C - C_e), \\quad t_{1/2,eq} = ${fmt(t12eq, 1)}\\,\\text{h}`} size={0.9} />}
      readouts={
        <>
          <StatReadout label="ke0" value={`${fmt(ke0, 2)} /h`} color={chart.lime} size="lg" />
          <StatReadout label="equil. t½" value={`${fmt(t12eq, 1)} h`} color={chart.gold} />
          <StatReadout label="peak effect" value={fmt(Math.max(...E, 0), 0)} color={chart.teal} />
        </>
      }
      controls={
        <>
          <LabSlider emphasis="primary" label="ke0 (link rate)" value={ke0} onChange={setKe0} min={0.03} max={3} step={0.03} format={(v) => `${fmt(v, 2)} /h`} />
        </>
      }
      insight="Effect often trails the blood level: the drug must first reach the site of action. Model that with an effect compartment (Ce). Plot effect against plasma concentration over time and it traces a loop — the same concentration gives less effect on the way up than on the way down. A fast ke0 collapses the loop; a slow one opens it wide."
      viz={
        <Chart ariaLabel="Effect compartment hysteresis loop and time courses">
          {(w, h) => {
            const timeH = Math.min(120, h * 0.34)
            const mgT = { l: 50, r: 20, t: 20 }
            const pwT = w - mgT.l - mgT.r
            const xsT = (t: number) => mgT.l + (t / tMax) * pwT
            const ysT = (c: number) => mgT.t + timeH - 30 - (c / cmax) * (timeH - 40)
            const pathT = (arr: number[]) => grid.map((t, i) => `${i ? 'L' : 'M'} ${xsT(t)} ${ysT(arr[i])}`).join(' ')

            // hysteresis loop panel
            const top = timeH + 24
            const mg = { l: 54, r: 20, b: 46 }
            const pw = w - mg.l - mg.r
            const ph = h - top - mg.b
            const eTop = EMAX * 1.05
            const xOf = (c: number) => mg.l + (c / (cmax * 1.05)) * pw
            const yOf = (e: number) => top + ph - (e / eTop) * ph
            const loop = grid.map((_, i) => `${i ? 'L' : 'M'} ${xOf(C[i])} ${yOf(E[i])}`).join(' ')
            // direct (no-lag) reference: E vs C using C itself
            const ref: string[] = []
            for (let i = 0; i <= 100; i++) {
              const c = (cmax * i) / 100
              ref.push(`${i ? 'L' : 'M'} ${xOf(c)} ${yOf(emaxFn(c, E0, EMAX, EC50, 1.4))}`)
            }
            const arrowI = Math.round(grid.length * 0.25)

            return (
              <g>
                {/* time courses */}
                <path d={pathT(C)} fill="none" stroke={chart.gold} strokeWidth={2.2} />
                <path d={pathT(Ce)} fill="none" stroke={chart.lime} strokeWidth={2.2} strokeDasharray="5 4" />
                <text x={xsT(tMax) - 4} y={ysT(C[grid.length - 1]) - 6} textAnchor="end" fill={chart.gold} style={{ fontSize: 11, fontWeight: 700, fontFamily: '"Figtree", sans-serif' }}>plasma C</text>
                <text x={mgT.l + 4} y={mgT.t + 10} fill={chart.lime} style={{ fontSize: 11, fontWeight: 700, fontFamily: '"Figtree", sans-serif' }}>effect-site Ce</text>
                <XAxis ticks={[0, 12, 24, 36]} y={mgT.t + timeH - 30} scale={xsT} format={(t) => String(t)} />

                {/* hysteresis loop */}
                {[0, eTop / 2, eTop].map((e, i) => (
                  <line key={i} x1={mg.l} x2={mg.l + pw} y1={yOf(e)} y2={yOf(e)} stroke={chart.grid} />
                ))}
                <path d={ref.join(' ')} fill="none" stroke={chart.label} strokeWidth={1.6} strokeDasharray="5 5" opacity={0.5} />
                <path d={loop} fill="none" stroke={chart.teal} strokeWidth={2.8} strokeLinejoin="round" />
                {/* direction arrow */}
                <circle cx={xOf(C[arrowI])} cy={yOf(E[arrowI])} r={4} fill={chart.teal} />
                <text x={mg.l + pw - 4} y={yOf(eTop) + 14} textAnchor="end" fill={chart.label} style={{ fontSize: 11, fontFamily: '"Figtree", sans-serif' }}>dashed = no lag</text>
                <XAxis ticks={[0, cmax / 2, cmax].map((c) => +c.toFixed(1))} y={top + ph} scale={xOf} format={(t) => fmt(t, 1)} />
                <text x={mg.l + pw / 2} y={h - 6} textAnchor="middle" fill={chart.label} style={{ fontSize: 12, fontWeight: 600, fontFamily: '"Figtree", sans-serif' }}>plasma concentration (mg/L)</text>
                <text x={16} y={top + ph / 2} textAnchor="middle" fill={chart.label} transform={`rotate(-90 16 ${top + ph / 2})`} style={{ fontSize: 12, fontWeight: 600, fontFamily: '"Figtree", sans-serif' }}>effect</text>
              </g>
            )
          }}
        </Chart>
      }
    />
  )
}
