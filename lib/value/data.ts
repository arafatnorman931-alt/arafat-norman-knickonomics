// Server-only: turns the season store and the archive into the inputs the Value Index scores.
import { CAREER_INPUTS, CONTRACT_SHARE, CURRENT_INPUTS, percentiles, rate, standard, type ValuePlayer } from '@/lib/value/model'
import { LEAGUE, LEAGUE_ROWS, LEAGUE_SEASON, teamGames } from '@/lib/league/store'
import { ROWS, advancedOf, bioOf, nameOf, rowsOf, seasonGames } from '@/lib/history/store'
import { per36, seasonLabel, sum } from '@/lib/history/engine'
import { nbaPersonId } from '@/lib/media'
import { CURRENT_CAP } from '@/lib/salary-cap'

const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length
/** Points, rebounds and assists arrive as three columns and become one production score. */
function build(base: Omit<ValuePlayer, 'z' | 'pct'>[], box: number[][], rest: number[][]): ValuePlayer[] {
  if (!base.length) return []
  const [pts, trb, ast] = [0, 1, 2].map((c) => standard(box.map((r) => r[c])))
  const columns = [standard(base.map((_, i) => pts[i] / 2 + trb[i] / 4 + ast[i] / 4)), ...rest[0].map((_, c) => standard(rest.map((r) => r[c])))]
  // Percentiles are for display, taken from the unlimited values.
  const pct = [percentiles(columns[0]), ...rest[0].map((_, c) => percentiles(rest.map((r) => r[c])))]
  const round = (n: number) => Math.round(n * 1000) / 1000
  return base.map((b, i) => ({ ...b, z: columns.map((c) => round(c[i])), pct: pct.map((c) => Math.round(c[i] * 10) / 10) }))
}

export const MIN_MINUTES = 10
export const MIN_SHARE = 0.25
const eligible = LEAGUE_ROWS.filter((r) => r.g >= MIN_SHARE * teamGames(r) && r.mp >= MIN_MINUTES && [r.ts, r.obpm, r.dbpm, r.vorp].every((v) => typeof v === 'number') && nbaPersonId(r.id))
export const CURRENT = build(
  eligible.map((r) => ({ id: String(nbaPersonId(r.id)), name: r.name, team: r.team, pos: r.pos, note: `${r.pts.toFixed(1)} PTS, ${r.trb.toFixed(1)} REB, ${r.ast.toFixed(1)} AST in ${r.g} games`, salary: r.salary !== null && r.salary > 0 ? r.salary : null })),
  eligible.map((r) => [r.pts, r.trb, r.ast]),
  eligible.map((r) => [r.ts!, r.obpm!, r.dbpm!, Math.min(1, r.g / teamGames(r)), r.vorp!]),
)
export const CURRENT_META = { season: LEAGUE_SEASON, statsAsOf: LEAGUE.advanced.asOf, statsSource: LEAGUE.advanced.source, payAsOf: LEAGUE.salaries.asOf, paySource: LEAGUE.salaries.source, cap: CURRENT_CAP }

// ——— Careers: whole careers from 1977–78 on, when every input was first recorded ———
export const CAREER_FROM = 1978
export const CAREER_MIN_GAMES = 400
const league = new Map<number, [number, number]>()
for (const r of ROWS) if (r.phase === 0) { const a = league.get(r.end) ?? [0, 0]; league.set(r.end, [a[0] + r.pts, a[1] + 2 * (r.fga + 0.44 * r.fta)]) }
const leagueTs = (end: number) => { const [p, d] = league.get(end)!; return p / d }
const careers = [...new Set(ROWS.map((r) => r.id))].flatMap((id) => {
  const rows = rowsOf(id, 0)
  const l = rows.length ? sum(rows) : null
  if (!l || rows[0].end < CAREER_FROM || l.g < CAREER_MIN_GAMES || !l.min || l.trb === null || l.ast === null) return []
  const pers = rows.flatMap((r) => { const per = advancedOf(r).per; return per !== null && (r.min ?? 0) >= 500 ? [{ per, min: r.min! }] : [] })
  const stl = per36(l, 'stl'), blk = per36(l, 'blk')
  if (pers.length < 4 || stl === null || blk === null) return []
  const minutes = pers.reduce((a, x) => a + x.min, 0)
  const per = pers.reduce((a, x) => a + x.per * x.min, 0) / minutes
  const spread = Math.sqrt(mean(pers.map((x) => (x.per - mean(pers.map((y) => y.per))) ** 2)))
  const shots = rows.reduce((a, r) => a + 2 * (r.fga + 0.44 * r.fta), 0)
  const added = rows.reduce((a, r) => a + r.pts - leagueTs(r.end) * 2 * (r.fga + 0.44 * r.fta), 0)
  // No playoff games is a real zero, not a missing value.
  const po = sum(rowsOf(id, 1))
  const base = { id, name: nameOf(id), team: bioOf(id)?.teams.at(-1) ?? '', pos: bioOf(id)?.pos ?? '', salary: null, note: `${(l.pts / l.g).toFixed(1)} PTS, ${(l.trb / l.g).toFixed(1)} REB, ${(l.ast / l.g).toFixed(1)} AST, ${seasonLabel(rows[0].end)} to ${seasonLabel(rows[rows.length - 1].end)}` }
  return [{ base, box: [l.pts / l.g, l.trb / l.g, l.ast / l.g], rest: [added / shots, per, stl + blk, Math.min(1, l.g / rows.reduce((a, r) => a + seasonGames(r.end), 0)), -spread, po.pts + (po.trb ?? 0) + (po.ast ?? 0)] }]
})
export const CAREERS = build(careers.map((c) => c.base), careers.map((c) => c.box), careers.map((c) => c.rest))

export const DEFAULT_CURRENT = rate(CURRENT, CURRENT_INPUTS.map((i) => i.weight), CONTRACT_SHARE) ?? []
export const DEFAULT_CAREERS = rate(CAREERS, CAREER_INPUTS.map((i) => i.weight), 0) ?? []
const byId = new Map(DEFAULT_CURRENT.map((r) => [r.id, r]))
const careerById = new Map(DEFAULT_CAREERS.map((r) => [r.id, r]))
/** The published default result for one player, for his profile. */
export const valueFor = (id: string) => ({ current: byId.get(id) ?? null, career: careerById.get(id) ?? null })
export const PAID = DEFAULT_CURRENT.filter((r) => r.index !== null).length
