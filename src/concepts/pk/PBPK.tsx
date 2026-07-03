import { useMemo, useState } from 'react'
import Box from '@mui/material/Box'
import Stack from '@mui/material/Stack'
import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'
import ConceptLayout from '../../components/ConceptLayout'
import ConcCurve, { type Series } from '../../components/viz/ConcCurve'
import { PBPK_COLORS } from '../../components/viz/PBPKDiagram'
import LabSlider from '../../components/controls/LabSlider'
import Segmented from '../../components/controls/Segmented'
import FormulaBlock from '../../components/FormulaBlock'
import StatReadout from '../../components/StatReadout'
import { chart } from '../../theme'
import { pbpkModel, PBPK_VB, type PbpkOrgan } from '../../lib/pk'
import { fmt } from '../../lib/stats'
import pbpkFigure from '../../assets/pbpk-organs.webp'

const T_MAX = 24
// Linear zooms time in: on a linear axis the distribution + elimination all
// happen in the first ~half-day, so the back half of a 24 h window is dead flat.
const T_MAX_LINEAR = 12
const DOSE_MIN = 20
const DOSE_MAX = 200
// Stable axes from slider ranges: log spans the whole disposition; the IV peak
// (Dose/Vb at max dose) pins the top so raising the dose visibly lifts the curve.
const C_TOP_LOG = (DOSE_MAX / PBPK_VB) * 1.02
const C_MIN = 0.01
// Linear view is a different story: the IV bolus starts at Dose/Vb (~18–36 mg/L)
// but redistributes within minutes to Dose/Vdss (~0.5–2.5 mg/L), where the whole
// disposition + organ overlay actually lives. So the linear axis targets that band
// (raising the dose still visibly lifts it); the brief entry spike clips to the box.
const C_TOP_LINEAR = 2.5

// organs shown in the overlay (the pedagogically important four)
const OVERLAY: PbpkOrgan[] = ['liver', 'kidney', 'muscle', 'fat']

const DEFAULTS = {
  mode: 'iv' as 'iv' | 'oral',
  dose: 100,
  CLren: 8,
  CLhep: 40,
  F: 0.8,
  MTT: 1.5,
  Kp: { liver: 3, kidney: 3, gut: 2, muscle: 2, bone: 1.5, fat: 5 } as Record<PbpkOrgan, number>,
}

