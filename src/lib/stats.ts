export function mean(xs: number[]): number {
  return xs.reduce((s, x) => s + x, 0) / xs.length
}

export function quantile(xs: number[], p: number): number {
  const s = [...xs].sort((a, b) => a - b)
  const idx = (s.length - 1) * p
  const lo = Math.floor(idx)
  const hi = Math.ceil(idx)
  return s[lo] + (s[hi] - s[lo]) * (idx - lo)
}

export function median(xs: number[]): number {
  return quantile(xs, 0.5)
}

export function variance(xs: number[]): number {
  const m = mean(xs)
  return xs.reduce((s, x) => s + (x - m) * (x - m), 0) / (xs.length - 1)
}

export function sd(xs: number[]): number {
  return Math.sqrt(variance(xs))
}

/** Mode of a continuous sample ≈ midpoint of the fullest histogram bin. */
export function binnedMode(xs: number[], bins = 24): number {
  const lo = Math.min(...xs)
  const hi = Math.max(...xs)
  if (lo === hi) return lo
  const w = (hi - lo) / bins
  const counts = new Array(bins).fill(0)
  for (const x of xs) counts[Math.min(bins - 1, Math.floor((x - lo) / w))]++
  const best = counts.indexOf(Math.max(...counts))
  return lo + (best + 0.5) * w
}

export type Bin = { x0: number; x1: number; count: number }

export function histogram(xs: number[], bins: number, lo?: number, hi?: number): Bin[] {
  const min = lo ?? Math.min(...xs)
  const max = hi ?? Math.max(...xs)
  const w = (max - min) / bins || 1
  const out: Bin[] = Array.from({ length: bins }, (_, i) => ({
    x0: min + i * w,
    x1: min + (i + 1) * w,
    count: 0,
  }))
  for (const x of xs) {
    const i = Math.min(bins - 1, Math.max(0, Math.floor((x - min) / w)))
    out[i].count++
  }
  return out
}

export function pearsonR(xs: number[], ys: number[]): number {
  const mx = mean(xs)
  const my = mean(ys)
  let sxy = 0
  let sxx = 0
  let syy = 0
  for (let i = 0; i < xs.length; i++) {
    sxy += (xs[i] - mx) * (ys[i] - my)
    sxx += (xs[i] - mx) ** 2
    syy += (ys[i] - my) ** 2
  }
  return sxy / Math.sqrt(sxx * syy || 1)
}

export function olsFit(xs: number[], ys: number[]): { slope: number; intercept: number } {
  const mx = mean(xs)
  const my = mean(ys)
  let sxy = 0
  let sxx = 0
  for (let i = 0; i < xs.length; i++) {
    sxy += (xs[i] - mx) * (ys[i] - my)
    sxx += (xs[i] - mx) ** 2
  }
  const slope = sxy / (sxx || 1)
  return { slope, intercept: my - slope * mx }
}

export const fmt = (x: number, digits = 2): string =>
  Number.isFinite(x) ? x.toFixed(digits) : '—'

export const fmtPct = (x: number, digits = 1): string =>
  Number.isFinite(x) ? `${(100 * x).toFixed(digits)}%` : '—'
