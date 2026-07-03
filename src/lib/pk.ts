// Pharmacokinetic models. Concentrations in mg/L, amounts in mg, volumes in L,
// rates in 1/h, clearances in L/h, times in h — unless a concept says otherwise.

export const halfLife = (k: number): number => Math.LN2 / k
export const kFromHalfLife = (t: number): number => Math.LN2 / t
export const clFromkV = (k: number, V: number): number => k * V
export const kFromCLV = (CL: number, V: number): number => CL / V

/** One-compartment IV bolus: C(t) = (D/V)·e^(−kt). */
export const ivBolus = (D: number, V: number, k: number, t: number): number =>
  (D / V) * Math.exp(-k * t)

/** Total AUC of an IV bolus = D/CL. */
export const aucBolus = (D: number, CL: number): number => D / CL

/**
 * One-compartment first-order oral absorption (Bateman), with optional lag.
 * C(t) = (F·D·ka)/(V·(ka−k)) · (e^(−k·t') − e^(−ka·t')), t' = max(0, t−tlag).
 * Handles the ka≈k flip-flop-boundary limit.
 */
export function oralBateman(
  D: number,
  F: number,
  V: number,
  ka: number,
  k: number,
  t: number,
  tlag = 0,
): number {
  const tt = t - tlag
  if (tt <= 0) return 0
  if (Math.abs(ka - k) < 1e-6) {
    // limit ka→k : C = (F·D·k/V)·t·e^(−k·t)
    return ((F * D * k) / V) * tt * Math.exp(-k * tt)
  }
  return ((F * D * ka) / (V * (ka - k))) * (Math.exp(-k * tt) - Math.exp(-ka * tt))
}

/** Time of peak for the Bateman curve (from dC/dt = 0). */
export const tmaxBateman = (ka: number, k: number, tlag = 0): number =>
  Math.abs(ka - k) < 1e-6 ? tlag + 1 / k : tlag + Math.log(ka / k) / (ka - k)

/**
 * Savic transit-compartment absorption. n transit compartments with rate ktr,
 * mean transit time MTT = (n+1)/ktr. Uses the closed-form absorption-rate
 * a(t) and superposes first-order disposition (rate k) by convolution done
 * analytically for the ka→∞ (instant final transfer) case via the standard
 * transit model amount in the depot. We integrate the input numerically for
 * robustness across n.
 */
export function transitConc(
  D: number,
  F: number,
  V: number,
  ktr: number,
  n: number,
  k: number,
  t: number,
): number {
  if (t <= 0) return 0
  // input rate into central from the last transit compartment (Savic 2007):
  // in(t) = F·D · ktr · (ktr·t)^n / n! · e^(−ktr·t)
  // C(t) = 1/V · ∫₀ᵗ in(τ)·e^(−k(t−τ)) dτ  — integrate on a fine grid.
  const steps = 200
  const dt = t / steps
  const lnFactN = lnFactorial(n)
  const input = (tau: number) => {
    if (tau <= 0) return 0
    const lnTerm = Math.log(F * D * ktr) + n * Math.log(ktr * tau) - lnFactN - ktr * tau
    return Math.exp(lnTerm)
  }
  let acc = 0
  for (let i = 0; i < steps; i++) {
    const tau0 = i * dt
    const tau1 = (i + 1) * dt
    const f0 = input(tau0) * Math.exp(-k * (t - tau0))
    const f1 = input(tau1) * Math.exp(-k * (t - tau1))
    acc += ((f0 + f1) / 2) * dt
  }
  return acc / V
}

export const mttTransit = (n: number, ktr: number): number => (n + 1) / ktr

function lnFactorial(n: number): number {
  let s = 0
  for (let i = 2; i <= n; i++) s += Math.log(i)
  return s
}

