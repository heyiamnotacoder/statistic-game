import { useState } from 'react'
import Box from '@mui/material/Box'
import Chip from '@mui/material/Chip'
import Typography from '@mui/material/Typography'
import ConceptLayout from '../../components/ConceptLayout'
import ConcCurve from '../../components/viz/ConcCurve'
import LabSlider from '../../components/controls/LabSlider'
import Segmented from '../../components/controls/Segmented'
import FormulaBlock from '../../components/FormulaBlock'
import StatReadout from '../../components/StatReadout'
import { chart } from '../../theme'
import { oralBateman, halfLife, linspace } from '../../lib/pk'
import { fmt } from '../../lib/stats'

const V = 30
const T_WINDOW = 60 // stable time frame so the terminal slope visibly tilts
const DEFAULTS = { ka: 0.8, k: 0.2, tlag: 0 }

/**
 * Flip-flop: the terminal slope is set by the SLOWER of ka and k. When
 * ka < k, absorption is rate-limiting and the tail reports ka, not k.
 */
export default function FlipFlop() {
  const [ka, setKa] = useState(DEFAULTS.ka)
  const [k, setK] = useState(DEFAULTS.k)
  const [tlag, setTlag] = useState(DEFAULTS.tlag)
  const [scale, setScale] = useState<'linear' | 'log'>('log')

  const flip = ka < k
  const terminal = Math.min(ka, k)
  const tMax = T_WINDOW
  const grid = linspace(0, tMax, 240)
  const pts = grid.map((t) => ({ t, c: oralBateman(100, 0.9, V, ka, k, t, tlag) }))

  return (
    <ConceptLayout
      conceptId="flip-flop"
      onReset={() => {
        setKa(DEFAULTS.ka)
        setK(DEFAULTS.k)
        setTlag(DEFAULTS.tlag)
        setScale('log')
      }}
      formula={<FormulaBlock latex={`\\lambda_z = \\min(k_a,\\,k) = ${fmt(terminal, 2)}\\,/\\text{h} \\;\\Rightarrow\\; t_{1/2,z} = ${fmt(halfLife(terminal), 1)}\\,\\text{h}`} size={0.9} />}
      readouts={
        <>
          <StatReadout label="terminal t½" value={`${fmt(halfLife(terminal), 1)} h`} color={chart.lime} size="lg" />
          <StatReadout label="ka" value={`${fmt(ka, 2)} /h`} color={chart.gold} />
          <StatReadout label="k" value={`${fmt(k, 2)} /h`} color={chart.coral} />
        </>
      }
      controls={
        <>
          <LabSlider emphasis="primary" label="abs. ka" value={ka} onChange={setKa} min={0.05} max={1.5} step={0.05} format={(v) => `${fmt(v, 2)} /h`} color={chart.gold} />
          <LabSlider label="elim. k" value={k} onChange={setK} min={0.05} max={1.5} step={0.05} format={(v) => `${fmt(v, 2)} /h`} color={chart.coral} />
          <LabSlider emphasis="tertiary" label="lag time" value={tlag} onChange={setTlag} min={0} max={8} step={0.5} format={(v) => `${fmt(v, 1)} h`} />
          <Box>
            <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 600, mb: 1 }}>
              axis
            </Typography>
            <Segmented value={scale} onChange={setScale} options={[{ value: 'linear', label: 'Linear' }, { value: 'log', label: 'Semi-log' }]} />
          </Box>
          <Chip
            label={flip ? 'flip-flop: tail reports ka, not k' : 'normal: tail reports k'}
            sx={{ alignSelf: 'flex-start', bgcolor: flip ? chart.goldSoft : 'rgba(208,188,255,0.10)', color: flip ? '#E3BC7A' : 'text.secondary', fontWeight: 700 }}
          />
        </>
      }
      insight="The terminal slope belongs to whichever rate is slower. Normally elimination is slow, so the tail's half-life is the drug's. But make absorption slower than elimination (a depot or extended-release) and the tail now measures absorption — the two have flipped."
      viz={
        <ConcCurve
          ariaLabel="Flip-flop kinetics concentration curve"
          series={[{ points: pts, color: flip ? chart.gold : chart.lime, fill: scale === 'linear' }]}
          tMax={tMax}
          cMin={0.02}
          log={scale === 'log'}
        />
      }
    />
  )
}
