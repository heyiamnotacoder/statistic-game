import { Link as RouterLink } from 'react-router-dom'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import { DOMAINS, type DomainId } from '../domains'
import { surfaces } from '../theme'

/** Sticky top bar with the two M3 pill buttons that switch tracks. */
export default function DomainHeader({ active }: { active: DomainId }) {
  return (
    <Box
      component="header"
      sx={{
        position: 'sticky',
        top: 0,
        zIndex: 20,
        display: 'flex',
        justifyContent: 'center',
        py: 1.5,
        px: 2,
        backdropFilter: 'blur(12px)',
        backgroundColor: 'rgba(10, 10, 12, 0.72)',
      }}
    >
      <Box
        sx={{
          display: 'inline-flex',
          gap: 0.75,
          p: 0.75,
          borderRadius: 999,
          bgcolor: surfaces.panel,
        }}
      >
        {DOMAINS.map((d) => {
          const isActive = d.id === active
          return (
            <Button
              key={d.id}
              component={RouterLink}
              to={d.path}
              disableElevation
              variant={isActive ? 'contained' : 'text'}
              sx={{
                px: 3,
                py: 1,
                color: isActive ? undefined : 'text.secondary',
                bgcolor: isActive ? undefined : 'transparent',
                '&:hover': { bgcolor: isActive ? undefined : 'rgba(255,255,255,0.08)' },
              }}
            >
              {d.label}
            </Button>
          )
        })}
      </Box>
    </Box>
  )
}
