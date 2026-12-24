# BioStat Playground

An interactive teaching site for **biostatistics** and **pharmacokinetics/pharmacodynamics (PK·PD)**. Every concept is rendered as an "instrument": a live formula and a set of sliders/knobs on the left, and a hand-built visualization on the right that answers in real time as you steer the controls. The goal is to *feel* the math, not memorize it.

## Stack & commands

- **Vite 6 + React 18 + TypeScript** (strict, `noUnusedLocals`/`noUnusedParameters` on).
- **MUI v6** (`@mui/material`, Emotion) for components/theming.
- **KaTeX** for formulas, **d3-scale / d3-array / d3-shape** for viz math, **framer-motion** for motion, **react-router-dom v6** for routing.

```bash
npm install
npm run dev       # Vite dev server (usually http://localhost:5174)
npm run build     # tsc -b && vite build
npm run preview   # preview the production build
```

There is no test runner or linter configured; `tsc` (via `npm run build` or `npx tsc -p tsconfig.app.json --noEmit`) is the type gate. Keep it green.

## Two domains

The app is split into two domains (`src/domains.ts`), switched by pills in `DomainHeader` and themed per-domain:

- **`biostat`** — 13 concepts. Landing at `/`. Lavender identity (`#D0BCFF`, series `#9C7DF0`).
- **`pkpd`** — PK·PD concepts. Landing at `/pk`. Neon-green identity (`#4EF07A`, series `#2FB865`).

Both domains render individual concepts at `/c/:id`. `App.tsx` wraps everything in `ThemedShell`, which reads the current path, resolves the domain, and applies the matching MUI theme (`theme` vs `pkTheme` from `theme.ts`) — so every `primary` surface recolors automatically with no per-file edits.

## Architecture

```
src/
  App.tsx              # router + per-domain ThemedShell
  main.tsx             # entry
  theme.ts             # makeTheme(), theme + pkTheme, design tokens (surfaces, chart, containers)
  domains.ts           # the two domains + their accent/series colors
  pages/
    Landing.tsx        # domain landing (tier grid of ConceptCards)
    ConceptPage.tsx    # resolves /c/:id -> the concept component
  concepts/
    registry.ts        # TIERS + CONCEPTS; the single source of truth (domain-aware)
    *.tsx              # biostat concepts
    pk/*.tsx           # PK·PD concepts
  components/
    ConceptLayout.tsx  # the split-panel shell every concept renders into
    controls/          # M3Slider, LabSlider, Knob, Segmented (Pixel/Android-16 style)
    viz/               # Chart (responsive SVG wrapper), ConcCurve, PBPKDiagram, BucketDiagram
    Grain, M3Shape, FormulaBlock, StatReadout, ConceptCard, DomainHeader, Glyph
  lib/
    stats.ts, distributions.ts, random.ts   # biostat math
    pk.ts              # PK models (closed forms + rk4Scalar/rk4Vector integrators)
    km.ts              # Kaplan–Meier / survival
  assets/              # image assets (e.g. pbpk-organs.webp)
```

### The registry is the source of truth
`src/concepts/registry.ts` holds `TIERS` and `CONCEPTS`. Every `Concept` and `Tier` carries a `domain` field. Use the domain-aware helpers (`conceptsForDomain`, `tiersForDomain`, `domainSiblings`, `conceptById`, `tierOf`) rather than filtering the arrays yourself. Each tier owns one M3 tonal container color and one decorative M3 shape (`M3Shape.tsx`).

### Adding a concept
1. Create one component file (`src/concepts/Foo.tsx`, or `src/concepts/pk/Foo.tsx` for PK).
2. Render it through `ConceptLayout` (pass `formula`, `readouts`, `controls`, `insight`, `viz`, `onReset`).
3. Add one entry to `CONCEPTS` in `registry.ts` (id, title, hook, tier, domain, lazy component). `featured: true` gives the landing card the colored-container treatment.

