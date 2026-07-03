/** Error function (Abramowitz & Stegun 7.1.26, |ε| < 1.5e-7). */
export function erf(x: number): number {
  const sign = x < 0 ? -1 : 1
  const ax = Math.abs(x)
  const t = 1 / (1 + 0.3275911 * ax)
  const y =
    1 -
    (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) *
      t *
      Math.exp(-ax * ax)
  return sign * y
}

export function normalPdf(x: number, mu = 0, sigma = 1): number {
  const z = (x - mu) / sigma
  return Math.exp(-0.5 * z * z) / (sigma * Math.sqrt(2 * Math.PI))
}

export function normalCdf(x: number, mu = 0, sigma = 1): number {
  return 0.5 * (1 + erf((x - mu) / (sigma * Math.SQRT2)))
}

/** Inverse standard-normal CDF (Acklam's approximation, |ε| < 1.15e-9). */
export function normalQuantile(p: number): number {
  if (p <= 0) return -Infinity
  if (p >= 1) return Infinity
  const a = [-3.969683028665376e1, 2.209460984245205e2, -2.759285104469687e2, 1.38357751867269e2, -3.066479806614716e1, 2.506628277459239]
  const b = [-5.447609879822406e1, 1.615858368580409e2, -1.556989798598866e2, 6.680131188771972e1, -1.328068155288572e1]
  const c = [-7.784894002430293e-3, -3.223964580411365e-1, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783]
  const d = [7.784695709041462e-3, 3.224671290700398e-1, 2.445134137142996, 3.754408661907416]
  const pl = 0.02425
  let q: number, r: number
  if (p < pl) {
    q = Math.sqrt(-2 * Math.log(p))
    return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1)
  }
  if (p <= 1 - pl) {
    q = p - 0.5
    r = q * q
    return ((((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q) / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1)
  }
  q = Math.sqrt(-2 * Math.log(1 - p))
  return -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1)
}

export function lnGamma(x: number): number {
  // Lanczos approximation
  const g = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5]
  let sum = 1.000000000190015
  const tmp = x + 5.5 - (x + 0.5) * Math.log(x + 5.5)
  for (let j = 0; j < 6; j++) sum += g[j] / (x + 1 + j)
  return -tmp + Math.log((2.5066282746310005 * sum) / x)
}

export function betaPdf(x: number, a: number, b: number): number {
  if (x <= 0 || x >= 1) return 0
  const lnB = lnGamma(a) + lnGamma(b) - lnGamma(a + b)
  return Math.exp((a - 1) * Math.log(x) + (b - 1) * Math.log(1 - x) - lnB)
}

export type GridDist = { xs: number[]; pdf: number[]; cdf: number[] }

/** Evaluate a pdf on a grid and integrate it numerically (for quantiles of odd shapes). */
export function gridDist(pdf: (x: number) => number, lo: number, hi: number, n = 512): GridDist {
  const xs: number[] = []
  const ps: number[] = []
  const dx = (hi - lo) / (n - 1)
  for (let i = 0; i < n; i++) {
    const x = lo + i * dx
    xs.push(x)
    ps.push(pdf(x))
  }
  const cdf: number[] = [0]
  for (let i = 1; i < n; i++) cdf.push(cdf[i - 1] + ((ps[i - 1] + ps[i]) / 2) * dx)
  const total = cdf[n - 1] || 1
  return { xs, pdf: ps, cdf: cdf.map((c) => c / total) }
}

export function gridQuantile(dist: GridDist, p: number): number {
  const { xs, cdf } = dist
  for (let i = 1; i < xs.length; i++) {
    if (cdf[i] >= p) {
      const t = (p - cdf[i - 1]) / (cdf[i] - cdf[i - 1] || 1)
      return xs[i - 1] + t * (xs[i] - xs[i - 1])
    }
  }
  return xs[xs.length - 1]
}
