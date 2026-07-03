import { useState } from 'react'
import Box from '@mui/material/Box'
import Container from '@mui/material/Container'
import Typography from '@mui/material/Typography'
import Stack from '@mui/material/Stack'
import Button from '@mui/material/Button'
import Slider from '@mui/material/Slider'
import { motion } from 'framer-motion'
import { conceptsForDomain, tiersForDomain } from '../concepts/registry'
import { domainById, type DomainId } from '../domains'
import ConceptCard from '../components/ConceptCard'
import DomainHeader from '../components/DomainHeader'
import Grain from '../components/Grain'
import M3Shape from '../components/M3Shape'
import { surfaces, containers, pkContainers } from '../theme'

/** Biostat hero: a live bell curve that responds to the spread slider. */
function BellDemo() {
  const [sigma, setSigma] = useState(1)
  const W = 100
  const H = 46
  const pts: string[] = []
  for (let i = 0; i <= 80; i++) {
    const x = -3 + (6 * i) / 80
    const y = Math.exp(-(x * x) / (2 * sigma * sigma))
    pts.push(`${i ? 'L' : 'M'} ${(i / 80) * W} ${H - 4 - y * (H - 12)}`)
  }
  const on = containers.primary.on
  return (
    <HeroCard color={containers.primary.bg} on={on}>
      <Typography variant="body2" sx={{ color: on, fontFamily: '"DM Mono", monospace' }}>
        σ {sigma.toFixed(1)}
      </Typography>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', display: 'block' }} aria-label="Bell curve that responds to the spread slider">
        <path d={pts.join(' ') + ` L ${W} ${H} L 0 ${H} Z`} fill={on} opacity={0.18} />
        <path d={pts.join(' ')} fill="none" stroke={on} strokeWidth={1.6} strokeLinecap="round" />
      </svg>
      <HeroSlider value={sigma} min={0.5} max={2.5} step={0.05} onChange={setSigma} on={on} bg={containers.primary.bg} />
    </HeroCard>
  )
}

/** PK hero: a one-compartment IV curve that responds to a clearance slider. */
function DecayDemo() {
  const [cl, setCl] = useState(4)
  const W = 100
  const H = 46
  const V = 30
  const k = cl / V
  const pts: string[] = []
  for (let i = 0; i <= 80; i++) {
    const t = (24 * i) / 80
    const c = Math.exp(-k * t) // C0 normalized to 1
    pts.push(`${i ? 'L' : 'M'} ${(i / 80) * W} ${H - 4 - c * (H - 12)}`)
  }
  const on = pkContainers.foundations.on
  const bg = pkContainers.foundations.bg
  return (
    <HeroCard color={bg} on={on}>
      <Typography variant="body2" sx={{ color: on, fontFamily: '"DM Mono", monospace' }}>
        CL {cl.toFixed(1)} L/h · t½ {(Math.LN2 / k).toFixed(1)} h
      </Typography>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', display: 'block' }} aria-label="Concentration-time curve that responds to the clearance slider">
        <path d={pts.join(' ') + ` L ${W} ${H} L 0 ${H} Z`} fill={on} opacity={0.18} />
        <path d={pts.join(' ')} fill="none" stroke={on} strokeWidth={1.6} strokeLinecap="round" />
      </svg>
      <HeroSlider value={cl} min={1} max={12} step={0.5} onChange={setCl} on={on} bg={bg} />
    </HeroCard>
  )
}

function HeroCard({ color, on, children }: { color: string; on: string; children: React.ReactNode }) {
  return (
    <Box
      sx={{
        position: 'relative',
        bgcolor: color,
        borderRadius: '28px',
        p: { xs: 3, md: 4 },
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'flex-end',
        overflow: 'hidden',
        minHeight: { xs: 260, md: 'auto' },
      }}
    >
      <Grain opacity={0.1} />
      <Box sx={{ position: 'absolute', top: 24, right: 24, opacity: 0.55 }}>
        <M3Shape shape="sunny" size={72} color={on} />
      </Box>
      <Box sx={{ position: 'absolute', top: 52, right: 96, opacity: 0.3 }}>
        <M3Shape shape="cookie9" size={40} color={on} />
      </Box>
      <Box sx={{ position: 'relative', zIndex: 2 }}>
        <Typography sx={{ color: on, fontWeight: 600, mb: 1 }}>Try it — this is the whole idea</Typography>
        {children}
      </Box>
    </Box>
  )
}

