import { useMemo, useState } from 'react'
import ConceptLayout from '../components/ConceptLayout'
import Chart, { XAxis, VMarker } from '../components/viz/Chart'
import LabSlider from '../components/controls/LabSlider'
import FormulaBlock from '../components/FormulaBlock'
import StatReadout from '../components/StatReadout'
import { chart } from '../theme'
import { normals } from '../lib/random'
import { mean, median, binnedMode, fmt } from '../lib/stats'

const DEFAULTS = { n: 140, skew: 0, outlier: 0 }

/** Hospital length-of-stay: drag the skew and watch the three centers separate. */
export default function CentralTendency() {
  const [n, setN] = useState(DEFAULTS.n)
  const [skew, setSkew] = useState(DEFAULTS.skew)
  const [outlier, setOutlier] = useState(DEFAULTS.outlier)

  const days = useMemo(() => {
    const z = normals(7, n)
    const t = Math.abs(skew) < 0.04 ? z : z.map((v) => (Math.exp(skew * v) - 1) / skew)
    const mt = mean(t)
    const st = Math.sqrt(t.reduce((s, v) => s + (v - mt) ** 2, 0) / t.length) || 1
    const scaled = t.map((v) => 8 + 2.4 * ((v - mt) / st))
    if (outlier > 0) scaled.push(Math.max(...scaled) + outlier)
    return scaled
  }, [n, skew, outlier])

  const m = mean(days)
  const md = median(days)
  const mo = binnedMode(days, 36)

  return (
    <ConceptLayout
      conceptId="central-tendency"
      onReset={() => {
        setN(DEFAULTS.n)
        setSkew(DEFAULTS.skew)
        setOutlier(DEFAULTS.outlier)
      }}
      formula={
        <FormulaBlock
          latex={`\\bar{x} = \\tfrac{1}{n}\\textstyle\\sum x_i = ${fmt(m, 1)} \\qquad \\tilde{x} = ${fmt(md, 1)}`}
        />
      }
      readouts={
        <>
          <StatReadout label="mean" value={`${fmt(m, 1)} d`} color={chart.coral} />
          <StatReadout label="median" value={`${fmt(md, 1)} d`} color={chart.teal} />
          <StatReadout label="mode" value={`${fmt(mo, 1)} d`} color={chart.gold} />
        </>
      }
      controls={
        <>
          <LabSlider label="patients" value={n} onChange={setN} min={20} max={400} step={10} />
          <LabSlider
            label="skew"
            value={skew}
            onChange={setSkew}
            min={-1}
            max={1}
            step={0.05}
            format={(v) => fmt(v, 2)}
          />
          <LabSlider
            emphasis="primary"
            label="outlier"
            value={outlier}
            onChange={setOutlier}
            min={0}
            max={40}
            step={1}
            format={(v) => (v === 0 ? 'off' : `+${v} d`)}
            color={chart.coral}
          />
        </>
      }
      insight="Push the outlier slider: the mean chases the one extreme patient, the median barely moves. Skew the data and the three centers split apart."
      viz={
        <Chart ariaLabel="Dot plot of hospital length of stay with mean, median and mode markers">
          {(w, h) => {
            const mg = { l: 24, r: 24, t: 56, b: 44 }
            const pw = w - mg.l - mg.r
            const ph = h - mg.t - mg.b
            const lo = Math.min(...days) - 0.5
            const hi = Math.max(...days) + 0.5
            const xs = (x: number) => mg.l + ((x - lo) / (hi - lo)) * pw
            const nb = 56
            const bw = pw / nb
            const stacks: number[][] = Array.from({ length: nb }, () => [])
            days.forEach((d, i) => {
              const b = Math.min(nb - 1, Math.max(0, Math.floor(((d - lo) / (hi - lo)) * nb)))
              stacks[b].push(i)
            })
            const maxStack = Math.max(...stacks.map((s) => s.length), 1)
            const r = Math.max(2, Math.min(bw / 2 - 0.6, ph / maxStack / 2 - 0.4, 6))
            const outlierIdx = outlier > 0 ? days.length - 1 : -1
            const baseline = mg.t + ph
            return (
              <g>
                {stacks.map((stack, bi) =>
                  stack.map((di, si) => (
                    <circle
                      key={`${bi}-${si}`}
                      cx={mg.l + bi * bw + bw / 2}
                      cy={baseline - r - si * 2 * r}
                      r={r}
                      fill={di === outlierIdx ? chart.coral : chart.violet}
                      opacity={di === outlierIdx ? 1 : 0.85}
                    />
                  )),
                )}
                <VMarker x={xs(m)} y0={baseline} y1={mg.t - 26} color={chart.coral} label={`mean ${fmt(m, 1)}`} anchor="middle" />
                <VMarker x={xs(md)} y0={baseline} y1={mg.t - 4} color={chart.teal} label={`median ${fmt(md, 1)}`} dash anchor="middle" />
                <VMarker x={xs(mo)} y0={baseline} y1={mg.t + 20} color={chart.gold} label="mode" dash anchor="middle" />
                <XAxis
                  ticks={Array.from({ length: 6 }, (_, i) => lo + ((hi - lo) * i) / 5)}
                  y={baseline}
                  scale={xs}
                  format={(t) => `${fmt(t, 0)}d`}
                />
              </g>
            )
          }}
        </Chart>
      }
    />
  )
}
