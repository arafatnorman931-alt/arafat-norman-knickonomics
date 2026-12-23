// Server-only: prime years, historic stretches, playoff runs and pay for the Analytic Breakers.
import { BREAKERS, type BreakerPlayer } from '@/lib/artwork'
import { seasonLabel, sum, tsPct, pg, rankBy, type Line } from '@/lib/history/engine'
import { FIRST, LAST, ROWS, advancedOf, careerComplete, factsFor, rowsOf, seasonGames } from '@/lib/history/store'
import { LEAGUE_BY_ID } from '@/lib/league/store'
import { nbaPersonId } from '@/lib/media'
import { toNow } from '@/lib/cpi'
import { ALL } from '@/lib/salary/history'
import { historySeasons } from '@/lib/shooting/history'
import { capShare, toCurrentCapDollars } from '@/lib/salary-cap'

export type SeasonPoint = { end: number; season: string; team: string; g: number; pts: number | null; trb: number | null; ast: number | null; ts: number | null; per: number | null; shooting: [number, number, number, number, number, number]; live?: boolean }
export type Window = { from: number; to: number; g: number; pts: number; trb: number | null; ast: number | null; ts: number | null; per: number | null; by: 'per' | 'production' | 'points' }
export type Stretch = { word: string; value: number; rank: number; of: number; from: number; to: number }
export type PayRow = { year: number; season: string; team: string; salary: number; source: string; cap: number | null; now: number | null; capNow: number | null }

const bref = historySeasons()
/** Finished seasons, then this season. */
export function seasonsOf(p: Pick<BreakerPlayer, 'id'>): SeasonPoint[] {
  const id = String(nbaPersonId(p.id) ?? '')
  const out: SeasonPoint[] = rowsOf(id, 0).map((r) => ({ end: r.end, season: seasonLabel(r.end), team: r.team, g: r.g, pts: pg(r, 'pts'), trb: pg(r, 'trb'), ast: pg(r, 'ast'), ts: tsPct(r), per: advancedOf(r).per, shooting: [r.fg, r.fga, r.tp ?? 0, r.tpa ?? 0, r.ft, r.fta] }))
  const have = new Set(out.map((s) => s.end))
  for (const r of bref) {
    const end = Number(r.season.slice(0, 4)) + 1
    if (r.playerId !== p.id || have.has(end) || r.g < 1) continue
    out.push({ end, season: r.season, team: r.team, g: r.g, pts: r.pts === null ? null : r.pts / r.g, trb: null, ast: null, ts: r.pts === null ? null : r.pts / (2 * (r.fga + 0.44 * r.fta)), per: null, shooting: [r.fg, r.fga, r.tp, r.tpa, r.ft, r.fta] })
  }
  const now = LEAGUE_BY_ID.get(p.id)
  if (now) out.push({ end: 2027, season: seasonLabel(2027), team: now.team, g: now.g, pts: now.pts, trb: now.trb, ast: now.ast, ts: now.ts ?? null, per: now.per ?? null, shooting: [now.fgT, now.fgaT, now.tpT, now.tpaT, now.ftT, now.ftaT], live: true })
  return out.sort((a, b) => a.end - b.end)
}

const PRIME = 5
/** Best five seasons in a row, by PER where every season has one, otherwise by production or points. */
export function primeOf(p: Pick<BreakerPlayer, 'id'>): Window | null {
  const id = String(nbaPersonId(p.id) ?? '')
  const rows = rowsOf(id, 0)
  const points = seasonsOf(p).filter((s) => !s.live)
  const later = points.some((s) => s.end > LAST)
  const best = <T,>(list: T[], end: (x: T) => number, value: (w: T[]) => number | null) => {
    let top: { w: T[]; v: number } | null = null
    for (let i = 0; i + PRIME <= list.length; i++) { const w = list.slice(i, i + PRIME); if (end(w[PRIME - 1]) - end(w[0]) !== PRIME - 1) continue; const v = value(w); if (v !== null && (!top || v > top.v)) top = { w, v } }
    return top?.w ?? null
  }
  if (later) {
    // A season with shooting totals only leaves points a game as the one measure for the whole career.
    const w = best(points, (s) => s.end, (x) => (x.some((s) => s.pts === null) ? null : x.reduce((a, s) => a + s.pts! * s.g, 0) / x.reduce((a, s) => a + s.g, 0)))
    if (!w) return null
    const g = w.reduce((a, s) => a + s.g, 0), pts = w.reduce((a, s) => a + s.pts! * s.g, 0)
    const shots = w.reduce((a, s) => a + s.shooting[1] + 0.44 * s.shooting[5], 0)
    return { from: w[0].end, to: w[PRIME - 1].end, g, pts: pts / g, trb: null, ast: null, ts: pts / (2 * shots), per: null, by: 'points' }
  }
  const per = (r: (typeof rows)[number]) => advancedOf(r).per
  const usePer = rows.length >= PRIME && rows.every((r) => per(r) !== null || r.team === 'TOT')
  const w = best(rows, (r) => r.end, (x) => {
    if (!usePer) { const l = sum(x); return (l.pts + (l.trb ?? 0) + (l.ast ?? 0)) / l.g }
    return x.some((r) => per(r) === null) ? null : x.reduce((a, r) => a + per(r)! * r.min!, 0) / x.reduce((a, r) => a + r.min!, 0)
  })
  if (!w) return null
  const l = sum(w)
  return { from: w[0].end, to: w[PRIME - 1].end, g: l.g, pts: l.pts / l.g, trb: pg(l, 'trb'), ast: pg(l, 'ast'), ts: tsPct(l), per: usePer ? w.reduce((a, r) => a + per(r)! * r.min!, 0) / l.min! : null, by: usePer ? 'per' : 'production' }
}