/** Zero-order infusion at rate R0 for tInf hours, one-compartment. */
export function infusion(R0: number, CL: number, V: number, t: number, tInf: number): number {
  const k = CL / V
  if (t <= 0) return 0
  if (t <= tInf) return (R0 / CL) * (1 - Math.exp(-k * t))
  const cEnd = (R0 / CL) * (1 - Math.exp(-k * tInf))
  return cEnd * Math.exp(-k * (t - tInf))
}

export const cssInfusion = (R0: number, CL: number): number => R0 / CL

/**
 * Superpose a single-dose profile over nDoses given every tau hours.
 * `single` is any C(timeSinceThatDose) function; doses at 0, τ, 2τ, …
 */
export function multiDose(
  single: (dt: number) => number,
  tau: number,
  nDoses: number,
  t: number,
): number {
  let c = 0
  for (let i = 0; i < nDoses; i++) {
    const dt = t - i * tau
    if (dt >= 0) c += single(dt)
  }
  return c
}

/** IV accumulation ratio at steady state: 1/(1−e^(−kτ)). */
export const accumulationRatio = (k: number, tau: number): number => 1 / (1 - Math.exp(-k * tau))

/** Average steady-state concentration for repeated dosing. */
export const cssAvg = (F: number, D: number, CL: number, tau: number): number =>
  (F * D) / (CL * tau)

/**
 * Two-compartment IV bolus (central concentration), biexponential.
 * Returns { C, alpha, beta } — hybrid rate constants α (fast) > β (slow).
 */
export function twoCompBolus(
  D: number,
  V1: number,
  k10: number,
  k12: number,
  k21: number,
  t: number,
): { C: number; alpha: number; beta: number } {
  const sum = k10 + k12 + k21
  const root = Math.sqrt(Math.max(0, sum * sum - 4 * k21 * k10))
  const alpha = (sum + root) / 2
  const beta = (sum - root) / 2
  const A = ((alpha - k21) / (alpha - beta)) * (D / V1)
  const B = ((k21 - beta) / (alpha - beta)) * (D / V1)
  const C = t < 0 ? 0 : A * Math.exp(-alpha * t) + B * Math.exp(-beta * t)
  return { C, alpha, beta }
}

/** Michaelis–Menten (capacity-limited) elimination — needs numeric integration. */
export function michaelisMentenCurve(
  D: number,
  V: number,
  Vmax: number,
  Km: number,
  tGrid: number[],
): number[] {
  // dC/dt = −Vmax·C/(Km+C)   (Vmax as amount/time/V → concentration/time)
  const C0 = D / V
  const deriv = (_t: number, C: number) => -(Vmax * C) / (Km + Math.max(C, 0)) / V
  return rk4Scalar(deriv, C0, tGrid)
}

/** Generic scalar RK4 over a time grid. Returns C at each grid point. */
export function rk4Scalar(
  deriv: (t: number, y: number) => number,
  y0: number,
  tGrid: number[],
): number[] {
  const out = [y0]
  let y = y0
  for (let i = 1; i < tGrid.length; i++) {
    const t0 = tGrid[i - 1]
    const h = tGrid[i] - t0
    const k1 = deriv(t0, y)
    const k2 = deriv(t0 + h / 2, y + (h / 2) * k1)
    const k3 = deriv(t0 + h / 2, y + (h / 2) * k2)
    const k4 = deriv(t0 + h, y + h * k3)
    y = y + (h / 6) * (k1 + 2 * k2 + 2 * k3 + k4)
    out.push(y)
  }
  return out
}

/** Generic vector RK4 (for PBPK / effect-compartment systems). */
export function rk4Vector(
  deriv: (t: number, y: number[]) => number[],
  y0: number[],
  tGrid: number[],
): number[][] {
  const out: number[][] = [y0.slice()]
  let y = y0.slice()
  const add = (a: number[], b: number[], s: number) => a.map((v, i) => v + s * b[i])
  for (let i = 1; i < tGrid.length; i++) {
    const t0 = tGrid[i - 1]
    const h = tGrid[i] - t0
    const k1 = deriv(t0, y)
    const k2 = deriv(t0 + h / 2, add(y, k1, h / 2))
    const k3 = deriv(t0 + h / 2, add(y, k2, h / 2))
    const k4 = deriv(t0 + h, add(y, k3, h))
    y = y.map((v, j) => v + (h / 6) * (k1[j] + 2 * k2[j] + 2 * k3[j] + k4[j]))
    out.push(y.slice())
  }
  return out
}

