import { Suspense, useEffect } from 'react'
import { useParams, Navigate } from 'react-router-dom'
import Box from '@mui/material/Box'
import CircularProgress from '@mui/material/CircularProgress'
import { conceptById } from '../concepts/registry'

export default function ConceptPage() {
  const { id } = useParams()
  const concept = id ? conceptById(id) : undefined

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [id])

  if (!concept) return <Navigate to="/" replace />
  const C = concept.Component
  return (
    <Suspense
      fallback={
        <Box sx={{ height: '100dvh', display: 'grid', placeItems: 'center' }}>
          <CircularProgress />
        </Box>
      }
    >
      <C key={concept.id} />
    </Suspense>
  )
}