// ——— Three seasons in a row, ranked against every player in the archive ———
const RUN = 3
const KEYS = [['pts', 'points'], ['trb', 'rebounds'], ['ast', 'assists'], ['stl', 'steals'], ['blk', 'blocks']] as const
const runs = (() => {
  const by = new Map<string, typeof ROWS>()
  for (const r of ROWS) if (r.phase === 0) by.set(r.id, [...(by.get(r.id) ?? []), r])
  const out = new Map<string, { id: string; line: Line; from: number; to: number }[]>(KEYS.map(([k]) => [k, []]))
  for (const [id, list] of by) {
    list.sort((a, b) => a.end - b.end)
    for (const [k] of KEYS) {
      let top: { id: string; line: Line; from: number; to: number; v: number } | null = null
      for (let i = 0; i + RUN <= list.length; i++) {
        const w = list.slice(i, i + RUN)
        // 70% of the schedule in every one of the three seasons, the same bar as the leaders pages.
        if (w[RUN - 1].end - w[0].end !== RUN - 1 || w.some((r) => r.g < Math.ceil((58 * seasonGames(r.end)) / 82))) continue
        const line = sum(w), v = pg(line, k)
        if (v !== null && (!top || v > top.v)) top = { id, line, from: w[0].end, to: w[RUN - 1].end, v }
      }
      if (top) out.get(k)!.push(top)
    }
  }
  return new Map([...out].map(([k, l]) => [k, rankBy(l, (x) => pg(x.line, k as 'pts'))]))
})()
/** His best three-year averages that rank in the top 50, best rank first. */
export function stretchesOf(p: Pick<BreakerPlayer, 'id'>): Stretch[] {
  const id = String(nbaPersonId(p.id) ?? '')
  return KEYS.flatMap(([k, word]) => { const l = runs.get(k)!; const x = l.find((r) => r.row.id === id); return x && x.rank <= 50 && x.value > 0 ? [{ word, value: x.value, rank: x.rank, of: l.length, from: x.row.from, to: x.row.to }] : [] }).sort((a, b) => a.rank - b.rank)
}

export type Playoffs = { g: number; pts: number; trb: number | null; ast: number | null; best: { end: number; g: number; pts: number; trb: number | null; ast: number | null } | null }
export function playoffsOf(p: Pick<BreakerPlayer, 'id'>): Playoffs | null {
  const rows = rowsOf(String(nbaPersonId(p.id) ?? ''), 1)
  if (!rows.length) return null
  const l = sum(rows)
  const top = rankBy(rows.filter((r) => r.g >= 10), (r) => pg(r, 'pts'))[0]?.row
  return { g: l.g, pts: l.pts / l.g, trb: pg(l, 'trb'), ast: pg(l, 'ast'), best: top ? { end: top.end, g: top.g, pts: top.pts / top.g, trb: pg(top, 'trb'), ast: pg(top, 'ast') } : null }
}
const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
export function payOf(p: Pick<BreakerPlayer, 'name'>): PayRow[] {
  return ALL.filter((r) => plain(r.name) === plain(p.name) && r.verified && r.salary !== null).sort((a, b) => a.year - b.year).map((r) => ({ year: r.year, season: r.season, team: r.team, salary: r.salary!, source: r.source, cap: capShare(r.salary, r.season), now: toNow(r.salary!, r.year), capNow: toCurrentCapDollars(r.salary, r.season) }))
}

export const PROFILES = BREAKERS.map((p) => {
  const id = nbaPersonId(p.id)
  const seasons = seasonsOf(p)
  return { player: p, id: id ? String(id) : null, seasons, prime: primeOf(p), stretches: stretchesOf(p), playoffs: playoffsOf(p), pay: payOf(p), facts: id ? factsFor(String(id)) : [], complete: id ? careerComplete(String(id)) : false }
})
export { FIRST, LAST }
