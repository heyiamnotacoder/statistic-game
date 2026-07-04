import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom'
import { ThemeProvider } from '@mui/material/styles'
import Landing from './pages/Landing'
import ConceptPage from './pages/ConceptPage'
import theme, { pkTheme } from './theme'
import { conceptById } from './concepts/registry'
import type { DomainId } from './domains'

/** Resolve which domain a route belongs to, so we can theme the whole tree. */
function domainForPath(pathname: string): DomainId {
  if (pathname.startsWith('/pk')) return 'pkpd'
  const m = pathname.match(/^\/c\/([^/]+)/)
  if (m) return conceptById(m[1])?.domain ?? 'biostat'
  return 'biostat'
}

/** Applies the matching domain theme (green on PK, lavender on biostat). */
function ThemedShell({ children }: { children: React.ReactNode }) {
  const { pathname } = useLocation()
  const t = domainForPath(pathname) === 'pkpd' ? pkTheme : theme
  return <ThemeProvider theme={t}>{children}</ThemeProvider>
}

export default function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <ThemedShell>
        <Routes>
          <Route path="/" element={<Landing domain="biostat" />} />
          <Route path="/pk" element={<Landing domain="pkpd" />} />
          <Route path="/c/:id" element={<ConceptPage />} />
          <Route path="*" element={<Landing domain="biostat" />} />
        </Routes>
      </ThemedShell>
    </BrowserRouter>
  )
}
