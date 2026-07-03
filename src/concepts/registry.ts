import { lazy, type ComponentType, type LazyExoticComponent } from 'react'
import { containers, pkContainers } from '../theme'
import type { ShapeId } from '../components/M3Shape'
import type { DomainId } from '../domains'

export type TierId =
  | 'foundations'
  | 'inference'
  | 'relationships'
  | 'advanced'
  | 'pk-foundations'
  | 'pk-absorption'
  | 'pk-dosing'
  | 'pk-advanced'
  | 'pk-pd'

export type Tier = {
  id: TierId
  domain: DomainId
  name: string
  tagline: string
  /** M3 tonal container for this tier's colored blocks */
  container: { bg: string; on: string }
  /** accent for markers/labels on dark surfaces */
  accent: string
  /** decorative M3-expressive shape for badges/ornaments */
  shape: ShapeId
}

/** Each tier owns one tonal container + one expressive shape. */
export const TIERS: Tier[] = [
  {
    id: 'foundations',
    domain: 'biostat',
    name: 'Foundations',
    tagline: 'What data is, and where its center lives',
    container: containers.primary,
    accent: '#D0BCFF',
    shape: 'cookie9',
  },
  {
    id: 'inference',
    domain: 'biostat',
    name: 'Sampling & Inference',
    tagline: 'How samples whisper about populations',
    container: containers.secondary,
    accent: '#CDC2DC',
    shape: 'sunny',
  },
  {
    id: 'relationships',
    domain: 'biostat',
    name: 'Relationships & Risk',
    tagline: 'When one thing moves, what moves with it',
    container: containers.tertiary,
    accent: '#F8B4D4',
    shape: 'flower',
  },
  {
    id: 'advanced',
    domain: 'biostat',
    name: 'Advanced',
    tagline: 'Beliefs that update, and time until events',
    container: containers.peach,
    accent: '#FFB4A1',
    shape: 'gem',
  },
  {
    id: 'pk-foundations',
    domain: 'pkpd',
    name: 'PK Foundations',
    tagline: 'The four numbers that describe a drug',
    container: pkContainers.foundations,
    accent: '#4EF07A',
    shape: 'cookie12',
  },
  {
    id: 'pk-absorption',
    domain: 'pkpd',
    name: 'Absorption',
    tagline: 'How the drug gets in, and how fast',
    container: pkContainers.absorption,
    accent: '#8CE6A0',
    shape: 'softBoom',
  },
  {
    id: 'pk-dosing',
    domain: 'pkpd',
    name: 'Dosing regimens',
    tagline: 'Repeat a dose, and levels find a plateau',
    container: pkContainers.dosing,
    accent: '#B6F09A',
    shape: 'scallop',
  },
  {
    id: 'pk-advanced',
    domain: 'pkpd',
    name: 'Advanced models',
    tagline: 'More compartments, patients, and organs',
    container: pkContainers.advanced,
    accent: '#7CE0B0',
    shape: 'puffy',
  },
  {
    id: 'pk-pd',
    domain: 'pkpd',
    name: 'Pharmacodynamics',
    tagline: 'From concentration to effect',
    container: pkContainers.pd,
    accent: '#5BE38C',
    shape: 'boom',
  },
]

export type GlyphId =
  | 'morph'
  | 'dots'
  | 'bands'
  | 'bell'
  | 'pile'
  | 'forest'
  | 'twin'
  | 'gauge'
  | 'scatter'
  | 'grid'
  | 'table'
  | 'wave'
  | 'steps'
  | 'decay'
  | 'bucket'
  | 'tap'
  | 'auc'
  | 'hump'
  | 'flip'
  | 'transit'
  | 'nested'
  | 'plateau'
  | 'sawtooth'
  | 'sawtoothoral'
  | 'biexp'
  | 'spaghetti'
  | 'organ'
  | 'sat'
  | 'sigmoid'
  | 'loop'

export type Concept = {
  id: string
  domain: DomainId
  title: string
  hook: string
  tier: TierId
  glyph: GlyphId
  /** featured cards get the full colored-container bento treatment */
  featured?: boolean
  Component: LazyExoticComponent<ComponentType>
}

