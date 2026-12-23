// This season's Most Improved and Coach of the Year projections, for the awards page and Ask ABO.
import context from '@/data/awards/context.json'
import standingsJson from '@/data/feeds/standings.json'
import coachesJson from '@/data/league/coaches.json'
import { largestRemainder } from '@/lib/awards/percentages'
import { MIP, clutchScore, coyScore, expectedPct, mipScore, production, weights } from '@/lib/league/more-races.mjs'
import { CLUTCH_ROWS, LEAGUE_GAMES, LEAGUE_ROWS } from '@/lib/league/store'
import { nbaPersonId } from '@/lib/media'

const PRIOR = context.players as unknown as Record<string, [number, number, number]>
const LAST_PCT = context.teams as Record<string, number>
export const lastLabel = `${context.season - 1}–${String(context.season).slice(-2)}`
export function mipRace() {
  const pool = LEAGUE_ROWS.flatMap((r) => {
    const p = PRIOR[String(nbaPersonId(r.id) ?? '')]
    if (!p || r.g < MIP.share * LEAGUE_GAMES || r.mp < MIP.minutes) return []
    const now = production({ g: r.g, pts: r.ptsT, trb: r.trbT ?? r.trb * r.g, ast: r.astT ?? r.ast * r.g, stl: r.stlT ?? r.stl * r.g, blk: r.blkT ?? r.blk * r.g, tov: r.tovT ?? r.tov * r.g, fg: r.fgT, fga: r.fgaT, ft: r.ftT, fta: r.ftaT })
    return [{ r, now, last: p[0], best: p[1], score: mipScore(now, p[0], p[1], p[2] === 1) }]
  }).sort((a, b) => b.score - a.score)
  const shares = largestRemainder(weights(pool.map((x) => x.score), context.races.mip.steepness))
  return pool.map((x, i) => ({ ...x, share: shares[i] }))
}
export function clutchRace() {
  const by = new Map(LEAGUE_ROWS.map((r) => [Number(r.nbaId ?? nbaPersonId(r.id)), r]))
  const pool = CLUTCH_ROWS.flatMap(([id, pts, fg, fga, ft, fta, ast, tov, g]) => { const r = by.get(id); return r ? [{ r, pts, fg, fga, ft, fta, ast, tov, g, score: clutchScore(pts, LEAGUE_GAMES) }] : [] }).sort((a, b) => b.score - a.score || b.ast - a.ast)
  const shares = largestRemainder(weights(pool.map((x) => x.score), context.races.clutch.steepness))
  return pool.map((x, i) => ({ ...x, share: shares[i] }))
}
type Standing = { team: string; w: number; l: number; pct: number }
export function coyRace() {
  const coaches = coachesJson.coaches as Record<string, string>
  const pool = (standingsJson.rows as unknown as Standing[]).filter((s) => s.w + s.l > 0 && LAST_PCT[s.team] !== undefined).map((s) => ({ s, coach: coaches[s.team] ?? s.team, last: LAST_PCT[s.team], expected: expectedPct(LAST_PCT[s.team]), score: coyScore(s.pct, LAST_PCT[s.team]) })).sort((a, b) => b.score - a.score)
  const shares = largestRemainder(weights(pool.map((x) => x.score), context.races.coy.steepness))
  return pool.map((x, i) => ({ ...x, share: shares[i] }))
}
