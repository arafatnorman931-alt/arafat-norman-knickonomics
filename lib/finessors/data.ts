// Server-only: works out what each researched contract returned.
import { AWARD_WINNERS } from '@/lib/awards/winners'
import { bioOf, rowsOf } from '@/lib/history/store'
import { SALARY_CAP, seasonForEndYear } from '@/lib/salary-cap'
import { CONTRACTS, type Contract } from '@/lib/finessors/contracts'
import { FIT_ERROR, finesse, levelOf, parts, perGameShare, rankRange, schedule, seasonShare, type Parts, type SeasonLine } from '@/lib/finessors/model'
import { to2026 } from '@/lib/cpi'

const capOf = (end: number) => SALARY_CAP[seasonForEndYear(end)]
/** Archive totals through 2009–10, researched per-game lines after that. */
export function linesOf(c: Contract): SeasonLine[] {
  const old = rowsOf(c.nba, 0).filter((r) => r.end >= 1997 && r.end <= 2010 && r.g > 0 && r.min).map((r) => ({ end: r.end, team: r.team, g: r.g, mp: r.min! / r.g, pts: r.pts / r.g, trb: (r.trb ?? 0) / r.g, ast: (r.ast ?? 0) / r.g, stl: (r.stl ?? 0) / r.g, blk: (r.blk ?? 0) / r.g }))
  const extra = (c.stats ?? []).filter((s) => s[0] > 2010).map(([end, team, g, mp, pts, trb, ast, stl, blk]) => ({ end, team, g, mp, pts, trb, ast, stl, blk }))
  return [...old, ...extra].sort((a, b) => a.end - b.end)
}
const mean = (l: SeasonLine[], f: (s: SeasonLine) => number) => { const g = l.reduce((t, s) => t + s.g, 0); return g ? l.reduce((t, s) => t + f(s) * s.g, 0) / g : 0 }
export type Row = { end: number; season: string; team: string; phase: 'before' | 'during' | 'left' | 'after'; line: SeasonLine | null; games: number; pay: number | null; value: number; share: number }
export type Finessor = Omit<Contract, 'stats' | 'nba'> & {
  id: string; cost: number; value: number; low: number; high: number; gap: number; roi: number; today: number; capShare: number; games: number; possible: number; minutes: number; points: number; rebounds: number; assists: number
  perGame: number | null; perMinute: number | null; perPoint: number | null; zero: { seasons: number; pay: number }; idle: { seasons: number; pay: number }; parts: Parts; index: number; level: string; rank: number; range: [number, number]; before: number; during: number; rows: Row[]; stars: string[]; worst: Row
}
const base = CONTRACTS.map((c) => {
  const lines = linesOf(c), ends = Array.from({ length: c.counted && c.slug !== 'luol-deng-2016' ? c.until - c.first + 1 : c.years }, (_, i) => c.first + i)
  const cost = c.counted ?? c.total, caps = ends.reduce((t, e) => t + capOf(e), 0), share = cost / caps
  const under = lines.filter((l) => l.end >= c.first && l.end <= c.until && ends.includes(l.end))
  const prior = lines.filter((l) => l.end < c.first && l.end >= c.first - 3)
  const value = under.reduce((t, l) => t + seasonShare(l) * capOf(l.end), 0)
  // The fit's error shrinks for a season that was only partly played.
  const spread = under.reduce((t, l) => t + FIT_ERROR * Math.min(1, l.g / schedule(l.end)) * capOf(l.end), 0)
  const sum = (f: (l: SeasonLine) => number) => under.reduce((t, l) => t + f(l) * l.g, 0)
  const games = under.reduce((t, l) => t + l.g, 0), possible = ends.reduce((t, e) => t + schedule(e), 0)
  const before = mean(prior, perGameShare), during = mean(under, perGameShare)
  const last = Math.max(c.first + c.years - 1, ...lines.map((l) => l.end))
  const rows: Row[] = Array.from({ length: Math.min(last, c.first + c.years) - (c.first - 3) + 1 }, (_, i) => c.first - 3 + i).filter((e) => e >= 1997 && (ends.includes(e) || lines.some((l) => l.end === e))).map((end) => {
    const line = lines.find((l) => l.end === end) ?? null, paid = ends.includes(end)
    const phase = end < c.first ? 'before' : !paid ? 'after' : end > c.until ? 'left' : 'during'
    return { end, season: seasonForEndYear(end), team: line?.team ?? '', phase, line, games: schedule(end), pay: paid ? share * capOf(end) : null, value: line ? seasonShare(line) * capOf(end) : 0, share: line ? seasonShare(line) : 0 }
  })
  const none = rows.filter((r) => r.pay !== null && (!r.line || r.phase === 'left')), idle = none.filter((r) => r.phase === 'during')
  const pay = (l: Row[]) => ({ seasons: l.length, pay: l.reduce((t, r) => t + r.pay!, 0) })
  const teams = AWARD_WINNERS['all-nba']?.filter((x) => x.id === c.nba && x.end < c.first && x.end) ?? []
  const starYears = (bioOf(c.nba)?.stars ?? []).filter((y) => y < c.first)
  const minutes = sum((l) => l.mp), points = sum((l) => l.pts)
  const { stats: _s, nba, ...rest } = c
  void _s
  return {
    ...rest, id: nba, cost, value, low: Math.max(0, value - spread), high: value + spread, gap: cost - value, roi: ((value - cost) / cost) * 100, today: ends.reduce((t, e) => t + to2026(share * capOf(e), e), 0), capShare: share, games, possible, minutes, points, rebounds: sum((l) => l.trb), assists: sum((l) => l.ast),
    perGame: games ? cost / games : null, perMinute: minutes ? cost / minutes : null, perPoint: points ? cost / points : null, zero: pay(none), idle: pay(idle), before, during, rows,
    parts: parts({ cost: share, value: value / caps, missed: 1 - games / possible, during, before }),
    stars: c.honors ?? [...(starYears.length ? [`${starYears.length} All-Star ${starYears.length === 1 ? 'selection' : 'selections'} before the contract`] : []), ...(teams.length ? [`${teams.length} All-NBA ${teams.length === 1 ? 'team' : 'teams'} before the contract`] : [])],
    worst: [...rows].filter((r) => r.pay !== null).sort((a, b) => b.pay! - (b.phase === 'left' ? 0 : b.value) - (a.pay! - (a.phase === 'left' ? 0 : a.value)))[0],
  }
})
const scores = base.map((b) => finesse(b.parts)), ranges = rankRange(base.map((b) => b.parts))
export const FINESSORS: Finessor[] = base.map((b, i) => ({ ...b, index: scores[i], level: levelOf(scores[i]), rank: scores.filter((s) => s > scores[i]).length + 1, range: ranges[i] })).sort((a, b) => a.rank - b.rank)
export const bySlug = (s: string) => FINESSORS.find((f) => f.slug === s) ?? null
