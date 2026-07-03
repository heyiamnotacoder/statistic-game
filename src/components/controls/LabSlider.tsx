import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import { useTheme } from '@mui/material/styles'
import M3Slider, { type Emphasis } from './M3Slider'

/**
 * Instrument-row slider. `emphasis` sets the track thickness so a concept's
 * headline control reads as more important than its auxiliary ones.
 */
export default function LabSlider({
  label,
  value,
  onChange,
  min,
  max,
  step = 1,
  format = (v: number) => String(v),
  color,
  disabled = false,
  stacked = false,
  emphasis = 'secondary',
}: {
  label: string
  value: number
  onChange: (v: number) => void
  min: number
  max: number
  step?: number
  format?: (v: number) => string
  color?: string
  disabled?: boolean
  /** label+value above a full-width track — for narrow spots beside a knob */
  stacked?: boolean
  emphasis?: Emphasis
}) {
  const theme = useTheme()
  return (
    <Box
      sx={{
        display: 'grid',
        // value column grows to fit long labels ("100 mL/min") so it never
        // spills onto the track, but stays ≥64px so short values still align.
        gridTemplateColumns: stacked ? '1fr auto' : '84px minmax(64px, max-content) 1fr',
        alignItems: 'center',
        columnGap: 1.5,
        opacity: disabled ? 0.45 : 1,
        ...(stacked && { '& > .m3slider': { gridColumn: '1 / -1' } }),
      }}
    >
      <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 600 }} noWrap>
        {label}
      </Typography>
      <Typography
        sx={{
          fontFamily: '"DM Mono", monospace',
          fontSize: '0.82rem',
          fontVariantNumeric: 'tabular-nums',
          textAlign: 'right',
          whiteSpace: 'nowrap',
        }}
      >
        {format(value)}
      </Typography>
      <Box className="m3slider">
        <M3Slider
          ariaLabel={label}
          value={value}
          onChange={onChange}
          min={min}
          max={max}
          step={step}
          disabled={disabled}
          color={color ?? theme.palette.primary.main}
          emphasis={emphasis}
          format={format}
        />
      </Box>
    </Box>
  )
}
