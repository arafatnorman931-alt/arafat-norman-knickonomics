// One day of rankings, stored so movement and trends come from real past snapshots.
import { CATEGORIES, leaderboard } from './categories.mjs'
import { runRace, scorePlayers } from './player-model.mjs'
import { byProximity, rank } from '../shooting/ranking.ts'

export const HISTORY_KEYS = ['pts', 'tp', 'fgPct', 'tpPct', 'ftPct', 'ts', 'efg']
const FULL_KEYS = ['trb', 'ast', 'stl', 'blk', 'bpm', 'vorp']
const TOP = 25
const MAX_DAYS = 60
const round = (v) => Math.round(v * 10000) / 10000

/** full=false: only shooting totals were stored that day, so only those lists are ranked. */
export function rankingDay(date, season, rows, full = true) {
  const cats = {}
  for (const c of CATEGORIES) {
    if (!HISTORY_KEYS.includes(c.key) && !(full && FULL_KEYS.includes(c.key))) continue
    cats[c.key] = leaderboard(c, rows).slice(0, TOP).map((x) => [x.row.id, round(x.value)])
  }
  // 50–40–90 race among players on pace for the makes minimums, in the page's own order.
  const most = Math.max(1, ...rows.map((r) => r.g))
  cats.race504090 = rows.map((r) => rank({ playerId: r.id, name: r.name, season, team: '', g: r.g, fg: r.fgT, fga: r.fgaT, tp: r.tpT, tpa: r.tpaT, ft: r.ftT, fta: r.ftaT, pts: r.ptsT, source: { label: '', url: '' }, inProgress: true, seasonGamesSoFar: most }))
    .filter((r) => r.qualified).sort(byProximity).slice(0, TOP).map((r) => [r.playerId, r.proximity])
  if (full) {
    const scored = scorePlayers(rows)
    for (const id of ['mvp', 'dpoy', 'roy', 'smoy']) cats['award-' + id] = runRace(scored, id, TOP).map((x) => [x.id, x.score])
  }
  return { date, cats }
}
/** Adds or replaces one day; keeps the newest MAX_DAYS. */
export function addDay(history, season, day) {
  const days = history?.season === season ? history.days.filter((d) => d.date !== day.date) : []
  return { season, days: [...days, day].sort((a, b) => a.date.localeCompare(b.date)).slice(-MAX_DAYS) }
}
export const formatHistory = (h) => `{"season":${JSON.stringify(h.season)},"days":[\n${h.days.map((d) => JSON.stringify(d)).join(',\n')}\n]}\n`
