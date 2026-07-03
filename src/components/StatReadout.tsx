import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'

/** Big instrument-panel number with a small label and an optional series-color tick. */
export default function StatReadout({
  label,
  value,
  color,
  size = 'md',
}: {
  label: string
  value: string
  color?: string
  size?: 'sm' | 'md' | 'lg'
}) {
  const fontSize = size === 'lg' ? '2rem' : size === 'md' ? '1.45rem' : '1.1rem'
  return (
    <Box sx={{ minWidth: 0 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
        {color && (
          <Box
            sx={{ width: 10, height: 10, borderRadius: '3px', bgcolor: color, flexShrink: 0 }}
          />
        )}
        <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>
          {label}
        </Typography>
      </Box>
      <Typography
        sx={{
          fontFamily: '"DM Mono", monospace',
          fontSize,
          lineHeight: 1.2,
          fontVariantNumeric: 'tabular-nums',
          whiteSpace: 'nowrap',
        }}
      >
        {value}
      </Typography>
    </Box>
  )
}