/** Sigmoid Emax (Hill) concentration–effect. */
export const emax = (C: number, E0: number, Emax_: number, EC50: number, hill = 1): number => {
  const cH = Math.pow(Math.max(C, 0), hill)
  return E0 + (Emax_ * cH) / (Math.pow(EC50, hill) + cH)
}

/** Log-normal sample from a CV% using a standard-normal draw z. */
export const logNormalFromCV = (median: number, cvPct: number, z: number): number => {
  const sigma = Math.sqrt(Math.log(1 + (cvPct / 100) ** 2))
  return median * Math.exp(sigma * z)
}

export const linspace = (lo: number, hi: number, n: number): number[] =>
  Array.from({ length: n }, (_, i) => lo + ((hi - lo) * i) / (n - 1))

// ─── Physiologically-based PK (perfusion-limited, 6 organs + blood) ──────────

export type PbpkOrgan = 'liver' | 'kidney' | 'gut' | 'muscle' | 'bone' | 'fat'

/** Blood flow Q (L/h) and tissue volume V (L) for each organ — standard 70-kg human. */
export const PBPK_ORGANS: Record<PbpkOrgan, { Q: number; V: number }> = {
  liver: { Q: 90, V: 1.8 }, // Q = hepatic-arterial (30) + portal (gut, 60)
  kidney: { Q: 72, V: 0.3 },
  gut: { Q: 60, V: 1.2 },
  muscle: { Q: 45, V: 29 },
  bone: { Q: 12, V: 10 },
  fat: { Q: 15, V: 19 },
}
export const PBPK_VB = 5.5 // blood volume (L)

export type PbpkParams = {
  mode: 'iv' | 'oral'
  dose: number // mg
  CLren: number // renal clearance (L/h)
  CLhep: number // hepatic clearance on liver free conc (L/h)
  Kp: Record<PbpkOrgan, number> // tissue:plasma partition coefficients
  F: number // fraction absorbed into gut (oral)
  MTT: number // mean gut transit time (h, oral)
  tMax: number
  nOut?: number
}

export type PbpkResult = {
  t: number[]
  blood: number[]
  liver: number[]
  kidney: number[]
  gut: number[]
  muscle: number[]
  bone: number[]
  fat: number[]
  Vdss: number
  thalf: number
}

/**
 * Perfusion-limited PBPK. Each tissue is well-stirred; venous outflow leaves at
 * C_i/Kp_i. Blood is the central pool. The gut drains (portal) into the liver,
 * so an oral dose sees hepatic first-pass before reaching the systemic blood.
 * Integrated with RK4 on a fine grid (fast blood kinetics are stiff), then
 * down-sampled for plotting.
 */