### ConceptLayout contract
`ConceptLayout` is the split-panel bento: a left instrument card (title, KaTeX formula, stat readouts, controls, an insight callout, prev/next nav) and a right visualization card that fills the viewport. On desktop the layout is a fixed-height (`100dvh`) two-column grid; on mobile it stacks. All viz renders through `viz/Chart.tsx`, which measures its parent with a `ResizeObserver` and hands `(width, height)` to a render-prop so visuals stay responsive.

## Design system

Locked direction: copy m3.material.io's **dark** identity.
- Near-black page `#0A0A0C`; flat surface-container "bento" cards (`surfaces.panel` `#1D1C21`, radius `28px`) with gutters. **No gradients.**
- Giant Figtree display type; M3 tonal `containers` (in `theme.ts`) for colored blocks.
- **Film grain** (`Grain.tsx`, an feTurbulence data-URL tile) layered on backgrounds/containers.
- **M3-expressive decorative shapes** (`M3Shape.tsx`: sunny, cookie, flower, clover, burst, scallop, gem…), mapped per tier in `registry.ts`.
- **Pixel / Android-16 controls**: `M3Slider` (thick active track, high-contrast inactive track `#49454F`, stop-dot at the inactive end, inverse-surface value pill that pops above the handle on drag). `LabSlider` wraps it and adds a label + value column; `emphasis` (`primary`/`secondary`/`tertiary`) sets track thickness so each concept has **one** thick signature slider. `Segmented` = connected pill group; `Knob` = rotary dial.

Chart series colors are CVD-validated for the dark surface (`chart` in `theme.ts`): biostat uses violet `#9C7DF0` + coral/teal/gold; PK uses deep lime `#2FB865` / bright `#4EF07A`.

## Conventions & gotchas

- **Chart axes come from slider *range constants*, never the current slider value.** Deriving `tMax`/`cMax` from the live value makes the axis auto-scale and the curve shape looks frozen. Height params (dose, R0, Emax) pin the y-max; rate/time params (t½, CL, ka) pin the x-max. Therapeutic-window bands are fixed constants too.
- MUI `sx` `borderRadius` multiplies `theme.shape.borderRadius` (20px) — use explicit strings like `'28px'`.
- `%` inside KaTeX must be escaped as `\\%`.
- `framer-motion` `motion.rect` drops the `clipPath` attr — wrap it in a `<g clipPath=…>` instead.
- On a semicircle SVG gauge keep the arc's large-arc flag `0` or the browser inflates the radius.
- Image imports (`.webp` etc.) require `src/vite-env.d.ts` (`/// <reference types="vite/client" />`) for TS to resolve them.

## PK models (`src/lib/pk.ts`)

Closed-form solutions plus `rk4Scalar` / `rk4Vector` numerical integrators. The **PBPK** model (`pbpkModel`, `PBPK_ORGANS`, `PBPK_VB`, `terminalHalfLife`) is perfusion-limited over 6 organs (liver/kidney/gut/muscle/bone/fat) + blood, well-stirred, with gut→portal→liver first-pass and IV-bolus or oral (transit-compartment) input.
- **Stiffness:** kidney volume ≈ 0.3 L is very fast; RK4 needs a fine internal grid (`fine≈6000` over 24 h) or it blows up (NaN) at low Kp. Integrate fine, then downsample.
- **Physics story taught on the page:** blood flow sets equilibration *speed* + clearance (small high-flow organs carve the fast early drop); tissue *volume × Kp* sets the *amount* (big tissues drive Vd,ss and the terminal tail; fat is the reservoir). The PBPK concept page shows the interactive concentration–time curve as the hero, with a static whole-body reference figure (`assets/pbpk-organs.webp`) below it. `PBPKDiagram.tsx` (an SVG blood-spine schematic) still exists but is currently unused on the page.

## Browser verification

To confirm a visual change in the running app, use the browser tools available in the session (navigate to `http://localhost:5174/c/<id>`, screenshot, iterate). MUI's Slider ignores synthetic `dispatchEvent` pointer events — to test a drag, use real CDP `Input.dispatchMouseEvent` press+move and call `cdp("Page.bringToFront")` first (a backgrounded tab makes `Page.captureScreenshot` hang).
