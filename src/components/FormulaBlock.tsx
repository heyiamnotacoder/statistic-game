import { useMemo } from 'react'
import katex from 'katex'
import Box from '@mui/material/Box'

/**
 * Live formula: pass latex built from current state so the equation
 * literally recomputes as the user drags (the site's signature move).
 */
export default function FormulaBlock({
  latex,
  size = 1.15,
  dim = false,
}: {
  latex: string
  size?: number
  dim?: boolean
}) {
  const html = useMemo(
    () => katex.renderToString(latex, { displayMode: true, throwOnError: false }),
    [latex],
  )
  return (
    <Box
      sx={{
        fontSize: `${size}rem`,
        color: dim ? 'text.secondary' : 'text.primary',
        '& .katex-display': { margin: '0.35em 0' },
        overflowX: 'auto',
        overflowY: 'hidden',
      }}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  )
}
