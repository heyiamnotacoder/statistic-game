export type DomainId = 'biostat' | 'pkpd'

export type Domain = {
  id: DomainId
  label: string
  /** route to this domain's landing page */
  path: string
  headlineTop: string
  headlineAccent: string
  tagline: string
  /** bright chrome accent (chips, markers) */
  accent: string
  /** deeper curve/series color, validated on the dark chart surface */
  series: string
}

export const DOMAINS: Domain[] = [
  {
    id: 'biostat',
    label: 'Biostatistics',
    path: '/',
    headlineTop: 'Feel the statistics,',
    headlineAccent: "don't memorize them.",
    tagline:
      'Every biostatistics concept as a machine you can operate — drag a slider, turn a dial, watch the result move.',
    accent: '#D0BCFF',
    series: '#9C7DF0',
  },
  {
    id: 'pkpd',
    label: 'PK · PD',
    path: '/pk',
    headlineTop: 'Watch the drug',
    headlineAccent: 'move through the body.',
    tagline:
      'Pharmacokinetics you can steer — change a dose, a rate, a compartment, and see the concentration curve answer in real time.',
    accent: '#4EF07A',
    series: '#2FB865',
  },
]

export const domainById = (id: DomainId): Domain => DOMAINS.find((d) => d.id === id)!