/** Perfusion-limited PBPK you can steer: organs plumbed by blood flow. */
export default function PBPK() {
  const [mode, setMode] = useState(DEFAULTS.mode)
  const [dose, setDose] = useState(DEFAULTS.dose)
  const [CLren, setCLren] = useState(DEFAULTS.CLren)
  const [CLhep, setCLhep] = useState(DEFAULTS.CLhep)
  const [F, setF] = useState(DEFAULTS.F)
  const [MTT, setMTT] = useState(DEFAULTS.MTT)
  const [Kp, setKp] = useState<Record<PbpkOrgan, number>>({ ...DEFAULTS.Kp })
  const [scale, setScale] = useState<'linear' | 'log'>('log')
  const [showOrgans, setShowOrgans] = useState(false)

  const setKpOf = (o: PbpkOrgan) => (v: number) => setKp((prev) => ({ ...prev, [o]: v }))

  const sol = useMemo(
    () => pbpkModel({ mode, dose, CLren, CLhep, Kp, F, MTT, tMax: T_MAX, nOut: 320 }),
    [mode, dose, CLren, CLhep, Kp, F, MTT],
  )

  const pts = (arr: number[]): { t: number; c: number }[] => sol.t.map((t, i) => ({ t, c: arr[i] }))

  const plasma: Series = {
    points: pts(sol.blood),
    color: chart.lime,
    width: 3.2,
    fill: scale === 'linear' && !showOrgans,
  }
  const organSeries: Series[] = showOrgans
    ? OVERLAY.map((o) => ({ points: pts(sol[o]), color: PBPK_COLORS[o], width: 1.8 }))
    : []

  const reset = () => {
    setMode(DEFAULTS.mode)
    setDose(DEFAULTS.dose)
    setCLren(DEFAULTS.CLren)
    setCLhep(DEFAULTS.CLhep)
    setF(DEFAULTS.F)
    setMTT(DEFAULTS.MTT)
    setKp({ ...DEFAULTS.Kp })
    setScale('log')
    setShowOrgans(false)
  }

  return (
    <ConceptLayout
      conceptId="pbpk"
      onReset={reset}
      formula={
        <FormulaBlock
          latex={`V_b\\frac{dC_b}{dt}=\\sum_i Q_i\\frac{C_i}{K_{p,i}}-C_b\\sum_i Q_i`}
          size={0.92}
        />
      }
      readouts={
        <>
          <StatReadout label="Vd,ss" value={`${fmt(sol.Vdss, 0)} L`} color={chart.lime} size="lg" />
          <StatReadout label="terminal t½" value={Number.isFinite(sol.thalf) ? `${fmt(sol.thalf, 1)} h` : '—'} color={chart.gold} />
          <StatReadout label="hepatic CL" value={`${fmt(CLhep, 0)} L/h`} color={PBPK_COLORS.liver} />
          <StatReadout label="renal CL" value={`${fmt(CLren, 0)} L/h`} color={PBPK_COLORS.kidney} />
          {mode === 'oral' && <StatReadout label="F absorbed" value={fmt(F, 2)} color={PBPK_COLORS.gut} />}
        </>
      }
      controls={
        <>
          <Box>
            <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 600, mb: 1 }}>
              route
            </Typography>
            <Segmented
              value={mode}
              onChange={setMode}
              options={[
                { value: 'iv', label: 'IV bolus' },
                { value: 'oral', label: 'Oral' },
              ]}
            />
          </Box>

          <LabSlider emphasis="primary" label="dose" value={dose} onChange={setDose} min={DOSE_MIN} max={DOSE_MAX} step={10} format={(v) => `${v} mg`} />

          <Typography variant="overline" sx={{ color: 'text.secondary' }}>
            excretion
          </Typography>
          <LabSlider label="renal CL" value={CLren} onChange={setCLren} min={0} max={60} step={2} format={(v) => `${v} L/h`} color={PBPK_COLORS.kidney} />
          <LabSlider label="hepatic CL" value={CLhep} onChange={setCLhep} min={2} max={120} step={2} format={(v) => `${v} L/h`} color={PBPK_COLORS.liver} />

          <Typography variant="overline" sx={{ color: 'text.secondary' }}>
            tissue permeability (Kp)
          </Typography>
          <LabSlider emphasis="primary" label="fat" value={Kp.fat} onChange={setKpOf('fat')} min={1} max={15} step={0.5} format={(v) => fmt(v, 1)} color={PBPK_COLORS.fat} />
          <LabSlider label="liver" value={Kp.liver} onChange={setKpOf('liver')} min={0.5} max={8} step={0.5} format={(v) => fmt(v, 1)} color={PBPK_COLORS.liver} />
          <LabSlider label="kidney" value={Kp.kidney} onChange={setKpOf('kidney')} min={0.5} max={8} step={0.5} format={(v) => fmt(v, 1)} color={PBPK_COLORS.kidney} />
          <LabSlider label="gut" value={Kp.gut} onChange={setKpOf('gut')} min={0.5} max={8} step={0.5} format={(v) => fmt(v, 1)} color={PBPK_COLORS.gut} />
          <LabSlider emphasis="tertiary" label="muscle" value={Kp.muscle} onChange={setKpOf('muscle')} min={0.5} max={6} step={0.5} format={(v) => fmt(v, 1)} color={PBPK_COLORS.muscle} />
          <LabSlider emphasis="tertiary" label="bone" value={Kp.bone} onChange={setKpOf('bone')} min={0.5} max={6} step={0.5} format={(v) => fmt(v, 1)} color={PBPK_COLORS.bone} />

          {mode === 'oral' && (
            <>
              <Typography variant="overline" sx={{ color: 'text.secondary' }}>
                oral absorption
              </Typography>
              <LabSlider label="bioavailability F" value={F} onChange={setF} min={0.1} max={1} step={0.05} format={(v) => fmt(v, 2)} color={PBPK_COLORS.gut} />
              <LabSlider label="transit time" value={MTT} onChange={setMTT} min={0.3} max={6} step={0.1} format={(v) => `${fmt(v, 1)} h`} color={PBPK_COLORS.gut} />
            </>
          )}
        </>
      }
      insight="PBPK plumbs real organs with real blood flows. Two things happen on different clocks. Blood flow sets speed: the small high-flow organs — liver, kidney, gut — equilibrate almost instantly, carving the fast early drop after an IV dose, and the liver + kidney are where drug actually leaves. But what fills the tank is volume × Kp: the big tissues drive Vd,ss and the terminal tail. Fat is the star reservoir — turn its Kp up and its 19 L soak up drug, ballooning Vd,ss and stretching the tail for hours; muscle does the same, more gently. Oral doses hit the gut first and lose some to hepatic first-pass before ever reaching the blood."
      viz={
        <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', gap: 1, minHeight: 0, overflowY: 'auto' }}>
          <Stack direction="row" spacing={1.5} alignItems="center" flexWrap="wrap" sx={{ rowGap: 1 }}>
            <Segmented
              value={scale}
              onChange={setScale}
              options={[
                { value: 'log', label: 'Semi-log' },
                { value: 'linear', label: 'Linear' },
              ]}
            />
            <Button
              variant={showOrgans ? 'contained' : 'outlined'}
              size="small"
              onClick={() => setShowOrgans((s) => !s)}
            >
              Organ curves
            </Button>
            {showOrgans && (
              <Stack direction="row" spacing={1.25} flexWrap="wrap" sx={{ rowGap: 0.5 }}>
                {(['blood', ...OVERLAY] as ('blood' | PbpkOrgan)[]).map((o) => (
                  <Stack key={o} direction="row" spacing={0.5} alignItems="center">
                    <Box sx={{ width: 10, height: 10, borderRadius: '3px', bgcolor: o === 'blood' ? chart.lime : PBPK_COLORS[o] }} />
                    <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                      {o === 'blood' ? 'plasma' : o}
                    </Typography>
                  </Stack>
                ))}
              </Stack>
            )}
          </Stack>

          <Box sx={{ flex: 1, minHeight: { xs: 300, md: 'calc(100dvh - 250px)' } }}>
            <ConcCurve
              ariaLabel="Plasma concentration–time curve for the PBPK model"
              series={[...organSeries, plasma]}
              tMax={scale === 'log' ? T_MAX : T_MAX_LINEAR}
              cMax={scale === 'log' ? C_TOP_LOG : C_TOP_LINEAR}
              cMin={C_MIN}
              log={scale === 'log'}
              xTicks={scale === 'log' ? [0, 6, 12, 18, 24] : [0, 3, 6, 9, 12]}
            />
          </Box>

          {/* whole-body reference figure — organs in parallel between arterial & venous blood */}
          <Box sx={{ flexShrink: 0, pt: 0.5 }}>
            <Typography variant="overline" sx={{ color: 'text.secondary', display: 'block', mb: 1 }}>
              whole-body map · organs in parallel
            </Typography>
            <Box
              sx={{
                bgcolor: '#F3F1EC',
                borderRadius: '20px',
                p: { xs: 1.5, md: 2 },
                display: 'flex',
                justifyContent: 'center',
              }}
            >
              <Box
                component="img"
                src={pbpkFigure}
                alt="Whole-body PBPK model: each organ sits in parallel, fed by arterial blood (red) and draining into venous blood (blue); gut absorbs oral drug, liver and kidney clear it."
                sx={{ width: '100%', maxWidth: 360, height: 'auto', display: 'block' }}
              />
            </Box>
          </Box>
        </Box>
      }
    />
  )
}
