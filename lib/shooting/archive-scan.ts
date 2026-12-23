// Server-only: every player season from 1979–80 (the first with a three-point line) in the archive,
// checked for 50–40–90 under the minimums in force that season and under today's.
import { KINDS, meetsAll, minimumsFor, pastShotsNeeded, shortfallPoints, type Kind, type ShootingLine } from '@/lib/shooting/core'
import { ROWS, bioOf, nameOf } from '@/lib/history/store'
import { seasonLabel } from '@/lib/history/engine'

export const RULES_SOURCE = { label: 'Basketball-Reference rate statistic requirements', url: 'https://www.basketball-reference.com/about/rate_stat_req.html' }
/** Makes needed to qualify, by season end year. Checked 2026-12-23 against RULES_SOURCE. */
export function minimumsThen(end: number): Record<Kind, number> {
  if (end === 1999) return { fg: 183, tp: 34, ft: 76 } // 50-game lockout season
  // The bar for threes went from 55 to 82 in 2013–14. Shortened seasons are prorated.
  if (end > 2010) { const m = minimumsFor(seasonLabel(end)); return { fg: m.fg, ft: m.ft, tp: end >= 2014 ? m.tp : Math.ceil((55 * m.games) / 82) } }
  return { fg: 300, ft: 125, tp: end <= 1990 ? 25 : end <= 1994 ? 50 : end <= 1997 ? 82 : 55 }
}
export type ScanRow = ShootingLine & { id: string; name: string; end: number; season: string; team: string; pos: string; short: number; by: Record<Kind, number>; makes: number | null; hit: boolean; then: boolean; today: boolean }
export const SCAN_FROM = 1980
export const SCAN_LIMIT = 5

const enough = (r: ShootingLine, m: Record<Kind, number>) => KINDS.every((k) => r[k] >= m[k])
const seasons = ROWS.filter((r) => r.phase === 0 && r.end >= SCAN_FROM && r.tpa !== null && r.tpa > 0 && r.fta > 0)
export const SCANNED = ROWS.filter((r) => r.phase === 0 && r.end >= SCAN_FROM).length
let qualifiedThen = 0, qualifiedToday = 0
export const SCAN: ScanRow[] = seasons.flatMap((r) => {
  const line: ShootingLine = { g: r.g, fg: r.fg, fga: r.fga, tp: r.tp!, tpa: r.tpa!, ft: r.ft, fta: r.fta, pts: r.pts }
  const then = enough(line, minimumsThen(r.end)), today = enough(line, minimumsFor(seasonLabel(r.end)))
  if (then) qualifiedThen++
  if (today) qualifiedToday++
  const hit = meetsAll(line)
  // A handful of attempts can reach any percentage, so half a season is needed to be listed without the makes.
  if (!then && !today && !(hit && r.g >= 41)) return []
  const by = Object.fromEntries(KINDS.map((k) => [k, Math.round(shortfallPoints(line, k)! * 10) / 10])) as Record<Kind, number>
  const short = Math.round(KINDS.reduce((a, k) => a + by[k], 0) * 10) / 10
  return short > SCAN_LIMIT ? [] : [{ ...line, id: r.id, name: nameOf(r.id), end: r.end, season: seasonLabel(r.end), team: r.team, pos: bioOf(r.id)?.pos ?? '', short, by, makes: pastShotsNeeded(line)?.total ?? null, hit, then, today }]
}).sort((a, b) => a.short - b.short || (a.makes ?? 0) - (b.makes ?? 0) || a.name.localeCompare(b.name))
export const SCAN_META = { scanned: SCANNED, qualifiedThen, qualifiedToday, from: seasonLabel(SCAN_FROM), to: seasonLabel(Math.max(...ROWS.map((r) => r.end))) }
