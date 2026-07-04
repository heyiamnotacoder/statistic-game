import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// `base` is the URL path the site is served from. GitHub Pages serves project
// sites from /<repo>/, so the deploy workflow injects VITE_BASE=/<repo>/.
// Locally (and on root-domain hosts) it defaults to '/'.
export default defineConfig({
  base: process.env.VITE_BASE ?? '/',
  plugins: [react()],
})
