import type { ReactNode } from 'react'
import { Link as RouterLink } from 'react-router-dom'
import Box from '@mui/material/Box'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import IconButton from '@mui/material/IconButton'
import Button from '@mui/material/Button'
import Divider from '@mui/material/Divider'
import Tooltip from '@mui/material/Tooltip'
import { conceptById, tierOf, domainSiblings } from '../concepts/registry'
import Grain from './Grain'
import M3Shape from './M3Shape'
import { surfaces } from '../theme'

/**
 * The split-panel shell every concept renders into, as an m3.material.io
 * bento: two surface-container cards with a gutter on the near-black page.
 */
export default function ConceptLayout({
  conceptId,
  formula,
  readouts,
  controls,
  insight,
  viz,
  onReset,
}: {
  conceptId: string
  formula?: ReactNode
  readouts?: ReactNode
  controls: ReactNode
  insight?: string
  viz: ReactNode
  onReset?: () => void
}) {
  const concept = conceptById(conceptId)!
  const tier = tierOf(concept)
  const { prev, next } = domainSiblings(concept)

  return (
    <Box
      sx={{
        height: { md: '100dvh' },
        minHeight: '100dvh',
        display: 'grid',
        gridTemplateColumns: { xs: '1fr', md: 'minmax(370px, 440px) 1fr' },
        gridTemplateRows: { xs: 'auto auto', md: '1fr' },
        gap: 2,
        p: 2,
        bgcolor: 'background.default',
      }}
    >
      {/* page-wide grain */}
      <Box aria-hidden sx={{ position: 'fixed', inset: 0, zIndex: 0, pointerEvents: 'none' }}>
        <Grain opacity={0.05} />
      </Box>

      {/* left instrument card */}
      <Box
        sx={{
          position: 'relative',
          bgcolor: surfaces.panel,
          borderRadius: '28px',
          display: 'flex',
          flexDirection: 'column',
          overflowY: { md: 'auto' },
          order: { xs: 2, md: 1 },
          zIndex: 1,
        }}
      >
        <Stack sx={{ p: 3, pb: 3.5, flex: 1 }} spacing={2.5}>
          <Stack direction="row" alignItems="center" justifyContent="space-between">
            <Tooltip title="All concepts">
              <IconButton component={RouterLink} to={concept.domain === 'pkpd' ? '/pk' : '/'} aria-label="back to all concepts" size="small">
                <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden>
                  <path d="M12.5 4 L 6.5 10 L 12.5 16" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </IconButton>
            </Tooltip>
            {onReset && (
              <Tooltip title="Reset">
                <IconButton onClick={onReset} aria-label="reset controls" size="small">
                  <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden>
                    <path d="M9 2.5 A 6.5 6.5 0 1 0 15.5 9" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" />
                    <path d="M9 0.5 L 9 5 L 13 2.8 Z" fill="currentColor" />
                  </svg>
                </IconButton>
              </Tooltip>
            )}
          </Stack>

          <Box>
            <Stack direction="row" spacing={1.25} alignItems="center" sx={{ mb: 0.75 }}>
              <M3Shape shape={tier.shape} size={18} color={tier.accent} />
              <Typography variant="overline" sx={{ color: tier.accent }}>
                {tier.name}
              </Typography>
            </Stack>
            <Typography variant="h4" sx={{ fontWeight: 500 }}>
              {concept.title}
            </Typography>
            <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5 }}>
              {concept.hook}
            </Typography>
          </Box>

          {formula && (
            <Box
              sx={{
                bgcolor: surfaces.raised,
                borderRadius: '20px',
                px: 2.5,
                py: 1.5,
              }}
            >
              {formula}
            </Box>
          )}

          {readouts && (
            <Box sx={{ display: 'flex', gap: 3, flexWrap: 'wrap', rowGap: 1.5 }}>{readouts}</Box>
          )}

          <Divider />

          <Stack spacing={2.25} sx={{ flex: 1 }}>
            {controls}
          </Stack>

          {insight && (
            <Box
              sx={{
                position: 'relative',
                bgcolor: tier.container.bg,
                borderRadius: '20px',
                px: 2.5,
                py: 2,
                overflow: 'hidden',
              }}
            >
              <Grain opacity={0.08} />
              <Typography variant="body2" sx={{ color: tier.container.on, position: 'relative', zIndex: 2 }}>
                {insight}
              </Typography>
            </Box>
          )}

          <Stack direction="row" spacing={1} justifyContent="space-between">
            {prev ? (
              <Button component={RouterLink} to={`/c/${prev.id}`} size="small" variant="text" sx={{ color: 'text.secondary' }}>
                ← {prev.title}
              </Button>
            ) : (
              <span />
            )}
            {next && (
              <Button component={RouterLink} to={`/c/${next.id}`} size="small" variant="text" sx={{ color: 'text.secondary' }}>
                {next.title} →
              </Button>
            )}
          </Stack>
        </Stack>
      </Box>

      {/* right visualization card */}
      <Box
        sx={{
          position: 'relative',
          order: { xs: 1, md: 2 },
          minHeight: { xs: '52dvh', md: 'auto' },
          display: 'flex',
          flexDirection: 'column',
          p: { xs: 2, md: 3.5 },
          bgcolor: surfaces.panel,
          borderRadius: '28px',
          overflow: 'hidden',
          zIndex: 1,
        }}
      >
        <Grain opacity={0.06} />
        <Box
          aria-hidden
          sx={{ position: 'absolute', bottom: -34, right: -30, opacity: 0.1, zIndex: 0 }}
        >
          <M3Shape shape={tier.shape} size={170} color={tier.accent} rotate={-12} />
        </Box>
        <Box sx={{ position: 'relative', flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', zIndex: 2 }}>
          {viz}
        </Box>
      </Box>
    </Box>
  )
}
