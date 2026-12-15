// Vote-share percentages for award voting.
//
// share_i = points_i ÷ (sum of points received by ALL candidates).
// Displayed to two decimals with the largest-remainder (Hamilton) method, so a COMPLETE record
// always sums to exactly 100.00%. Incomplete records are never normalised: their shares are
// returned as null and the page shows raw points instead.

export type ShareResult = {
  /** Percentages in hundredths (e.g. 3612 = 36.12%), aligned with the input; null when not computable. */
  hundredths: (number | null)[]
  total: number
  complete: boolean
}

/**
 * Largest-remainder rounding of `values` to `unit`-sized parts of `scale` (default: 10,000
 * hundredths of a percent). Deterministic tie-break: larger remainder, then larger value, then
 * original order.
 */
export function largestRemainder(values: number[], scale = 10_000): number[] {
  const total = values.reduce((a, b) => a + b, 0)
  if (total <= 0) return values.map(() => 0)
  const exact = values.map((v) => (v * scale) / total)
  const floors = exact.map((x) => Math.floor(x + 1e-9))
  let leftover = scale - floors.reduce((a, b) => a + b, 0)
  const order = exact
    .map((x, i) => ({ i, rem: x - floors[i], v: values[i] }))
    .sort((a, b) => b.rem - a.rem || b.v - a.v || a.i - b.i)
  for (const o of order) {
    if (leftover <= 0) break
    floors[o.i]++
    leftover--
  }
  return floors
}

export function voteShares(points: number[], complete: boolean): ShareResult {
  const total = points.reduce((a, b) => a + b, 0)
  if (!complete || total <= 0) return { hundredths: points.map(() => null), total, complete }
  return { hundredths: largestRemainder(points), total, complete }
}

export function fmtHundredths(h: number | null): string {
  if (h === null) return '—'
  return `${(h / 100).toFixed(2)}%`
}

/** Shares of a fixed number of votes (community polls). Same guarantee: sums to 100.00% when votes exist. */
export function pollShares(counts: number[]): (number | null)[] {
  const total = counts.reduce((a, b) => a + b, 0)
  return total > 0 ? largestRemainder(counts) : counts.map(() => null)
}
