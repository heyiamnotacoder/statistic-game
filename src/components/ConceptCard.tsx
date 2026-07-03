import { Link as RouterLink } from 'react-router-dom'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import ButtonBase from '@mui/material/ButtonBase'
import { motion } from 'framer-motion'
import type { Concept, Tier } from '../concepts/registry'
import Glyph from './Glyph'
import Grain from './Grain'
import M3Shape from './M3Shape'
import { surfaces } from '../theme'

/**
 * m3.material.io bento card: flat surface-container at rest; `featured`
 * concepts get the full colored tonal-container treatment.
 */
export default function ConceptCard({ concept, tier }: { concept: Concept; tier: Tier }) {
  const featured = Boolean(concept.featured)
  const bg = featured ? tier.container.bg : surfaces.panel
  const fg = featured ? tier.container.on : '#E6E1E9'
  const sub = featured ? tier.container.on : '#A6A0AE'

  return (
    <motion.div
      whileHover={{ y: -5 }}
      whileTap={{ scale: 0.98 }}
      transition={{ type: 'spring', stiffness: 350, damping: 25 }}
      style={{ display: 'grid' }}
    >
      <ButtonBase
        component={RouterLink}
        to={`/c/${concept.id}`}
        focusRipple
        sx={{
          position: 'relative',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-start',
          justifyContent: 'flex-end',
          textAlign: 'left',
          height: 200,
          borderRadius: '28px',
          p: 3,
          bgcolor: bg,
          overflow: 'hidden',
          transition: 'background-color 200ms ease',
          '&:hover': { bgcolor: featured ? bg : surfaces.raised },
          '&:hover .card-shape': { transform: 'rotate(18deg) scale(1.06)' },
          '&:focus-visible': { outline: `3px solid ${tier.accent}`, outlineOffset: 2 },
        }}
      >
        {featured && <Grain opacity={0.09} />}
        <Box
          className="card-shape"
          sx={{
            position: 'absolute',
            top: 18,
            right: 20,
            transition: 'transform 350ms cubic-bezier(0.2, 0, 0, 1)',
            opacity: featured ? 0.5 : 0.35,
          }}
        >
          <M3Shape shape={tier.shape} size={44} color={featured ? tier.container.on : tier.accent} />
        </Box>
        <Box
          sx={{
            position: 'absolute',
            top: 20,
            left: 24,
            width: 56,
            height: 56,
            borderRadius: '18px',
            display: 'grid',
            placeItems: 'center',
            bgcolor: featured ? 'rgba(0,0,0,0.22)' : `${tier.container.bg}66`,
          }}
        >
          <Glyph id={concept.glyph} color={featured ? tier.container.on : tier.accent} size={36} />
        </Box>
        <Box sx={{ position: 'relative', zIndex: 2 }}>
          <Typography variant="h6" sx={{ lineHeight: 1.2, color: fg }}>
            {concept.title}
          </Typography>
          <Typography variant="body2" sx={{ color: sub, opacity: featured ? 0.85 : 1, mt: 0.5 }}>
            {concept.hook}
          </Typography>
        </Box>
      </ButtonBase>
    </motion.div>
  )
}