function HeroSlider({
  value,
  min,
  max,
  step,
  onChange,
  on,
  bg,
}: {
  value: number
  min: number
  max: number
  step: number
  onChange: (v: number) => void
  on: string
  bg: string
}) {
  return (
    <Slider
      aria-label="hero control"
      value={value}
      min={min}
      max={max}
      step={step}
      onChange={(_, v) => onChange(v as number)}
      sx={{
        mt: 1.5,
        '& .MuiSlider-track': { backgroundColor: on },
        '& .MuiSlider-rail': { backgroundColor: 'rgba(0,0,0,0.28)', '&::after': { backgroundColor: on } },
        '& .MuiSlider-thumb': { backgroundColor: on, borderColor: bg },
      }}
    />
  )
}

export default function Landing({ domain }: { domain: DomainId }) {
  const d = domainById(domain)
  const tiers = tiersForDomain(domain)
  const concepts = conceptsForDomain(domain)
  return (
    <Box sx={{ minHeight: '100dvh', bgcolor: 'background.default', pb: 12 }}>
      <Box aria-hidden sx={{ position: 'fixed', inset: 0, zIndex: 0, pointerEvents: 'none' }}>
        <Grain opacity={0.05} />
      </Box>

      <DomainHeader active={domain} />

      <Container maxWidth="lg" sx={{ position: 'relative', pt: { xs: 1, md: 2 } }}>
        {/* hero bento */}
        <motion.div
          key={domain}
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
        >
          <Box
            sx={{
              display: 'grid',
              gap: 2,
              gridTemplateColumns: { xs: '1fr', md: '1.35fr 1fr' },
              alignItems: 'stretch',
            }}
          >
            <Box
              sx={{
                position: 'relative',
                bgcolor: surfaces.panel,
                borderRadius: '28px',
                p: { xs: 3.5, md: 6 },
                overflow: 'hidden',
              }}
            >
              <Grain opacity={0.05} />
              <Typography variant="h1" sx={{ fontSize: { xs: '2.7rem', sm: '3.8rem', md: '4.6rem' }, lineHeight: 1.04 }}>
                {d.headlineTop}
                <br />
                <Box component="span" sx={{ color: 'primary.main' }}>
                  {d.headlineAccent}
                </Box>
              </Typography>
              <Typography variant="h6" sx={{ color: 'text.secondary', mt: 2.5, maxWidth: 520, fontWeight: 400 }}>
                {d.tagline}
              </Typography>
              <Button
                variant="contained"
                size="large"
                sx={{ mt: 4, px: 4, py: 1.75, fontSize: '1.05rem' }}
                onClick={() => document.getElementById('concepts')?.scrollIntoView({ behavior: 'smooth' })}
              >
                Explore the concepts
              </Button>
            </Box>
            {domain === 'biostat' ? <BellDemo /> : <DecayDemo />}
          </Box>
        </motion.div>

        {/* concept grid, grouped by tier */}
        <Stack id="concepts" spacing={10} sx={{ mt: 12 }}>
          {tiers.map((tier, ti) => {
            const items = concepts.filter((c) => c.tier === tier.id)
            return (
              <Box key={tier.id}>
                <Stack direction="row" spacing={2} alignItems="center" sx={{ mb: 1 }}>
                  <M3Shape shape={tier.shape} size={34} color={tier.accent} opacity={0.9} />
                  <Typography variant="h2" sx={{ fontSize: { xs: '2rem', md: '3rem' }, lineHeight: 1.1 }}>
                    {tier.name}
                  </Typography>
                </Stack>
                <Typography variant="body1" sx={{ color: 'text.secondary', mb: 3.5 }}>
                  {tier.tagline}
                </Typography>
                <Box
                  sx={{
                    display: 'grid',
                    gap: 2,
                    gridTemplateColumns: {
                      xs: '1fr',
                      sm: 'repeat(2, 1fr)',
                      md: `repeat(${Math.min(items.length, 4)}, 1fr)`,
                    },
                  }}
                >
                  {items.map((c, i) => (
                    <motion.div
                      key={c.id}
                      initial={{ opacity: 0, y: 16 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, margin: '-40px' }}
                      transition={{ duration: 0.4, delay: i * 0.05 + ti * 0.02 }}
                      style={{ display: 'grid' }}
                    >
                      <ConceptCard concept={c} tier={tier} />
                    </motion.div>
                  ))}
                </Box>
              </Box>
            )
          })}
        </Stack>

        <Typography variant="body2" sx={{ color: 'text.secondary', mt: 10, textAlign: 'center' }}>
          Built for people who learn with their hands.
        </Typography>
      </Container>
    </Box>
  )
}
