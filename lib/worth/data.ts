// Server-only: three separate readings of each rated player's fair pay.
import { LEAGUE_ROWS, teamGames } from '@/lib/league/store'
import { SALARIES, SALARY_FLOOR } from '@/lib/salary/data'
import { REPLACEMENT, split } from '@/lib/salary/model'
import { quantile, percentiles, standard } from '@/lib/value/model'
import { DEFAULT_CURRENT } from '@/lib/value/data'
import type { Comp, Valued } from '@/lib/worth/model'

const stat = new Map(LEAGUE_ROWS.map((r) => [r.id, r])), score = new Map(DEFAULT_CURRENT.map((r) => [r.id, r.score]))
const rows = SALARIES.filter((r) => r.worth && r.age !== null).map((r) => ({ r, s: stat.get(r.bref)! }))
const above = rows.map(({ s }) => Math.max(0, s.bpm! - REPLACEMENT)), weights = rows.map(({ s }, i) => above[i] * s.g * s.mp)
const pool = rows.reduce((t, x) => t + x.r.salary, 0), rate = (pool - SALARY_FLOOR * rows.length) / weights.reduce((a, b) => a + b, 0)
const impact = split(pool, SALARY_FLOOR, weights), healthy = rows.map(({ s }, i) => SALARY_FLOOR + rate * above[i] * teamGames(s) * s.mp)
const sorted = rows.map((x) => x.r.salary).sort((a, b) => a - b)
const place = percentiles(rows.map((x) => score.get(x.r.id)!)).map((p) => quantile(sorted, p / 100))

// ——— Similar players: same position group, closest in age, role and production ———
const group = (pos: string) => (pos.includes('C') ? 'C' : pos.includes('G') ? 'G' : 'F')
const FEATURES: [(i: number) => number, number][] = [
  [(i) => rows[i].s.pts, 1.5], [(i) => rows[i].s.trb, 1], [(i) => rows[i].s.ast, 1], [(i) => rows[i].s.stl + rows[i].s.blk, 0.75], [(i) => rows[i].s.ts ?? 0.55, 0.75],
  [(i) => rows[i].s.obpm!, 1.25], [(i) => rows[i].s.dbpm!, 1], [(i) => rows[i].s.mp, 1.25], [(i) => rows[i].s.g / teamGames(rows[i].s), 0.5], [(i) => rows[i].r.age!, 1],
]
const z = FEATURES.map(([f, w]) => standard(rows.map((_, i) => f(i))).map((v) => v * w))
/** Players under 25 are mostly on draft-position pay, which says little about a fair price. */
export const COMP_AGE = 25
export const COMPS = 5
const alike = rows.map((x, i) => rows.map((y, j) => ({ j, d: j === i || y.r.age! < COMP_AGE || group(y.r.pos) !== group(x.r.pos) ? Infinity : z.reduce((t, c) => t + (c[i] - c[j]) ** 2, 0) })).sort((a, b) => a.d - b.d).slice(0, COMPS).map((c) => rows[c.j].r))
const placeIn = (values: number[]) => values.map((v) => values.filter((o) => o > v).length + 1)
const ranks = { 'Scoring and playmaking impact': placeIn(rows.map((x) => x.s.obpm!)), 'Defensive impact': placeIn(rows.map((x) => x.s.dbpm!)), 'Minutes played': placeIn(rows.map((x) => x.s.g * x.s.mp)) }

export const VALUED: Valued[] = rows.map(({ r, s }, i) => {
  const comps: Comp[] = alike[i].map((c) => ({ id: c.bref, nba: c.id, name: c.name, team: c.team, age: c.age!, salary: c.salary, line: c.line }))
  return {
    id: r.bref, nba: r.id, name: r.name, team: r.team, pos: r.pos, age: r.age!, salary: r.salary, line: r.line, games: s.g, possible: teamGames(s), injury: r.injury, contract: r.contract?.type ?? null, next: r.next, impact: impact[i], healthy: healthy[i], place: place[i],
    comp: comps.map((c) => c.salary).sort((a, b) => a - b)[Math.floor(comps.length / 2)], comps, ranks: Object.entries(ranks).map(([label, l]) => ({ label, rank: l[i] })),
  }
}).sort((a, b) => b.salary - a.salary)
export const UNRATED = SALARIES.filter((r) => !r.worth).map((r) => r.name)