export const CONCEPTS: Concept[] = [
  {
    id: 'data-types',
    domain: 'biostat',
    title: 'Data types',
    hook: 'The variable picks the chart',
    tier: 'foundations',
    glyph: 'morph',
    Component: lazy(() => import('./DataTypes')),
  },
  {
    id: 'central-tendency',
    domain: 'biostat',
    title: 'Mean · Median · Mode',
    hook: 'Three centers, one tug-of-war',
    tier: 'foundations',
    glyph: 'dots',
    featured: true,
    Component: lazy(() => import('./CentralTendency')),
  },
  {
    id: 'spread',
    domain: 'biostat',
    title: 'Spread',
    hook: 'How far the data wanders',
    tier: 'foundations',
    glyph: 'bands',
    Component: lazy(() => import('./Spread')),
  },
  {
    id: 'normal',
    domain: 'biostat',
    title: 'Normal distribution',
    hook: 'Area under the bell is probability',
    tier: 'foundations',
    glyph: 'bell',
    Component: lazy(() => import('./NormalDistribution')),
  },
  {
    id: 'clt',
    domain: 'biostat',
    title: 'Sampling & the CLT',
    hook: 'Averages always build a bell',
    tier: 'inference',
    glyph: 'pile',
    featured: true,
    Component: lazy(() => import('./SamplingCLT')),
  },
  {
    id: 'confidence',
    domain: 'biostat',
    title: 'Confidence intervals',
    hook: '95% of these nets catch the truth',
    tier: 'inference',
    glyph: 'forest',
    Component: lazy(() => import('./ConfidenceIntervals')),
  },
  {
    id: 'p-values',
    domain: 'biostat',
    title: 'p-values',
    hook: 'How surprising is your result?',
    tier: 'inference',
    glyph: 'twin',
    Component: lazy(() => import('./HypothesisTesting')),
  },
  {
    id: 'power',
    domain: 'biostat',
    title: 'Power & sample size',
    hook: 'Can your study even see the effect?',
    tier: 'inference',
    glyph: 'gauge',
    Component: lazy(() => import('./Power')),
  },
  {
    id: 'correlation',
    domain: 'biostat',
    title: 'Correlation & regression',
    hook: 'A line through the cloud',
    tier: 'relationships',
    glyph: 'scatter',
    Component: lazy(() => import('./Correlation')),
  },
  {
    id: 'diagnostic',
    domain: 'biostat',
    title: 'Diagnostic tests',
    hook: 'Prevalence bends every test result',
    tier: 'relationships',
    glyph: 'grid',
    featured: true,
    Component: lazy(() => import('./DiagnosticTests')),
  },
  {
    id: 'risk',
    domain: 'biostat',
    title: 'Risk ratios & NNT',
    hook: 'What the drug actually buys you',
    tier: 'relationships',
    glyph: 'table',
    Component: lazy(() => import('./RiskRatios')),
  },
  {
    id: 'bayes',
    domain: 'biostat',
    title: 'Bayesian updating',
    hook: 'Evidence reshapes belief, live',
    tier: 'advanced',
    glyph: 'wave',
    Component: lazy(() => import('./Bayesian')),
  },
  {
    id: 'survival',
    domain: 'biostat',
    title: 'Survival & hazard ratios',
    hook: 'Two curves racing against time',
    tier: 'advanced',
    glyph: 'steps',
    featured: true,
    Component: lazy(() => import('./Survival')),
  },

  // ─── PK / PD ───────────────────────────────────────────────
  {
    id: 'half-life',
    domain: 'pkpd',
    title: 'Half-life & elimination',
    hook: 'How fast the drug leaves',
    tier: 'pk-foundations',
    glyph: 'decay',
    Component: lazy(() => import('./pk/HalfLife')),
  },
  {
    id: 'vd',
    domain: 'pkpd',
    title: 'Volume of distribution',
    hook: 'How big is the bucket?',
    tier: 'pk-foundations',
    glyph: 'bucket',
    featured: true,
    Component: lazy(() => import('./pk/VolumeOfDistribution')),
  },
  {
    id: 'clearance',
    domain: 'pkpd',
    title: 'Clearance',
    hook: 'The tap draining the bucket',
    tier: 'pk-foundations',
    glyph: 'tap',
    Component: lazy(() => import('./pk/Clearance')),
  },
  {
    id: 'bioavailability',
    domain: 'pkpd',
    title: 'Bioavailability',
    hook: 'How much of the dose gets in',
    tier: 'pk-foundations',
    glyph: 'auc',
    Component: lazy(() => import('./pk/Bioavailability')),
  },
  {
    id: 'oral-absorption',
    domain: 'pkpd',
    title: 'Oral absorption',
    hook: 'The rise-and-fall of a pill',
    tier: 'pk-absorption',
    glyph: 'hump',
    featured: true,
    Component: lazy(() => import('./pk/OralAbsorption')),
  },
  {
    id: 'flip-flop',
    domain: 'pkpd',
    title: 'Flip-flop & lag',
    hook: 'When absorption sets the pace',
    tier: 'pk-absorption',
    glyph: 'flip',
    Component: lazy(() => import('./pk/FlipFlop')),
  },
  {
    id: 'transit',
    domain: 'pkpd',
    title: 'Transit compartments',
    hook: 'Add chambers, add delay',
    tier: 'pk-absorption',
    glyph: 'transit',
    Component: lazy(() => import('./pk/TransitAbsorption')),
  },
  {
    id: 'abs-dist',
    domain: 'pkpd',
    title: 'Absorption + distribution',
    hook: 'Two phases overlapping',
    tier: 'pk-absorption',
    glyph: 'nested',
    Component: lazy(() => import('./pk/AbsorptionDistribution')),
  },
  {
    id: 'infusion',
    domain: 'pkpd',
    title: 'Continuous infusion',
    hook: 'Climbing to a plateau',
    tier: 'pk-dosing',
    glyph: 'plateau',
    featured: true,
    Component: lazy(() => import('./pk/Infusion')),
  },
  {
    id: 'multi-iv',
    domain: 'pkpd',
    title: 'Multiple IV dosing',
    hook: 'Doses stack into a steady state',
    tier: 'pk-dosing',
    glyph: 'sawtooth',
    Component: lazy(() => import('./pk/MultiDoseIV')),
  },
  {
    id: 'multi-oral',
    domain: 'pkpd',
    title: 'Multiple oral dosing',
    hook: 'Peaks and troughs settle',
    tier: 'pk-dosing',
    glyph: 'sawtoothoral',
    Component: lazy(() => import('./pk/MultiDoseOral')),
  },
  {
    id: 'two-compartment',
    domain: 'pkpd',
    title: 'Two-compartment PK',
    hook: 'Distribution then elimination',
    tier: 'pk-advanced',
    glyph: 'biexp',
    featured: true,
    Component: lazy(() => import('./pk/TwoCompartment')),
  },
  {
    id: 'pop-pk',
    domain: 'pkpd',
    title: 'Population PK',
    hook: 'Every patient a different curve',
    tier: 'pk-advanced',
    glyph: 'spaghetti',
    Component: lazy(() => import('./pk/PopPK')),
  },
  {
    id: 'michaelis-menten',
    domain: 'pkpd',
    title: 'Nonlinear elimination',
    hook: 'When the tap saturates',
    tier: 'pk-advanced',
    glyph: 'sat',
    Component: lazy(() => import('./pk/MichaelisMenten')),
  },
  {
    id: 'pbpk',
    domain: 'pkpd',
    title: 'PBPK',
    hook: 'Organs plumbed by blood flow',
    tier: 'pk-advanced',
    glyph: 'organ',
    Component: lazy(() => import('./pk/PBPK')),
  },
  {
    id: 'emax',
    domain: 'pkpd',
    title: 'Emax & sigmoid',
    hook: 'Concentration becomes effect',
    tier: 'pk-pd',
    glyph: 'sigmoid',
    featured: true,
    Component: lazy(() => import('./pk/Emax')),
  },
  {
    id: 'hysteresis',
    domain: 'pkpd',
    title: 'Effect compartment',
    hook: 'Why effect lags the level',
    tier: 'pk-pd',
    glyph: 'loop',
    Component: lazy(() => import('./pk/EffectCompartment')),
  },
]

export const tierOf = (c: Concept): Tier => TIERS.find((t) => t.id === c.tier)!
export const conceptById = (id: string): Concept | undefined => CONCEPTS.find((c) => c.id === id)
export const conceptIndex = (id: string): number => CONCEPTS.findIndex((c) => c.id === id)

/** Concepts / tiers scoped to one domain, for the landing grids. */
export const conceptsForDomain = (d: DomainId): Concept[] => CONCEPTS.filter((c) => c.domain === d)
export const tiersForDomain = (d: DomainId): Tier[] => TIERS.filter((t) => t.domain === d)
/** Prev/next stay within a domain so nav doesn't jump tracks. */
export const domainSiblings = (c: Concept): { prev?: Concept; next?: Concept } => {
  const list = conceptsForDomain(c.domain)
  const i = list.findIndex((x) => x.id === c.id)
  return { prev: list[i - 1], next: list[i + 1] }
}
