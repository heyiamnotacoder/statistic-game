import { mulberry32 } from './random'

export type Subject = { time: number; event: boolean }
export type KMPoint = { t: number; s: number }

/**
 * Simulate one arm: exponential event times (rate = ln2 / median) with
 * uniform censoring. Same seed ⇒ same underlying draws, so turning the
 * HR knob morphs the curve instead of rerolling it.
 */
export function simulateArm(
  seed: number,
  n: number,
  medianSurvival: number,
  censorRate: number,
  horizon: number,
): Subject[] {
  const rand = mulberry32(seed)
  const rate = Math.LN2 / medianSurvival
  const out: Subject[] = []
  for (let i = 0; i < n; i++) {
    const eventTime = -Math.log(Math.max(rand(), 1e-12)) / rate
    const u = rand()
    // censorRate of subjects get a uniform censoring time before the horizon
    const censorTime = u < censorRate ? rand() * horizon : Infinity
    const time = Math.min(eventTime, censorTime, horizon)
    out.push({ time, event: eventTime <= censorTime && eventTime <= horizon })
  }
  return out.sort((a, b) => a.time - b.time)
}

/** Kaplan–Meier estimator → step-curve points starting at (0, 1). */
export function kaplanMeier(subjects: Subject[]): KMPoint[] {
  const pts: KMPoint[] = [{ t: 0, s: 1 }]
  let s = 1
  let atRisk = subjects.length
  let i = 0
  while (i < subjects.length) {
    const t = subjects[i].time
    let events = 0
    let leaving = 0
    while (i < subjects.length && subjects[i].time === t) {
      if (subjects[i].event) events++
      leaving++
      i++
    }
    if (events > 0) {
      s *= 1 - events / atRisk
      pts.push({ t, s })
    }
    atRisk -= leaving
  }
  return pts
}

export function atRiskAt(subjects: Subject[], t: number): number {
  return subjects.filter((s) => s.time >= t).length
}

/** First time the KM curve drops to ≤ 0.5 (median survival), if reached. */
export function kmMedian(pts: KMPoint[]): number | null {
  for (const p of pts) if (p.s <= 0.5) return p.t
  return null
}
