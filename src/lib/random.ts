/** Deterministic PRNG so slider changes re-transform the SAME sample (no flicker). */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** n standard-normal draws (Box–Muller) from a seed. */
export function normals(seed: number, n: number): number[] {
  const rand = mulberry32(seed)
  const out: number[] = []
  while (out.length < n) {
    const u1 = Math.max(rand(), 1e-12)
    const u2 = rand()
    const r = Math.sqrt(-2 * Math.log(u1))
    out.push(r * Math.cos(2 * Math.PI * u2))
    if (out.length < n) out.push(r * Math.sin(2 * Math.PI * u2))
  }
  return out
}

/** n uniform(0,1) draws from a seed. */
export function uniforms(seed: number, n: number): number[] {
  const rand = mulberry32(seed)
  return Array.from({ length: n }, () => rand())
}

/** n exponential(rate) draws from a seed. */
export function exponentials(seed: number, n: number, rate: number): number[] {
  const rand = mulberry32(seed)
  return Array.from({ length: n }, () => -Math.log(Math.max(rand(), 1e-12)) / rate)
}