export function pbpkModel(p: PbpkParams): PbpkResult {
  const { mode, dose, CLren, CLhep, Kp, F, MTT, tMax } = p
  const nOut = p.nOut ?? 320
  const O = PBPK_ORGANS
  const Vb = PBPK_VB
  const Qgut = O.gut.Q
  const Qla = O.liver.Q - Qgut // hepatic-arterial flow (portal is the rest)
  const nTr = 3
  const ktr = (nTr + 1) / MTT

  // state: [Cb, Cl, Ck, Cg, Cm, Cbo, Cf, T1, T2, T3]
  const y0 = new Array(7 + nTr).fill(0)
  if (mode === 'iv') y0[0] = dose / Vb
  else y0[7] = F * dose // absorbed dose enters the first transit compartment

  const deriv = (_t: number, y: number[]): number[] => {
    const [Cb, Cl, Ck, Cg, Cm, Cbo, Cf] = y
    const venL = Cl / Kp.liver
    const venK = Ck / Kp.kidney
    const venG = Cg / Kp.gut
    const venM = Cm / Kp.muscle
    const venBo = Cbo / Kp.bone
    const venF = Cf / Kp.fat

    const arterialOut = (Qla + Qgut + O.kidney.Q + O.muscle.Q + O.bone.Q + O.fat.Q) * Cb
    const venousIn =
      O.liver.Q * venL + O.kidney.Q * venK + O.muscle.Q * venM + O.bone.Q * venBo + O.fat.Q * venF
    const dCb = (venousIn - arterialOut) / Vb

    const Mabs = mode === 'oral' ? ktr * y[9] : 0 // mg/h absorbed from last transit
    const dCg = (Qgut * (Cb - venG) + Mabs) / O.gut.V
    const dCl = (Qla * Cb + Qgut * venG - O.liver.Q * venL - CLhep * venL) / O.liver.V
    const dCk = (O.kidney.Q * (Cb - venK) - CLren * venK) / O.kidney.V
    const dCm = (O.muscle.Q * (Cb - venM)) / O.muscle.V
    const dCbo = (O.bone.Q * (Cb - venBo)) / O.bone.V
    const dCf = (O.fat.Q * (Cb - venF)) / O.fat.V

    const d = [dCb, dCl, dCk, dCg, dCm, dCbo, dCf, 0, 0, 0]
    if (mode === 'oral') {
      d[7] = -ktr * y[7]
      d[8] = ktr * (y[7] - y[8])
      d[9] = ktr * (y[8] - y[9])
    }
    return d
  }

  // The kidney is small (V≈0.3 L) yet high-flow, so it equilibrates very fast
  // (stiff). Step fine enough that RK4 stays stable even at the lowest Kp.
  const fine = 6000
  const fineGrid = linspace(0, tMax, fine + 1)
  const sol = rk4Vector(deriv, y0, fineGrid)

  const t: number[] = []
  const cols: number[][] = [[], [], [], [], [], [], []]
  for (let i = 0; i < nOut; i++) {
    const gi = Math.round((i / (nOut - 1)) * fine)
    t.push(fineGrid[gi])
    for (let c = 0; c < 7; c++) cols[c].push(Math.max(0, sol[gi][c]))
  }

  const Vdss =
    Vb +
    O.liver.V * Kp.liver +
    O.kidney.V * Kp.kidney +
    O.gut.V * Kp.gut +
    O.muscle.V * Kp.muscle +
    O.bone.V * Kp.bone +
    O.fat.V * Kp.fat

  return {
    t,
    blood: cols[0],
    liver: cols[1],
    kidney: cols[2],
    gut: cols[3],
    muscle: cols[4],
    bone: cols[5],
    fat: cols[6],
    Vdss,
    thalf: terminalHalfLife(t, cols[0]),
  }
}

/** Terminal half-life from a log-linear regression over the tail of a curve. */
export function terminalHalfLife(t: number[], c: number[]): number {
  const n = t.length
  const start = Math.floor(n * 0.7)
  const xs: number[] = []
  const ys: number[] = []
  for (let i = start; i < n; i++) {
    if (c[i] > 1e-9) {
      xs.push(t[i])
      ys.push(Math.log(c[i]))
    }
  }
  if (xs.length < 2) return NaN
  const m = xs.length
  const mx = xs.reduce((a, b) => a + b, 0) / m
  const my = ys.reduce((a, b) => a + b, 0) / m
  let num = 0
  let den = 0
  for (let i = 0; i < m; i++) {
    num += (xs[i] - mx) * (ys[i] - my)
    den += (xs[i] - mx) ** 2
  }
  const slope = num / den
  return slope < 0 ? Math.LN2 / -slope : NaN
}
