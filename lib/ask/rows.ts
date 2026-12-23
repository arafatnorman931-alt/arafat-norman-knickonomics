// Server-only: every season line the site holds, in one shape, with the salary on file beside it.
import { CONTRACTS } from '@/lib/finessors/contracts'
import { LAST, INDEX, ROWS, advancedOf, playerOf, seasonGames } from '@/lib/history/store'
import { LEAGUE_ROWS, teamGames } from '@/lib/league/store'
import { franchiseAbbr, nbaPersonId } from '@/lib/media'
import { records } from '@/lib/salary-records'
import { SALARY_CAP, seasonForEndYear } from '@/lib/salary-cap'
import { SALARIES, TWO_WAYS } from '@/lib/salary/data'
import { NOW_END } from '@/lib/ask/understand'
import type { StatKey } from '@/lib/ask/types'

export type StatRow = { id: string; name: string; end: number; phase: 0 | 1; team: string; pos: string; g: number; full: boolean; /** Per game for counts, share for percentages. */ v: Partial<Record<StatKey, number | null>>; tot: Partial<Record<StatKey, number | null>>; /** Makes and attempts, so percentages over several seasons are exact. */ raw: Raw | null; salary: number | null; cap: number | null }
export type Raw = { pts: number; fg: number; fga: number; tp: number; tpa: number; ft: number; fta: number }
export function shareOf(l: StatRow[], k: StatKey): number | null {
  const r = l.map((x) => x.raw); if (!l.length || r.some((x) => !x)) return null
  const s = (f: keyof Raw) => r.reduce((t, x) => t + x![f], 0), d = (a: number, b: number) => (b > 0 ? a / b : null)
  return k === 'fgPct' ? d(s('fg'), s('fga')) : k === 'tpPct' ? d(s('tp'), s('tpa')) : k === 'ftPct' ? d(s('ft'), s('fta')) : k === 'efg' ? d(s('fg') + 0.5 * s('tp'), s('fga')) : k === 'ts' ? d(s('pts'), 2 * (s('fga') + 0.44 * s('fta'))) : null
}
export const MADE: Partial<Record<StatKey, [keyof Raw, number]>> = { fgPct: ['fg', 2000], efg: ['fg', 2000], ts: ['fg', 2000], tpPct: ['tp', 250], ftPct: ['ft', 1200] }
const pay = new Map<string, number>()
for (const r of records) if (r.verified && r.salary && r.bref) { const id = nbaPersonId(r.bref); if (id) pay.set(`${id}|${r.year}`, Math.max(pay.get(`${id}|${r.year}`) ?? 0, r.salary)) }
for (const r of [...TWO_WAYS, ...SALARIES]) if (r.id) pay.set(`${r.id}|${NOW_END}`, r.salary)
export const payOf = (id: string, end: number) => pay.get(`${id}|${end}`) ?? null
export const capOf = (end: number) => SALARY_CAP[seasonForEndYear(end)] ?? null
const share = (id: string, end: number) => { const s = payOf(id, end), c = capOf(end); return s && c ? s / c : null }
const names = new Map(INDEX.map((p) => [p.id, p.name]))
const COUNTS = ['pts', 'trb', 'ast', 'stl', 'blk', 'tp', 'tov', 'min'] as const
const rate = (a: number | null, b: number | null) => (a === null || !b ? null : a / b)

const archive: StatRow[] = ROWS.map((r) => {
  const a = r.phase === 0 ? advancedOf(r) : null
  const tot = { ...Object.fromEntries(COUNTS.map((k) => [k, r[k]])), g: r.g } as StatRow['tot']
  return {
    id: r.id, name: names.get(r.id) ?? r.id, raw: { pts: r.pts, fg: r.fg, fga: r.fga, tp: r.tp ?? 0, tpa: r.tpa ?? 0, ft: r.ft, fta: r.fta }, end: r.end, phase: r.phase, team: r.team, pos: playerOf(r.id)?.pos ?? '', g: r.g, full: r.phase ? r.g >= 5 : r.g >= Math.ceil((58 * seasonGames(r.end)) / 82), tot, salary: r.phase ? null : payOf(r.id, r.end), cap: r.phase ? null : share(r.id, r.end),
    v: { ...Object.fromEntries(COUNTS.map((k) => [k, rate(r[k], r.g)])), g: r.g, fgPct: rate(r.fg, r.fga), tpPct: (r.tp ?? 0) >= 20 ? rate(r.tp, r.tpa) : null, ftPct: r.ft >= 40 ? rate(r.ft, r.fta) : null, ts: a ? a.ts : rate(r.pts, 2 * (r.fga + 0.44 * r.fta)), efg: a?.efg ?? null, per: a?.per ?? null, usg: a?.usg ?? null },
  }
})
/** Season averages gathered while researching contracts, 2010–11 on. A small, uneven group. */
const later: StatRow[] = [...new Map(CONTRACTS.flatMap((c) => (c.stats ?? []).filter((s) => s[0] > LAST).map((s) => [`${c.nba}|${s[0]}`, { c, s }] as const))).values()].map(({ c, s: [end, team, g, mp, pts, trb, ast, stl, blk] }) => ({
  id: c.nba, name: c.name, raw: null, end, phase: 0, team, pos: c.pos, g, full: g >= 58, v: { min: mp, pts, trb, ast, stl, blk, g }, tot: { g }, salary: payOf(c.nba, end), cap: share(c.nba, end),
}))
const now: StatRow[] = LEAGUE_ROWS.flatMap((r) => {
  const id = nbaPersonId(r.id); if (!id || !r.g) return []
  return [{ id: String(id), name: r.name, raw: typeof r.fgT === 'number' && r.fgaT ? { pts: r.ptsT, fg: r.fgT, fga: r.fgaT, tp: r.tpT ?? 0, tpa: r.tpaT ?? 0, ft: r.ftT ?? 0, fta: r.ftaT ?? 0 } : null, end: NOW_END, phase: 0 as const, team: franchiseAbbr(r.team) ?? r.team, pos: r.pos, g: r.g, full: r.g >= 0.7 * teamGames(r), salary: payOf(String(id), NOW_END), cap: share(String(id), NOW_END), tot: { g: r.g, pts: r.pts * r.g, trb: r.trb * r.g, ast: r.ast * r.g, stl: r.stl * r.g, blk: r.blk * r.g, tp: r.tp * r.g, tov: r.tov * r.g, min: r.mp * r.g },
    v: { pts: r.pts, trb: r.trb, ast: r.ast, stl: r.stl, blk: r.blk, tp: r.tp, tov: r.tov, min: r.mp, g: r.g, ts: r.ts, per: r.per, bpm: r.bpm, vorp: r.vorp, fgPct: rate(r.fgT, r.fgaT), tpPct: (r.tpT ?? 0) >= 10 ? rate(r.tpT, r.tpaT) : null, ftPct: (r.ftT ?? 0) >= 20 ? rate(r.ftT, r.ftaT) : null, efg: r.fgaT ? ((r.fgT ?? 0) + 0.5 * (r.tpT ?? 0)) / r.fgaT : null } }]
})
export const STAT_ROWS = [...archive, ...later, ...now]
const byId = new Map<string, StatRow[]>()
for (const r of STAT_ROWS) { const l = byId.get(r.id); if (l) l.push(r); else byId.set(r.id, [r]) }
for (const l of byId.values()) l.sort((a, b) => a.end - b.end)
export const linesFor = (id: string, phase: 0 | 1 = 0) => (byId.get(id) ?? []).filter((r) => r.phase === phase)
export { LAST }
