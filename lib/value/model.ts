// The ABO Value Index. Pure functions, so the server, the browser and the tests run the same code.
// Each input becomes a standard score: how far a player is from the average qualified player, measured in
// standard deviations. Averaging percentiles instead would hide how far the very best stand out.
export type InputKey = 'production' | 'efficiency' | 'offense' | 'impact' | 'defense' | 'availability' | 'consistency' | 'playoffs' | 'team'
export type Input = { key: InputKey; label: string; how: string; weight: number }
export type ValuePlayer = { id: string; name: string; team: string; pos: string; note: string; salary: number | null; z: number[]; pct: number[] }
export type Result = ValuePlayer & { score: number; performance: number; tier: string; rank: number; pay: number | null; expected: number | null; surplus: number | null; contract: number | null; index: number | null; indexRank: number | null }

export const CURRENT_INPUTS: Input[] = [
  { key: 'production', label: 'Production', how: 'Points (half), rebounds and assists (a quarter each) per game', weight: 20 },
  { key: 'efficiency', label: 'Shooting efficiency', how: 'True shooting percentage', weight: 15 },
  { key: 'offense', label: 'Offensive impact', how: 'Offensive box plus/minus', weight: 20 },
  { key: 'defense', label: 'Defensive impact', how: 'Defensive box plus/minus', weight: 15 },
  { key: 'availability', label: 'Availability', how: 'Share of his team’s games played', weight: 10 },
  { key: 'team', label: 'Team contribution', how: 'Value over replacement player, which grows with minutes', weight: 20 },
]
export const CAREER_INPUTS: Input[] = [
  { key: 'production', label: 'Production', how: 'Points (half), rebounds and assists (a quarter each) per game', weight: 20 },
  { key: 'efficiency', label: 'Shooting efficiency', how: 'True shooting compared with the league each season', weight: 15 },
  { key: 'impact', label: 'Overall impact', how: 'PER, weighted by minutes', weight: 25 },
  { key: 'defense', label: 'Steals and blocks', how: 'Per 36 minutes. The archive has no fuller defensive measure', weight: 10 },
  { key: 'availability', label: 'Availability', how: 'Share of possible games played in his seasons', weight: 10 },
  { key: 'consistency', label: 'Consistency', how: 'How little his PER moved from season to season', weight: 5 },
  { key: 'playoffs', label: 'Playoff performance', how: 'Total playoff points, rebounds and assists', weight: 15 },
]
export const CONTRACT_SHARE = 30

/** Midrank percentile, 0 to 100. Ties share a score and a lone player sits in the middle. */
export function percentiles(values: number[]): number[] {
  if (values.length < 2) return values.map(() => 50)
  const sorted = [...values].sort((a, b) => a - b)
  const first = new Map<number, number>(), count = new Map<number, number>()
  sorted.forEach((v, i) => { if (!first.has(v)) first.set(v, i); count.set(v, (count.get(v) ?? 0) + 1) })
  return values.map((v) => (100 * (first.get(v)! + (count.get(v)! - 1) / 2)) / (values.length - 1))
}
export const Z_LIMIT = 4
/** Standard scores, held to ±4 so one extreme number cannot decide a ranking by itself. */
export function standard(values: number[]): number[] {
  const m = values.reduce((a, b) => a + b, 0) / values.length
  const sd = Math.sqrt(values.reduce((a, b) => a + (b - m) ** 2, 0) / values.length)
  return values.map((v) => (sd > 0 ? Math.max(-Z_LIMIT, Math.min(Z_LIMIT, (v - m) / sd)) : 0))
}
export function quantile(sorted: number[], p: number): number {
  const i = Math.min(Math.max(p, 0), 1) * (sorted.length - 1), lo = Math.floor(i), hi = Math.ceil(i)
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (i - lo)
}
export const TIERS: [string, number][] = [['Elite', 95], ['Star', 85], ['Starter', 55], ['Rotation', 20], ['Depth', 0]]
export const tierOf = (p: number) => TIERS.find(([, min]) => p >= min)![0]

const ranks = (values: number[]) => { const sorted = [...values].sort((a, b) => b - a); const at = new Map<number, number>(); sorted.forEach((v, i) => { if (!at.has(v)) at.set(v, i + 1) }); return values.map((v) => at.get(v)!) }

/** Null when every weight is zero: there is nothing to rank. */
export function rate(players: ValuePlayer[], weights: number[], contractShare: number): Result[] | null {
  const total = weights.reduce((a, b) => a + b, 0)
  if (!(total > 0) || !players.length) return null
  const scores = players.map((p) => Math.round(p.z.reduce((a, v, i) => a + v * weights[i], 0) / total * 1e6) / 1e6)
  const perf = percentiles(scores), place = ranks(scores)
  // Pay is judged among paid players only, on their performance order within that group.
  const paid = players.flatMap((p, i) => (p.salary !== null && p.salary > 0 ? [i] : []))
  const salaries = paid.map((i) => players[i].salary!).sort((a, b) => a - b)
  const paidPerf = percentiles(paid.map((i) => scores[i])), payPct = percentiles(paid.map((i) => players[i].salary!))
  const expected = paidPerf.map((p) => quantile(salaries, p / 100))
  const surplus = paid.map((i, k) => expected[k] - players[i].salary!)
  const contract = percentiles(surplus)
  const share = Math.min(Math.max(contractShare, 0), 100) / 100
  const index = paid.map((i, k) => Math.round(((1 - share) * perf[i] + share * contract[k]) * 1e6) / 1e6)
  const indexPlace = ranks(index)
  const slot = new Map(paid.map((i, k) => [i, k]))
  return players.map((p, i) => {
    const k = slot.get(i)
    return { ...p, score: scores[i], performance: perf[i], tier: tierOf(perf[i]), rank: place[i], pay: k === undefined ? null : payPct[k], expected: k === undefined ? null : expected[k], surplus: k === undefined ? null : surplus[k], contract: k === undefined ? null : contract[k], index: k === undefined ? null : index[k], indexRank: k === undefined ? null : indexPlace[k] }
  })
}
