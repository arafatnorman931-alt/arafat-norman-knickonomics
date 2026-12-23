// Pure functions: box-score value for any season since 1996–97, and the ABO Finesse Index.
/** League averages per team per game, 1996–97 (index 0) to 2025–26: PTS, TRB, AST, STL, BLK. */
export const LEAGUE_AVG: number[][] = [
  [96.9, 41.1, 22.0, 8.2, 4.9], [95.6, 41.5, 22.0, 8.4, 5.1], [91.6, 41.7, 20.7, 8.4, 5.0], [97.5, 42.9, 22.3, 7.9, 5.2], [94.8, 42.5, 21.8, 7.8, 5.3], [95.5, 42.4, 21.9, 7.8, 5.2], [95.1, 42.3, 21.5, 7.9, 5.0], [93.4, 42.2, 21.3, 7.9, 5.1],
  [97.2, 41.9, 21.3, 7.5, 4.9], [97.0, 41.0, 20.6, 7.2, 4.7], [98.7, 41.1, 21.3, 7.2, 4.6], [99.9, 42.0, 21.8, 7.3, 4.7], [100.0, 41.3, 21.0, 7.3, 4.8], [100.4, 41.7, 21.2, 7.2, 4.9], [99.6, 41.4, 21.5, 7.3, 4.9], [96.3, 42.2, 21.0, 7.7, 5.1],
  [98.1, 42.1, 22.1, 7.8, 5.1], [101.0, 42.7, 22.0, 7.7, 4.7], [100.0, 43.3, 22.0, 7.7, 4.8], [102.7, 43.8, 22.3, 7.8, 5.0], [105.6, 43.5, 22.6, 7.7, 4.7], [106.3, 43.5, 23.2, 7.7, 4.8], [111.2, 45.2, 24.6, 7.6, 5.0], [111.8, 44.8, 24.4, 7.6, 4.9],
  [112.1, 44.3, 24.8, 7.6, 4.9], [110.6, 44.5, 24.6, 7.6, 4.7], [114.7, 43.4, 25.3, 7.3, 4.7], [114.2, 43.5, 26.7, 7.5, 5.1], [113.8, 44.1, 26.5, 8.2, 4.9], [115.6, 43.8, 26.7, 8.4, 4.8],
]
export const AVG_SOURCE = { label: 'Basketball-Reference league averages', url: 'https://www.basketball-reference.com/leagues/NBA_stats_per_game.html' }
/** Share of the salary cap per unit of each per-game average, fitted to this season's Player Salary estimates (R² 0.75). */
export const WEIGHTS = { pts: 0.01447, trb: 0.01436, ast: 0.01577, stl: 0.07706, blk: 0.04593, mp: -0.01025 }
/** Typical miss of that fit, as a share of the cap for a full season. */
export const FIT_ERROR = 0.05

export type SeasonLine = { end: number; team: string; g: number; mp: number; pts: number; trb: number; ast: number; stl: number; blk: number }
const SHORT: Record<number, number> = { 1999: 50, 2012: 66, 2020: 72, 2021: 72 }
export const schedule = (end: number) => SHORT[end] ?? 82

/** Value of one full season at this level of play, as a share of the cap. Scoring and the rest are restated at 2025–26 league averages. */
export function perGameShare(s: SeasonLine): number {
  const now = LEAGUE_AVG[LEAGUE_AVG.length - 1], then = LEAGUE_AVG[s.end - 1997]
  const f = (i: number) => now[i] / then[i]
  return Math.max(0, s.pts * f(0) * WEIGHTS.pts + s.trb * f(1) * WEIGHTS.trb + s.ast * f(2) * WEIGHTS.ast + s.stl * f(3) * WEIGHTS.stl + s.blk * f(4) * WEIGHTS.blk + s.mp * WEIGHTS.mp)
}
export const seasonShare = (s: SeasonLine) => perGameShare(s) * Math.min(1, s.g / schedule(s.end))

const unit = (n: number) => Math.min(1, Math.max(0, n))
export type Part = 'overpay' | 'missed' | 'rate' | 'decline' | 'burden'
export const PARTS: Record<Part, { label: string; weight: number; text: string }> = {
  overpay: { label: 'Estimated overpayment', weight: 35, text: 'Yearly shortfall as a share of the cap. 30% of the cap scores full marks.' },
  missed: { label: 'Games missed', weight: 25, text: 'Share of scheduled games not played for the team paying him.' },
  rate: { label: 'Production when he played', weight: 20, text: 'Per-game value against per-game pay, so missed games are not counted twice.' },
  decline: { label: 'Drop from before the contract', weight: 10, text: 'Per-game value against the three seasons before it began.' },
  burden: { label: 'Size of the contract', weight: 10, text: 'Average share of the salary cap. 35% scores full marks.' },
}
export type Parts = Record<Part, number>
export function parts(x: { cost: number; value: number; missed: number; during: number; before: number }): Parts {
  return { overpay: unit((x.cost - x.value) / 0.3), missed: unit(x.missed), rate: x.cost > 0 ? unit(1 - x.during / x.cost) : 0, decline: x.before > 0 ? unit(1 - x.during / x.before) : 0, burden: unit(x.cost / 0.35) }
}
export const finesse = (p: Parts, w: Record<Part, number> = Object.fromEntries(Object.entries(PARTS).map(([k, v]) => [k, v.weight])) as Record<Part, number>) => {
  const keys = Object.keys(PARTS) as Part[], total = keys.reduce((t, k) => t + w[k], 0)
  return (keys.reduce((t, k) => t + p[k] * w[k], 0) / total) * 100
}
export const LEVELS = [['Historic', 90], ['Severe', 75], ['Significant', 50], ['Moderate', 25], ['Limited', 0]] as const
export const levelOf = (n: number) => LEVELS.find(([, min]) => n >= min)![0]

/** Best and worst place each row takes when every weight in turn is halved or raised by half. */
export function rankRange(rows: Parts[]): [number, number][] {
  const base = Object.fromEntries(Object.entries(PARTS).map(([k, v]) => [k, v.weight])) as Record<Part, number>
  const runs = [base, ...(Object.keys(base) as Part[]).flatMap((k) => [0.5, 1.5].map((m) => ({ ...base, [k]: base[k] * m })))]
  const places = runs.map((w) => { const s = rows.map((r) => finesse(r, w)); return s.map((v) => s.filter((o) => o > v).length + 1) })
  return rows.map((_, i) => [Math.min(...places.map((p) => p[i])), Math.max(...places.map((p) => p[i]))])
}
