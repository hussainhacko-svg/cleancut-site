// Flow speed curves, as in lib/features/projects/domain/model/speed_curve.dart:
// points over clip progress (0–1), monotone cubic in log-speed space, played
// as 64 constant-speed steps.

export type Pt = { x: number; s: number }

export const PRESETS: Record<string, number[]> = {
  Custom: [1, 1, 1, 1, 1],
  Montage: [1, 2, 0.5, 2, 1],
  Hero: [1, 1, 0.25, 1, 1],
  Bullet: [2, 0.25, 0.25, 0.25, 2],
  'Flash in': [5, 2, 1, 1, 1],
  'Flash out': [1, 1, 1, 2, 5],
}

export const STEPS = 64
export const MIN_SPEED = 0.1
export const MAX_SPEED = 10
export const MAX_POINTS = 10

export const evenly = (speeds: number[]): Pt[] => speeds.map((s, i) => ({ x: i / (speeds.length - 1), s }))

/** Fritsch–Carlson monotone cubic through (x, log10 s). */
export function evaluator(pts: Pt[]) {
  const xs = pts.map((p) => p.x)
  const ys = pts.map((p) => Math.log10(p.s))
  const n = pts.length
  const d: number[] = []
  const m: number[] = []
  for (let i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / Math.max(xs[i + 1] - xs[i], 1e-9))
  m[0] = d[0]
  m[n - 1] = d[n - 2]
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) {
      m[i] = 0
      m[i + 1] = 0
      continue
    }
    const a = m[i] / d[i]
    const b = m[i + 1] / d[i]
    const h = a * a + b * b
    if (h > 9) {
      const t = 3 / Math.sqrt(h)
      m[i] = t * a * d[i]
      m[i + 1] = t * b * d[i]
    }
  }
  return (x: number) => {
    if (x <= xs[0]) return ys[0]
    if (x >= xs[n - 1]) return ys[n - 1]
    let i = 0
    while (i < n - 2 && x > xs[i + 1]) i++
    const h = xs[i + 1] - xs[i]
    const t = (x - xs[i]) / h
    const t2 = t * t
    const t3 = t2 * t
    return (
      (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h * m[i + 1]
    )
  }
}

/** The 64 constant speeds the engine plays. */
export function steps(pts: Pt[]) {
  const f = evaluator(pts)
  return Array.from({ length: STEPS }, (_, k) => {
    const ls = f((k + 0.5) / STEPS)
    return Math.min(MAX_SPEED, Math.max(MIN_SPEED, 10 ** ls))
  })
}

/** Timeline length of a clip with `srcLen` seconds of source under these steps. */
export function outLength(st: number[], srcLen: number) {
  return st.reduce((a, s) => a + srcLen / STEPS / s, 0)
}

/** Source progress (0–1) reached after `outT` seconds of playback. */
export function srcAt(st: number[], srcLen: number, outT: number) {
  let left = outT
  const piece = srcLen / STEPS
  for (let k = 0; k < st.length; k++) {
    const len = piece / st[k]
    if (left <= len) return (k + left / len) / STEPS
    left -= len
  }
  return 1
}
